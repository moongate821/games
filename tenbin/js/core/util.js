'use strict';
// 共通の定数・ユーティリティ・状態の初期化

let N = 12; // マップの一辺。戦場ごとに initState() で決まる
const TW = 64, TH = 32, HZ = 16, BASE = 10;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
const OX = canvas.width / 2, OY = 150;

let S = null;

// ---------- 基本ユーティリティ ----------
// 戦闘イベントの通知。演出・会話・効果音はここを購読する（ルール側は emit するだけ）
// 一覧は docs/分担表.md の「戦闘イベント」
const Bus = {
  handlers: {},
  on(name, fn) { (this.handlers[name] ||= []).push(fn); },
  off(name, fn) { this.handlers[name] = (this.handlers[name] || []).filter((f) => f !== fn); },
  emit(name, data) { for (const fn of this.handlers[name] || []) { try { fn(data); } catch (e) { console.error(e); } } },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const key = (x, y) => y * N + x;
const unkey = (k) => [k % N, Math.floor(k / N)];
// 戦闘速度（作業A9）。設定画面が Speed.battle に 0.5〜2 を入れる。待ち時間はすべて ms / Speed.battle
const Speed = { battle: 1 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / Speed.battle));
function tile(x, y) { return (x < 0 || y < 0 || x >= N || y >= N) ? null : S.tiles[key(x, y)]; }
function unitAt(x, y) { return S.units.find((u) => u.alive && u.x === x && u.y === y) || null; }
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
function dirToward(fx, fy, tx, ty) {
  const dx = tx - fx, dy = ty - fy;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}
function opponents(u) { return S.units.filter((o) => o.alive && o.team !== u.team); }
function allies(u) { return S.units.filter((o) => o.alive && o.team === u.team); }

// 小物を置く（js/data/terrain.js の PROPS）。t.prop に小物ID。通れない小物は地形を 'h' 建物に
function placeProps(tiles, list) {
  for (const [x, y, id] of list || []) {
    const t = tiles[y * N + x];
    if (!t) continue;
    t.prop = id;
    if (PROPS[id]?.block && !TERRAIN[t.t].block) t.t = 'h';
  }
  for (const t of tiles) {
    const pool = TERRAIN_PROPS[t.t];
    if (!t.prop && pool) t.prop = pool[(t.x * 7 + t.y * 5 + ((t.x * t.y) >> 1)) % pool.length]; // 行と列の両方で散らす
    if (t.prop === 'none') delete t.prop;
  }
}

// ---------- 初期化 ----------
// 戦闘の状態 S を、Battle（js/battle/units.js）の戦場と仲間から作り直す
function initState() {
  const d = Battle.def();
  N = d.heights.length;
  const tiles = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    tiles.push({ x, y, h: +d.heights[y][x], t: d.terrain[y][x] });
  }
  placeProps(tiles, d.props);
  S = { tiles, units: [], rot: d.rot ?? 2, current: null, mode: 'wait', moved: false, acted: false, actWt: null,
    origin: null, hover: null, range: null, moveMap: null, skill: null, threat: null,
    popups: [], busy: false, over: false, predWt: null, facePreview: null,
    round: 1, actedSet: new Set(), telegraphs: [], telegraphSeq: 0, flags: {}, firedEvents: new Set(), exp: {} };
  S.units = Battle.buildUnits();
  Gimmick.init();
  document.getElementById('log').innerHTML = '';
  document.getElementById('overlay').style.display = 'none';
  log(`<b>${d.name}</b>　${d.intro || ''}`);
  log(`勝利条件：${d.goal}`);
}

function log(html) {
  const el = document.getElementById('log');
  el.insertAdjacentHTML('beforeend', `<div>${html}</div>`);
  el.scrollTop = el.scrollHeight;
}
