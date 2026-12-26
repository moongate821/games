// 戦闘の決まり（画面を知らない。出来事の列を返す）。ATB は新しく作った（灰の灯火の戦闘はラウンド制なので写していない）。
// 写した考え：灰の灯火 src\battle.js の availableFusion（連携技は加わる全員がそろった時だけ出す）、
//             潮葬の庭 route.js の seaChange（次に海がどう変わるかを予告する → 敵の次の行動と水位の変化を予告）。2026-12-22
// 待つ方式：仲間のゲージが満タンになり、命令を選んでいる間は時間が止まる（画面側が tick を呼ばない）。
(function () {
  const TG = window.TG = window.TG || {};
  const R = TG.rng, Bt = TG.battle = {};
  const alive = (list) => list.filter(c => c.hp > 0);
  Bt.alive = alive;

  // 戦闘を作る。S は読むだけ（結果は Bt.applyResult で戻す）
  Bt.create = function (S, enemyId, opt) {
    opt = opt || {};
    const members = opt.members || S.members || ['toono'];
    const allies = members.map(id => {
      const f = TG.FIGHTERS[id], hp = S.party && S.party[id] ? S.party[id].hp : f.hp;
      const w = Object.keys(TG.WEAPONS || {}).find(k => TG.WEAPONS[k].who === id && S.items && S.items[k] > 0); // 隠し武器（持っているだけで効く）
      const plus = (w ? TG.WEAPONS[w].atk : 0) + (S.items && S.items.shakuzao > 0 ? 4 : 0);              // 初代の潮位尺：全員+4
      return { id, side: 'ally', w: w || null, name: f.name, hp: Math.max(1, Math.min(f.hp, hp)), mhp: f.hp, atk: f.atk + ((S.bonus && S.bonus.atk) || 0) + plus, def: f.def, spd: Math.max(1, f.spd + ((S.bonus && S.bonus.spd) || 0)), type: f.type, gauge: opt.full || opt.ambush ? 100 : 30 + members.indexOf(id) * 15, wet: 0 };
    });
    const e = TG.ENEMIES[enemyId];
    const enemies = [{ id: enemyId, side: 'enemy', name: e.name, hp: e.hp, mhp: e.hp, atk: e.atk, def: e.def, spd: e.spd, type: e.type, gauge: opt.front ? 80 : 0, pat: { water: 0, stranded: 0 }, mul: 1 }]; // front：正面から挑むと相手が先に構える／ambush：忍びこむと仲間が満タン
    const rift = S.flags && S.flags.or_rift && !S.flags.or_sode; // 4章：ヨミとのひび（袖を藍に染め直すまで、ヨミと組む連携が出ない）
    if (e.lockDiff) { enemies[0].lock = opt.tide ?? S.tide; enemies[0].relockN = 0; }                 // 8章 調律機：錠を合わせた水位（動くたびに今の水位に合わせ直す）
    if (e.weakCycle) { enemies[0].weakI = 0; enemies[0].weakN = 0; }        // 終章 心臓：弱い水位の巡り
    if (e.phases) { enemies[0].lock = opt.tide ?? S.tide; enemies[0].relockN = 0; enemies[0].phase = 0; } // 隠しボス：試練の段（0 錠・1 巡り・2 押し上げ）
    const learned = Object.keys(TG.COMBOS).filter(k => (!TG.COMBOS[k].learn || (S.flags && S.flags[TG.COMBOS[k].learn])) && !(rift && TG.COMBOS[k].participants.includes('yomi'))); // 覚えた連携だけ
    const extra = {}; for (const [k, h] of Object.entries(TG.HIDDEN_SKILLS || {})) if (S.flags && S.flags[h.flag] && members.includes(h.who)) (extra[h.who] = extra[h.who] || []).push(k); // 覚えた潮術
    const pet = S.flags && S.flags.pet ? { lv: Math.min(4, 1 + ((S.items && S.items.hane) || 0)), gauge: 0, n: 0 } : null; // 隠しキャラ キリキリ（お供）
    return { enemyId, tide: opt.tide ?? S.tide, rng: (S.rng ^ 0x5bd1e995) >>> 0, time: 0, allies, enemies, items: Object.assign({}, S.items), tunes: 0, combos: 0, over: null, learned, reflect: false, extra, pet };
  };

  // 隠しボスの試練の段：体力 2/3 より上＝錠、1/3 より上＝弱い水位の巡り、それより下＝押し上げ
  const phaseOf = (e) => e.hp > e.mhp * 2 / 3 ? 0 : e.hp > e.mhp / 3 ? 1 : 2;
  const lockOn = (E, e) => E.lockDiff || (E.phases && e.phase === 0);
  const weakOn = (E, e) => E.weakCycle && (!E.phases || e.phase === 1);
  const pushOn = (E, e) => E.pushUp || (E.phases && e.phase === 2);
  Bt.phaseOf = phaseOf;
  Bt.speed = (B, c) => c.spd * TG.ATB_RATE * TG.TIDE_SPEED[c.type][B.tide];
  Bt.stranded = (B, e) => { const E = TG.ENEMIES[e.id];
    if (E.crackOnCool) return (e.cracked || 0) > 0;             // 炉：ひびが入っている間だけ打てる
    if (E.phases) return e.phase === 0 ? B.tide !== e.lock : e.phase === 1 ? B.tide === E.weakCycle[e.weakI % E.weakCycle.length] : B.tide === 0; // 隠しボス
    if (E.lockDiff) return B.tide !== e.lock;                   // 礎：錠を合わせた水位とずれている間だけ打てる（水圧差）
    if (E.weakCycle) return B.tide === E.weakCycle[e.weakI % E.weakCycle.length]; // 終章：いま弱い水位の時だけ打てる
    return !E.submerged[B.tide]; };
  Bt.ready = (B) => alive(B.allies).filter(a => a.gauge >= 100);
  Bt.get = (B, id) => B.allies.find(a => a.id === id) || B.enemies.find(e => e.id === id) || null;

  // 連携技：id が加わる技のうち、加わる全員が生きていて満タンの物
  Bt.combosFor = function (B, id) {
    return Object.entries(TG.COMBOS).filter(([k, c]) => (!B.learned || B.learned.includes(k)) && !(c.once && B.usedOnce && B.usedOnce[k]) && c.participants.includes(id) && c.participants.every(p => { const a = Bt.get(B, p); return a && a.hp > 0 && a.gauge >= 100; })).map(([k]) => k);
  };

  // ダメージ：攻撃×威力 − 守り/2、±10％、水位の属性、水の中・打ち上がり、湿り
  Bt.damage = function (B, src, tgt, power, el, fixed) {
    let base;
    if (fixed != null) base = fixed;
    else {
      let def = tgt.def;
      if (tgt.side === 'enemy' && Bt.stranded(B, tgt)) def = TG.ENEMIES[tgt.id].strandedDef;
      if (tgt.defDown) def = def / 2; // 破堤の連撃：守りが半分
      if (src.pierce) def = 0;        // 沸点調律：守りを無視
      base = Math.max(1, src.atk * (src.mul || 1) * power / 100 - def / 2); // mul：ハグルマのぜんまい
      base *= 0.9 + R.next(B) * 0.2;
    }
    const notes = [];
    const em = TG.TIDE_ELEM[el][B.tide]; base *= em;
    if (em > 1) notes.push('up'); else if (em < 1) notes.push('down');
    if (tgt.side === 'enemy') {
      const E = TG.ENEMIES[tgt.id];
      const ignite = E.igniteMul && B.tide === 0 && (el === 'fire' || el === 'heat'); // 穀倉：干潮のガスに火がつく（殻ごと焼ける）
      if (ignite) { base *= E.igniteMul; notes.push('ignite'); }
      else if (!Bt.stranded(B, tgt)) { if (el === 'phys' || el === 'fire') { base *= E.dmgInWater; notes.push('water'); } }
      else { base *= E.strandedTaken; notes.push('stranded'); if (lockOn(E, tgt) && Math.abs(B.tide - tgt.lock) === 2) { base *= E.diff2Mul; notes.push('diff2'); } } // 礎：水圧差が2段なら、さらに効く
    }
    if (el === 'thunder' && tgt.wet) { base *= TG.WET_THUNDER; notes.push('wet'); }
    return { n: Math.max(1, Math.round(base)), notes };
  };
  function hit(B, src, tgt, power, el, ev, fixed) {
    if (tgt.side === 'enemy' && tgt.decoy > 0) { // 織：干潮の鏡の影。1人への攻撃は影が受けて割れる。全体の技は影をまとめて割って、本体にも届く
      if (!src.wide) { tgt.decoy--; ev.push({ t: 'decoyHit', id: tgt.id, left: tgt.decoy }); return; }
      tgt.decoy = 0; ev.push({ t: 'decoyGone', id: tgt.id });
    }
    const d = Bt.damage(B, src, tgt, power, el, fixed);
    if (tgt.barrier && d.n >= tgt.hp && tgt.hp > 1) { d.n = tgt.hp - 1; tgt.barrier = false; d.notes.push('endure'); } // 灰とインクの誓い：一度だけ踏みとどまる
    tgt.hp = Math.max(0, tgt.hp - d.n);
    ev.push({ t: 'dmg', id: tgt.id, side: tgt.side, n: d.n, el, notes: d.notes });
    if (d.notes.includes('endure')) ev.push({ t: 'endure', id: tgt.id });
    if (tgt.hp === 0) ev.push({ t: 'down', id: tgt.id, side: tgt.side });
    if (d.notes.includes('ignite') && !B.gasBurnt) { // ガスに火がついた：ガスが燃え尽きる（水位が動くまで）。仲間にも火の粉
      B.gasBurnt = true; ev.push({ t: 'ignite' });
      const back = TG.ENEMIES[tgt.id].igniteBack || 0;
      if (back) for (const a of alive(B.allies)) hit(B, { atk: 0, side: 'enemy' }, a, 0, 'fire', ev, back);
    }
  }
  // 碑区画：満潮で積み上がった石板が崩れる（自分に当たる）。水位を下げた時と、大水門落としで
  function topple(B, e, ev) {
    const E = TG.ENEMIES[e.id]; if (!E.stackAtHigh || !(e.stack > 0) || e.hp <= 0) return;
    const n = E.toppleDmg * e.stack; ev.push({ t: 'topple', id: e.id, stack: e.stack, n }); e.stack = 0;
    e.hp = Math.max(0, e.hp - n); e.gauge = Math.max(0, e.gauge - 30);
    ev.push({ t: 'dmg', id: e.id, side: 'enemy', n, el: 'phys', notes: ['topple'] });
    if (e.hp === 0) ev.push({ t: 'down', id: e.id, side: 'enemy' });
  }
  function setTide(B, to, ev, why) {
    to = Math.max(0, Math.min(2, to));
    if (to === B.tide) return false;
    const from = B.tide; B.tide = to; B.gasBurnt = false; // 水が動けば、腐れのガスはまた溜まる
    ev.push({ t: 'tide', from, to, why });
    if (to !== 0) for (const e of alive(B.enemies)) if (e.decoy) { e.decoy = 0; ev.push({ t: 'decoyGone', id: e.id }); } // 水が満ちると、鏡の影は消える
    if (from === 2 && to < 2) for (const e of alive(B.enemies)) topple(B, e, ev); // 碑区画：水が引くと、積み上がった石板が崩れる
    if (to === 2) for (const e of alive(B.enemies)) { // 炉：熱がたまった釜を満潮で急に冷やすと、ひびが入る
      const E = TG.ENEMIES[e.id]; if (!E.crackOnCool || !(e.heat > 0)) continue;
      const n = E.shockDmg * e.heat; e.cracked = e.heat + 1; ev.push({ t: 'crack', id: e.id, heat: e.heat, n });
      e.heat = 0; e.mul = 1; e.pat.stranded = 0; e.hp = Math.max(0, e.hp - n);
      ev.push({ t: 'dmg', id: e.id, side: 'enemy', n, el: 'water', notes: ['shock'] }); ev.push({ t: 'stranded', id: e.id });
      if (e.hp === 0) ev.push({ t: 'down', id: e.id, side: 'enemy' });
    }
    // 打ち上がった瞬間から、打ち上がり中の行動の順を始めから
    for (const e of alive(B.enemies)) if (TG.ENEMIES[e.id].submerged[from] && !TG.ENEMIES[e.id].submerged[to]) {
      e.pat.stranded = 0; ev.push({ t: 'stranded', id: e.id });
      if (e.mul > 1) { e.mul = 1; ev.push({ t: 'unwind', id: e.id }); } // 止まると、ぜんまいがほどける
    }
    else if (!TG.ENEMIES[e.id].submerged[from] && TG.ENEMIES[e.id].submerged[to]) ev.push({ t: 'dive', id: e.id });
    return true;
  }
  function checkEnd(B, ev) {
    if (B.over) return;
    if (!alive(B.enemies).length) { B.over = { win: true }; ev.push({ t: 'end', win: true }); }
    else if (!alive(B.allies).length) { B.over = { win: false }; ev.push({ t: 'end', win: false }); }
  }

  // 隠しボス：体力で試練の段が変わる（変わった時の始まりの形を整える）
  function checkPhase(B, ev) {
    for (const e of alive(B.enemies)) {
      const E = TG.ENEMIES[e.id]; if (!E.phases) continue;
      const p = phaseOf(e); if (p <= e.phase) continue;
      e.phase = p; e.mul = 1;
      if (p === 1) { e.weakI = 0; e.weakN = 0; }
      ev.push({ t: 'phase', id: e.id, phase: p, name: E.phases[p] });
    }
  }
  // 隠しキャラ キリキリ：自分の時間で動く。つつく → ブフォッ（敵を遅らせる）→ さえずり（いちばん弱った仲間を回復）の順
  function petAct(B, ev) {
    const P = B.pet, T = TG.PET, e = alive(B.enemies)[0]; P.gauge = 0; if (!e) return;
    const what = ['peck', 'bufo', 'chirp'][P.n++ % 3];
    ev.push({ t: 'pet', what, lv: P.lv });
    if (what === 'peck') hit(B, { atk: 0, side: 'ally' }, e, 0, 'phys', ev, T.peck(P.lv));
    else if (what === 'bufo') { e.gauge = Math.max(-40, e.gauge - T.bufo(P.lv)); ev.push({ t: 'delay', id: e.id, n: T.bufo(P.lv) }); }
    else { const tg = alive(B.allies).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0]; if (tg) { const n = Math.min(T.chirp(P.lv), tg.mhp - tg.hp); tg.hp += n; ev.push({ t: 'heal', id: tg.id, n }); } }
    checkPhase(B, ev); checkEnd(B, ev);
  }

  // 時間を進める。敵のゲージが満タンになったら、その場で行動する（出来事を返す）
  Bt.tick = function (B, dt) {
    const ev = []; if (B.over) return ev;
    B.time += dt;
    for (const c of [...alive(B.allies), ...alive(B.enemies)]) {
      const was = c.gauge;
      c.gauge = Math.min(100, c.gauge + Bt.speed(B, c) * dt);
      if (c.side === 'ally' && was < 100 && c.gauge >= 100) ev.push({ t: 'ready', id: c.id });
    }
    if (B.pet && !B.over && alive(B.allies).length) { B.pet.gauge += TG.PET.rate(B.pet.lv) * dt; if (B.pet.gauge >= 100) { petAct(B, ev); return ev; } } // お供は敵と同じ回には動かない
    for (const e of alive(B.enemies)) if (e.gauge >= 100 && !B.over) { ev.push(...Bt.enemyAct(B, e)); break; } // 1回に1体だけ（画面で見せる間を取る）
    return ev;
  };

  // 敵の次の行動（予告と実際は同じ式）
  Bt.nextAct = function (B, e) {
    const E = TG.ENEMIES[e.id], P = E.pattern, mode = Bt.stranded(B, e) ? 'stranded' : 'water';
    if (E.stackAtHigh && B.tide === 2 && (e.stack || 0) >= E.stackAtHigh) return E.stackAct; // 碑区画：3段に積み上がったら大碑崩し
    return P[mode][e.pat[mode] % P[mode].length];
  };
  Bt.enemyAct = function (B, e) {
    const ev = [], mode = Bt.stranded(B, e) ? 'stranded' : 'water';
    const k = Bt.nextAct(B, e), A = TG.ENEMY_ACTS[k];
    const forced = TG.ENEMIES[e.id].stackAct === k; // 大碑崩しは行動の順を進めない
    if (!forced) e.pat[mode]++; e.gauge = 0;
    const wide = A.target === 'all' || (A.wideAt && A.wideAt.includes(B.tide));
    ev.push({ t: 'act', id: e.id, side: 'enemy', name: A.name, k, wide });
    if (B.reflect) { // 水鏡写し：この行動をまるごと跳ね返す（守りも水位も関係なく、自分に返る。水位も動かない）
      B.reflect = false;
      const n = A.power > 0 ? Math.max(1, Math.round(e.atk * (e.mul || 1) * A.power / 100 * (wide ? 1.5 : 1))) : 0;
      ev.push({ t: 'reflect', id: e.id, n });
      if (n) { e.hp = Math.max(0, e.hp - n); ev.push({ t: 'dmg', id: e.id, side: 'enemy', n, el: A.el, notes: ['reflect'] }); if (e.hp === 0) ev.push({ t: 'down', id: e.id, side: 'enemy' }); }
      checkEnd(B, ev);
      return ev;
    }
    const wall = B.wall && Bt.get(B, B.wall);
    if (A.target !== 'none' && wall && wall.hp > 0) { // 圧力壁：ゲンバが1人でまとめて受ける
      B.wall = null; ev.push({ t: 'cover', id: wall.id });
      hit(B, e, wall, A.power * TG.SKILLS.wall[wide ? 'wide' : 'single'], A.el, ev);
      if (wall.w === 'kurogane' && wall.hp > 0 && e.hp > 0) { ev.push({ t: 'counter', id: wall.id }); hit(B, wall, e, 0, 'heat', ev, TG.WEAPONS.kurogane.counter); } // 紅鉄の機具：熱で返す
    } else if (A.target !== 'none') {
      const targets = wide ? alive(B.allies) : [R.pick(B, alive(B.allies))];
      for (const tg of targets) hit(B, e, tg, A.power, A.el, ev);
    }
    if (A.buff) { const mx = TG.ENEMIES[e.id].windMax || 2; e.mul = Math.min(mx, Math.round(((e.mul || 1) + A.buff) * 100) / 100); ev.push({ t: 'buff', id: e.id, mul: e.mul }); }
    if (A.tide) setTide(B, B.tide + A.tide, ev, 'enemy');
    // 錺の大水車：満潮では暴れる水車の流れが、敵が動くたびに仲間全員を打つ（ハグルマを止められるが、ただではない）
    const surge = TG.ENEMIES[e.id].surgeAtHigh;
    if (surge && B.tide === 2) { ev.push({ t: 'surge' }); for (const a of alive(B.allies)) hit(B, { atk: 0, side: 'enemy' }, a, 0, 'phys', ev, surge); }
    // 穀倉の腐れのガス：干潮では、敵が動くたびに仲間全員を打ち、胞子が育って敵の体力が戻る（火がついて燃え尽きた後は止まる）
    const E = TG.ENEMIES[e.id];
    if (B.tide === 0 && !B.gasBurnt && e.hp > 0) {
      if (E.gasAtLow) { ev.push({ t: 'gas' }); for (const a of alive(B.allies)) hit(B, { atk: 0, side: 'enemy' }, a, 0, 'phys', ev, E.gasAtLow); }
      if (E.regenAtLow) { const n = Math.min(E.regenAtLow, e.mhp - e.hp); if (n) { e.hp += n; ev.push({ t: 'regen', id: e.id, n }); } }
    }
    // 織の干潮：水面が鏡になり、敵が動くたびに鏡の影がそろう
    if (E.decoyAtLow && B.tide === 0 && e.hp > 0 && (e.decoy || 0) < E.decoyAtLow) { e.decoy = E.decoyAtLow; ev.push({ t: 'decoy', id: e.id, n: e.decoy }); }
    // 碑区画の満潮：動くたびに石板が1段積み上がる（大碑崩しの後は崩れて0に戻る）
    if (E.stackAtHigh && e.hp > 0) {
      if (forced) { e.stack = 0; ev.push({ t: 'stackFall', id: e.id }); }
      else if (B.tide === 2) { e.stack = Math.min(E.stackAtHigh, (e.stack || 0) + 1); ev.push({ t: 'stack', id: e.id, n: e.stack, max: E.stackAtHigh }); }
    }
    // 礎の調律機：動くたびに、錠を今の水位に合わせ直す（ずれが消える）
    if (lockOn(E, e) && e.hp > 0 && ++e.relockN % (E.relockEvery || 1) === 0 && e.lock !== B.tide) { e.lock = B.tide; ev.push({ t: 'relock', id: e.id, tide: B.tide }); } // relockEvery 回動くたびに
    // 終章の心臓：weakEvery 回動くたびに、弱い水位が巡る
    if (weakOn(E, e) && e.hp > 0 && ++e.weakN % E.weakEvery === 0) { e.weakI++; ev.push({ t: 'weak', id: e.id, tide: E.weakCycle[e.weakI % E.weakCycle.length] }); }
    // 汐垣の寮長：動くたびに水位を1段押し上げる（満潮まで）
    if (pushOn(E, e) && e.hp > 0 && B.tide < 2) { ev.push({ t: 'push', id: e.id }); setTide(B, B.tide + 1, ev, 'enemy'); }
    // 炉：干潮では動くたびに熱がたまる（攻撃が強まる）。ひびは行動のたびに塩で埋まっていく
    if (E.crackOnCool && e.hp > 0) {
      if (mode === 'stranded') { e.cracked = Math.max(0, (e.cracked || 0) - 1); if (!e.cracked) ev.push({ t: 'dive', id: e.id }); }
      else if (B.tide === 0 && (e.heat || 0) < E.heatMax) { e.heat = (e.heat || 0) + 1; e.mul = Math.round((1 + E.heatStep * e.heat) * 100) / 100; ev.push({ t: 'heat', id: e.id, n: e.heat, max: E.heatMax }); }
    }
    // 満潮では、敵が動くたびに仲間が少し湿る
    if (B.tide === 2) for (const a of alive(B.allies)) if (a.wet < 3) { a.wet++; ev.push({ t: 'wet', id: a.id, n: a.wet }); }
    checkPhase(B, ev); checkEnd(B, ev);
    return ev;
  };

  // ハセの測鉛：調律するたびに、敵に水の力で35（水位が変わった後の倍率で）
  function tuneHit(B, a, ev) {
    if (a.w !== 'omori') return; const e = alive(B.enemies)[0]; if (!e) return;
    ev.push({ t: 'tuneHit', id: a.id }); hit(B, a, e, 0, 'water', ev, TG.WEAPONS.omori.tuneHit);
  }
  // 仲間の行動。cmd：{k:'attack'|'anchor', target} {k:'tune', d:-1|+1} {k:'item', item, target} {k:'combo', id}
  Bt.act = function (B, id, cmd) {
    const ev = [], a = Bt.get(B, id);
    if (B.over || !a || a.hp <= 0 || a.gauge < 100) return [{ t: 'refused', why: 'notReady' }];
    const foe = () => (cmd.target && Bt.get(B, cmd.target) && Bt.get(B, cmd.target).hp > 0) ? Bt.get(B, cmd.target) : alive(B.enemies)[0];
    switch (cmd.k) {
      case 'attack': case 'anchor': {
        const sk = TG.SKILLS[cmd.k];
        if (!TG.FIGHTERS[id].cmds.includes(cmd.k)) return [{ t: 'refused', why: 'cmd' }];
        ev.push({ t: 'act', id, side: 'ally', name: sk.name, k: cmd.k });
        hit(B, a, foe(), sk.power, sk.el, ev);
        a.gauge = cmd.k === 'anchor' && a.w === 'sengoku' ? 0 : (sk.after || 0); // 千石錨：錨打ちの後も遅れない
        break;
      }
      case 'mend': { // ヨミ：仲間1人を回復して湿りを払う
        if (!TG.FIGHTERS[id].cmds.includes('mend')) return [{ t: 'refused', why: 'cmd' }];
        const tg = (cmd.target && Bt.get(B, cmd.target) && Bt.get(B, cmd.target).hp > 0) ? Bt.get(B, cmd.target) : alive(B.allies).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0];
        ev.push({ t: 'act', id, side: 'ally', name: TG.SKILLS.mend.name, k: 'mend' });
        const n = Math.min(TG.SKILLS.mend.heal + (a.w === 'suzuri' ? TG.WEAPONS.suzuri.mendPlus : 0), tg.mhp - tg.hp); tg.hp += n; ev.push({ t: 'heal', id: tg.id, n }); // 潮見の硯：+25
        if (tg.wet) { tg.wet = 0; ev.push({ t: 'cure', id: tg.id }); }
        a.gauge = 0;
        break;
      }
      case 'wall': { // ゲンバ：圧力壁
        if (!TG.FIGHTERS[id].cmds.includes('wall')) return [{ t: 'refused', why: 'cmd' }];
        ev.push({ t: 'act', id, side: 'ally', name: TG.SKILLS.wall.name, k: 'wall' });
        B.wall = id; ev.push({ t: 'wallUp', id }); a.gauge = 0;
        break;
      }
      case 'tune': {
        if (!TG.FIGHTERS[id].cmds.includes('tune')) return [{ t: 'refused', why: 'cmd' }];
        const to = B.tide + cmd.d;
        if (to < 0 || to > 2) return [{ t: 'refused', why: 'limit' }];
        ev.push({ t: 'act', id, side: 'ally', name: '調律', k: 'tune' });
        setTide(B, to, ev, 'tune'); B.tunes++; a.gauge = 0;
        tuneHit(B, a, ev);
        break;
      }
      // ---- 隠し魔法「潮術」----
      case 'ooshio': case 'chihiro': case 'tojishio': case 'funsha': {
        const H = TG.HIDDEN_SKILLS[cmd.k];
        if (!(B.extra[id] || []).includes(cmd.k)) return [{ t: 'refused', why: 'cmd' }];
        if (cmd.k === 'ooshio' && B.tide === 1) return [{ t: 'refused', why: 'limit' }];
        ev.push({ t: 'act', id, side: 'ally', name: H.name, k: cmd.k, hidden: true });
        if (cmd.k === 'ooshio') { setTide(B, 2 - B.tide, ev, 'tune'); B.tunes++; tuneHit(B, a, ev); a.gauge = 0; }
        else if (cmd.k === 'chihiro') { hit(B, a, foe(), H.power, H.el, ev); a.gauge = H.after; }
        else if (cmd.k === 'tojishio') { for (const x of alive(B.allies)) { const n = Math.min(H.healAll, x.mhp - x.hp); if (n) { x.hp += n; ev.push({ t: 'heal', id: x.id, n }); } if (x.wet) { x.wet = 0; ev.push({ t: 'cure', id: x.id }); } } a.gauge = 0; }
        else { for (const e of alive(B.enemies)) hit(B, Object.assign({}, a, { wide: true }), e, H.power, H.el, ev); a.hp = Math.max(1, a.hp - H.cost); ev.push({ t: 'selfCost', id, n: H.cost }); a.gauge = 0; }
        break;
      }
      case 'item': {
        const it = TG.ITEMS[cmd.item];
        if (!it || !(B.items[cmd.item] > 0) || !TG.BATTLE_ITEMS.includes(cmd.item)) return [{ t: 'refused', why: 'item' }];
        B.items[cmd.item]--; if (!B.items[cmd.item]) delete B.items[cmd.item];
        ev.push({ t: 'act', id, side: 'ally', name: it.name, k: 'item', item: cmd.item });
        if (it.throwFire) hit(B, a, foe(), 0, 'fire', ev, it.throwFire);
        else if (it.hpAll) { for (const x of alive(B.allies)) { const n = Math.min(it.hpAll, x.mhp - x.hp); if (n) { x.hp += n; ev.push({ t: 'heal', id: x.id, n }); } } } // 満ち潮の小瓶
        else if (it.revive) { // 白波の羽根：倒れた仲間を起こす
          const tg = Bt.get(B, cmd.target); if (!tg || tg.side !== 'ally' || tg.hp > 0) { B.items[cmd.item] = (B.items[cmd.item] || 0) + 1; return [{ t: 'refused', why: 'target' }]; }
          tg.hp = Math.round(tg.mhp * it.revive); tg.gauge = 0; ev.push({ t: 'revive', id: tg.id, n: tg.hp });
        }
        else if (it.gauge) { // 潮見の飴：ほかの仲間の ATB を満タンに
          const tg = Bt.get(B, cmd.target); if (!tg || tg === a || tg.hp <= 0) { B.items[cmd.item] = (B.items[cmd.item] || 0) + 1; return [{ t: 'refused', why: 'target' }]; }
          a.gauge = 0; tg.gauge = 100; ev.push({ t: 'haste', id: tg.id }); checkEnd(B, ev); return ev;
        }
        else {
          const tg = Bt.get(B, cmd.target) || a;
          if (it.hp) { const n = Math.min(it.hp, tg.mhp - tg.hp); tg.hp += n; ev.push({ t: 'heal', id: tg.id, n }); }
          if (it.cure && tg.wet) { tg.wet = 0; ev.push({ t: 'cure', id: tg.id }); }
        }
        a.gauge = 0;
        break;
      }
      case 'combo': {
        const C = TG.COMBOS[cmd.id];
        if (!C || !Bt.combosFor(B, id).includes(cmd.id)) return [{ t: 'refused', why: 'combo' }];
        ev.push({ t: 'combo', id: cmd.id, name: C.name, who: C.participants.slice() });
        if (C.once) (B.usedOnce = B.usedOnce || {})[cmd.id] = true; // 新しい潮位線：戦闘ごとに1回
        if (C.tide) setTide(B, B.tide + C.tide, ev, 'combo');
        if (C.preTide != null) setTide(B, C.preTide, ev, 'combo'); // 沸点調律：先に干潮まで下げる
        if (C.wetFoe) for (const e of alive(B.enemies)) { e.wet = 1; ev.push({ t: 'wetFoe', id: e.id }); } // 墨の雷雲：先に湿らせる
        const atk = C.participants.reduce((s, p) => s + Bt.get(B, p).atk, 0); // 加わる全員の攻撃を合わせる
        if (!C.support) for (let h = 0; h < (C.hits || 1); h++) for (const e of (C.target === 'all' ? alive(B.enemies) : [foe()])) {
          if (!e || e.hp <= 0) continue; // 連打の途中で倒れたら、残りの打撃は空振り（1体の技で foe() が空になる）
          hit(B, { atk, side: 'ally', pierce: C.pierce, wide: C.target === 'all' }, e, C.power, C.el, ev);
          if (C.delay) e.gauge = Math.max(-50, e.gauge - C.delay);
          if (C.armorBreak && e.hp > 0 && !e.defDown) { e.defDown = true; ev.push({ t: 'armor', id: e.id }); }
        }
        for (const p of C.participants) Bt.get(B, p).gauge = 0;
        for (const x of alive(B.allies)) {
          if (C.healAll) { const n = Math.min(C.healAll, x.mhp - x.hp); if (n) { x.hp += n; ev.push({ t: 'heal', id: x.id, n }); } }
          if (C.cure && x.wet) { x.wet = 0; ev.push({ t: 'cure', id: x.id }); }
          if (C.gaugeAll) x.gauge = C.participants.includes(x.id) ? C.gaugeAll : Math.min(100, Math.max(0, x.gauge) + C.gaugeAll);
        }
        if (C.setTide != null) setTide(B, C.setTide, ev, 'combo');
        if (C.reflect) { B.reflect = true; ev.push({ t: 'mirror' }); }
        if (C.barrier) { for (const x of alive(B.allies)) x.barrier = true; ev.push({ t: 'barrier' }); }
        if (C.strip) for (const e of alive(B.enemies)) if (e.mul > 1 || e.defUp) { e.mul = 1; ev.push({ t: 'strip', id: e.id }); }
        if (C.topple) for (const e of alive(B.enemies)) topple(B, e, ev); // 大水門落とし：積み上がった石板を崩す
        if (C.atkUp && !B.atkUp) { B.atkUp = true; for (const x of alive(B.allies)) x.atk = Math.round(x.atk * C.atkUp); ev.push({ t: 'atkUp', mul: C.atkUp }); } // 進水祭り
        B.combos++;
        break;
      }
      default: return [{ t: 'refused', why: 'cmd' }];
    }
    checkPhase(B, ev); checkEnd(B, ev);
    return ev;
  };

  // 予告：敵の次の行動と、それで何が起きるか、水位を変えたらどうなるか（潮葬の庭の seaChange の考え）
  Bt.forecast = function (B) {
    const e = alive(B.enemies)[0]; if (!e) return null;
    const k = Bt.nextAct(B, e), A = TG.ENEMY_ACTS[k], T = TG.TIDE_NAMES, lines = [];
    const wide = A.target === 'all' || (A.wideAt && A.wideAt.includes(B.tide));
    lines.push((B.reflect ? '【跳ね返す】' : B.wall && A.target !== 'none' ? '【ゲンバがかばう】' : '') + `${A.name}（${A.target === 'none' ? '攻撃なし' : wide ? '全体' : '1人'}）` + (e.mul > 1 ? ` ${TG.ENEMIES[e.id].crackOnCool ? '熱' : 'ぜんまい'}×${e.mul.toFixed(1)}` : '') + (A.tide > 0 && B.tide < 2 ? `→ 水位が上がる（${T[B.tide]}→${T[B.tide + 1]}）` : A.tide < 0 && B.tide > 0 ? `→ 水位が下がる（${T[B.tide]}→${T[B.tide - 1]}）` : ''));
    const X = TG.ENEMIES[e.id].text;
    if (TG.ENEMIES[e.id].hideAtHigh && B.tide === 2 && !B.reflect) lines[0] = '？？？（紅の幕の向こうで、何かが動いた）'; // 織の満潮：予告が見えない
    const EE = TG.ENEMIES[e.id];
    const lockTxt = EE.phases ? ['（試練1 錠：' + TG.TIDE_NAMES[e.lock] + '）', '（試練2 弱い水位：' + TG.TIDE_NAMES[EE.weakCycle[e.weakI % EE.weakCycle.length]] + '）', '（試練3 押し上げ：干潮で届く）'][e.phase] : EE.lockDiff ? `（錠：${TG.TIDE_NAMES[e.lock]}）` : EE.weakCycle ? `（弱い水位：${TG.TIDE_NAMES[EE.weakCycle[e.weakI % EE.weakCycle.length]]}）` : '';
    const heat = lockTxt || (TG.ENEMIES[e.id].crackOnCool ? (e.cracked ? `（ひび あと${e.cracked}回）` : `（熱 ${e.heat || 0}/${TG.ENEMIES[e.id].heatMax}）`) : '');
    const stk = heat || (TG.ENEMIES[e.id].stackAtHigh && (B.tide === 2 || e.stack > 0) ? `（積み上がり ${e.stack || 0}/${TG.ENEMIES[e.id].stackAtHigh}）` : '');
    lines.push((Bt.stranded(B, e) ? X.broken : X.guard + (e.decoy ? `（鏡の影 ${e.decoy}）` : '')) + stk);
    lines.push(X.tide[B.tide]);
    return { name: A.name, k, wide, lines };
  };

  // 結果を S に戻す（勝ち：倒れた仲間は体力1で起きる／持ち物は使った分だけ減る）
  Bt.applyResult = function (S, B) {
    S.party = S.party || {};
    for (const a of B.allies) S.party[a.id] = { hp: Math.max(1, a.hp) };
    S.items = Object.assign({}, B.items);
    S.stats = S.stats || {}; S.stats.tunesMax = Math.max(S.stats.tunesMax || 0, B.tunes); // 結末Dの「調律のしすぎ」を後で決めるための記録
  };
})();
