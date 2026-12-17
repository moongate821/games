'use strict';
// 勝利条件・敗北条件・戦闘中イベント・説得（作業A5）
// 戦場データの書き方は js/data/battles/index.js

// ---------- 勝敗の判定 ----------
// 戻り値：true＝勝利、false＝敗北、null＝続行
function judge() {
  const d = Battle.def(), v = d.victory || { type: 'annihilate' }, lose = d.lose || {};
  if (S.forced === true || S.forced === false) return S.forced;
  const players = S.units.filter((u) => u.team === 'player' && counts(u));
  const enemies = S.units.filter((u) => u.team === 'enemy' && counts(u));
  // 敗北
  if (!players.length) return false;
  for (const id of lose.protect || []) {
    const u = S.units.find((x) => x.memberId === id || x.tag === id);
    if (u && !u.alive) return false;
  }
  if (lose.rounds && S.round > lose.rounds) return false;
  // 勝利
  if (!enemies.length) return true;
  if (v.type === 'boss') {
    const boss = S.units.filter((u) => u.tag === v.tag);
    if (boss.length && boss.every((u) => !u.alive)) return true;
  }
  if (v.type === 'defend' && S.round > v.rounds) return true;
  if (v.type === 'reach' && reached(v)) return true;
  return null;
}
function reached(v) {
  const set = new Set((v.tiles || []).map(([x, y]) => `${x},${y}`));
  return S.units.some((u) => u.team === 'player' && counts(u) && (!v.who || u.memberId === v.who) && set.has(`${u.x},${u.y}`));
}
// 画面に出す勝利条件の状態（例：「あと2ラウンド」）。パネル用
function goalStatus() {
  const v = Battle.def().victory || {};
  if (v.type === 'defend') return `ラウンド ${Math.min(S.round, v.rounds)} / ${v.rounds}`;
  if (v.type === 'boss') { const b = S.units.find((u) => u.tag === v.tag); return b ? `${b.name}　HP ${b.hp}/${b.st.hp}` : ''; }
  return `ラウンド ${S.round}`;
}

// ---------- 戦闘中イベント ----------
// 手番の開始ごとに、条件を満たしたイベントを順に実行する（1回きり。repeat: true で毎回）
function eventReady(ev) {
  const w = ev.when || {};
  if (w.start) return true;
  // every: n → n ラウンドごと（repeat と組で使う。1ラウンドに1回だけ）。alive: tag → その者が生きている間だけ
  if (w.alive && !S.units.some((x) => (x.tag === w.alive || x.memberId === w.alive) && x.alive)) return false;
  if (w.every) {
    S.eventRound = S.eventRound || {};
    const key = JSON.stringify(w);
    if (S.round % w.every !== 0 || S.eventRound[key] === S.round) return false;
    S.eventRound[key] = S.round;
    return true;
  }
  if (w.round && S.round < w.round) return false;
  if (w.ko) { const u = S.units.find((x) => x.tag === w.ko || x.memberId === w.ko); if (!u || u.alive) return false; }
  if (w.hpBelow) {
    const u = S.units.find((x) => (x.tag === w.hpBelow.tag || x.memberId === w.hpBelow.tag) && x.alive);
    if (!u || u.hp / u.st.hp > w.hpBelow.ratio) return false;
  }
  if (w.reach && !reached(w.reach)) return false;
  if (w.flag && !S.flags[w.flag]) return false;
  if (w.flags && !w.flags.every((f) => S.flags[f])) return false;
  if (w.gameFlag && !gameFlag(w.gameFlag)) return false;
  return !!(w.round || w.ko || w.hpBelow || w.reach || w.flag || w.flags || w.gameFlag);
}
async function runBattleEvents() {
  const list = Battle.def().events || [];
  for (let i = 0; i < list.length; i++) {
    const ev = list[i], id = ev.id || `#${i}`;
    if (S.over || (!ev.repeat && S.firedEvents.has(id)) || !eventReady(ev)) continue;
    S.firedEvents.add(id);
    await playEvent(ev);
  }
}
async function playEvent(ev) {
  S.busy = true;
  Bus.emit('battleEvent', { event: ev });
  if (ev.talk && ev.talk.length) await showTalk(ev.talk, ev);
  for (const e of ev.spawn || []) {
    // member: 仲間の人物id → その人物を味方として出す（guest: true なら加勢＝自動で動く）
    if (e.member) spawnMember(e.member, e.x, e.y, { guest: !!e.guest, dir: e.dir, lv: e.lv });
    else spawnUnit(e, e.x, e.y, { team: e.team || 'enemy', dir: e.dir, guest: !!e.guest });
  }
  for (const id of [].concat(ev.join || [])) {
    if (!S.units.some((u) => u.memberId === id && u.alive)) spawnMember(id, ev.joinAt ? ev.joinAt[0] : 0, ev.joinAt ? ev.joinAt[1] : 0, {});
    (S.join ||= []).includes(id) || S.join.push(id);
  }
  for (const tag of [].concat(ev.leave || [])) {
    const u = S.units.find((x) => (x.tag === tag || x.memberId === tag) && x.alive);
    if (u) { cancelTelegraphs(u); despawn(u, '撤退した'); u.retreated = true; }
  }
  if (ev.tiles) Gimmick.setTiles(ev.tiles);
  if (ev.flag) S.flags[ev.flag] = true;
  if (ev.win) S.forced = true;
  if (ev.lose) S.forced = false;
  renderUI();
  S.busy = false;
}
// 会話：シーン側の Battle.onEvent があればそれで見せる。なければログに出す
// talk: [{ who: '話し手の名前', text: 'セリフ' }]
async function showTalk(talk, ev = null) {
  if (Battle.onEvent) { await Battle.onEvent({ talk, event: ev }); return; }
  for (const l of talk) log(`<span style="color:#ffe9a8">${l.who ? l.who + '「' : ''}${l.text}${l.who ? '」' : ''}</span>`);
  await sleep(300);
}

// ---------- 説得 ----------
// 戦場データ persuade: [{ by: 説得する仲間id, target: 相手の tag, if?: 'f.物語のフラグ', flag?, join?: 仲間になる人物id, talk?: [...] }]
// by の仲間が target の隣にいるとき、その相手に「説得」を使える。成功率100%（シナリオで決めた相手のみ）
if (!SKILLS.persuade) {
  SKILLS.persuade = { name: '説得', type: 'special', target: 'tile', range: [1, 1], area: 'single', mp: 0, wt: 30,
    fx: ['persuade'], desc: '指定の相手を説得して戦いをやめさせる' };
}
// 物語のフラグ（Game.state.flags）。'f.' は付けても付けなくてもよい
function gameFlag(name) {
  const f = typeof Game !== 'undefined' && Game.state ? Game.state.flags : {};
  return !!f[String(name).replace(/^f\./, '')];
}
function persuadeEntry(u, o) {
  if (!u || !o || !o.alive || o.team === u.team) return null;
  return (Battle.def().persuade || []).find((p) => p.by === u.memberId && p.target === o.tag && (!p.if || gameFlag(p.if))) || null;
}
EFFECTS.persuade = {
  canTarget({ u, tx, ty }) { return !!persuadeEntry(u, unitAt(tx, ty)); },
  async onUse({ u, tx, ty }) {
    const o = unitAt(tx, ty), p = persuadeEntry(u, o);
    if (!p) return;
    if (p.talk) await showTalk(p.talk, p);
    o.alive = false; o.persuaded = true;
    cancelTelegraphs(o);
    log(`<b>${o.name}は戦いをやめた</b>`);
    if (p.flag) S.flags[p.flag] = true;
    if (p.join) (S.join ||= []).push(p.join);
    Progress.award(u, EXP_RULES.special, 'persuade');
    Bus.emit('persuade', { unit: u, target: o, entry: p });
    await runBattleEvents(); // 説得で立ったフラグのイベント（3-3 の守護機構など）を、勝敗の判定より先に
  },
};
// 戦闘の開始時に、説得役の仲間へ「説得」を持たせる
Bus.on('turnStart', () => {
  if (S.persuadeReady) return;
  S.persuadeReady = true;
  for (const p of Battle.def().persuade || []) {
    const u = S.units.find((x) => x.memberId === p.by);
    if (u && !u.skills.includes('persuade')) u.skills.push('persuade');
  }
});

// 仲間の人物を戦場に出す（イベントの join・加勢）。パーティにいればその育成状態、いなければ初期状態
function spawnMember(id, x, y, opts = {}) {
  // 出撃していない仲間（離脱中の者を含む）は、育てた状態の仲間データから出す（A16 テオ・シエナの復帰）
  const saved = typeof Game !== 'undefined' && Game.state && !Game.debug ? Game.state.party.find((p) => p.id === id) : null;
  const m = (Battle.party || []).find((p) => p.id === id) || saved || newMember(id);
  if (opts.lv) m.lv = Math.max(m.lv, opts.lv);
  const t = freeTileNear(x, y);
  if (!t) return null;
  const u = makePlayerUnit(m, [t.x, t.y], opts.dir ?? 1, S.units.length);
  u.id = S.units.length; u.wt = 40;
  if (opts.guest) { u.guest = true; u.auto = true; u.memberId = null; u.guestOf = id; }
  S.units.push(u);
  log(`${u.name}が加わった`);
  Bus.emit('spawn', { unit: u, owner: null, summon: false, guest: !!opts.guest });
  return u;
}

// ---------- 戦闘不能から撤退（A12） ----------
// 倒れた直後に unit.down＝残り（effects.js の ko で設定）。陣営が一巡するごとに1減らす
Bus.on('turnStart', ({ unit }) => {
  for (const o of S.units) {
    if (o.alive || o.summon || o.persuaded || o.retired || o.down == null) continue;
    if (o.team !== unit.team || (o.team === 'enemy' && !RETREAT_RULES.enemiesToo)) continue;
    const mates = S.units.filter((x) => x.team === o.team && x.alive && !x.summon).length;
    o.downTick = (o.downTick || 0) + 1;
    if (o.downTick < Math.max(1, mates)) continue;
    o.downTick = 0;
    o.down -= 1;
    if (o.down > 0) { log(`${o.name}　撤退まであと${o.down}`); continue; }
    o.retired = true; delete o.down;
    const lost = o.team === 'player' && !!o.memberId && retreatLoses(o.memberId);
    if (lost) (S.lost = S.lost || []).push(o.memberId);
    log(lost ? `${o.name}は戦場を去った……` : `${o.name}は撤退した`);
    Bus.emit('retreat', { unit: o, lost });
  }
});
function retreatLoses(id) {
  const opt = typeof Game !== 'undefined' && Game.state && Game.state.options;
  return !!(opt && opt.lost) && !RETREAT_RULES.noLoss.includes(id) && !(typeof Game !== 'undefined' && Game.debug);
}
