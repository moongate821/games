'use strict';
// 街の施設を章に合わせて少しずつ開ける（2026-12-17 オーナー決定。Claude）
// at：街から次に向かう本筋の戦場がこの段階以降なら開く（stageRank で比べる。P＝0、1-n＝n、各ルートの n＝4＋n、3-n＝8＋n）
// 開発用の戦闘と、強くてニューゲーム（flags.cycle が2以上）は最初から全部開く
// line：初めて開いたとき、街の上に一度だけ出す一言
const FACILITY_UNLOCKS = [
  { id: 'district',   obj: 'District',   at: 1, name: '底段の復興',     line: '底段の井戸端で、配水を待つ人たちが列を作りはじめた。' },
  { id: 'vault',      obj: 'Vault',      at: 2, name: '古い切符',       line: '鍛冶場の床下から、七枚の水位標が描かれた古い切符が出てきた。' },
  { id: 'companions', obj: 'Companions', at: 3, name: '魔物の宿',       line: '鍛冶通りの裏庭を、宿の主人が魔物のために開けてくれた。' },
  { id: 'echoes',     obj: 'Echoes',     at: 4, name: '焚き火の約束',   line: '宿の中庭に焚き火が灯った。仲間と腰を下ろして話せそうだ。' },
  { id: 'guild',      obj: 'Guild',      at: 5, name: '依頼所と手紙',   line: '市場の掲示板に、闘技場と賞金首の貼り紙が出た。仲間あての手紙も届きはじめた。' },
  { id: 'frontier',   obj: 'Frontier',   at: 6, name: '外伝　八つ目の鐘', line: '境の村から、八つ目の鐘の噂が届いた。' },
  { id: 'spire',      obj: 'Spire',      at: 7, name: '無限回廊',       line: '風見の塔の扉が、風に押されて開いた。' },
];
function stageRank(id) {
  if (!id || /^P-/.test(id)) return 0;
  let m = /^1-(\d)/.exec(id); if (m) return +m[1];
  m = /^[NLC]-(\d)/.exec(id); if (m) return 4 + +m[1];
  m = /^3-(\d)/.exec(id); if (m) return 8 + +m[1];
  return 99;
}

// 難易度（はじめからで選ぶ。セーブ枠ごとに flags.difficulty。旧セーブは normal）
// mul：敵の HP・物攻・魔攻・物防・魔防（ボスも含む。隠し報酬の代償とは掛け算）
const DIFFICULTY = {
  easy:   { name: 'やさしい', mul: 0.85, note: '敵が少し弱い。物語を楽しみたい人に' },
  normal: { name: 'ふつう',   mul: 1,    note: '手応えのある難しさ。作り手の想定' },
  hard:   { name: '厳しい',   mul: 1.15, note: '敵が強い。何度も負けて工夫したい人に' },
};
const DIFFICULTY_STATS = ['hp', 'atk', 'mag', 'def', 'mdef'];
