'use strict';
// 戦場データ
//
// 形式（1戦場＝1ファイル。js/data/battles/ID.js に置き、index.html に <script> を足す）
// BATTLES['ID'] = {
//   name      表示名
//   goal      勝利条件の文（画面に出す）
//   victory   勝利条件（作業A5）。どの条件でも、敵を全滅させれば勝ち
//             { type: 'annihilate' }                        全滅
//             { type: 'boss', tag: 'grad' }                 指定の敵（enemies の tag）を撃破または説得
//             { type: 'defend', rounds: 6 }                 6ラウンド守り切る（全員が1回ずつ動くと1ラウンド）
//             { type: 'reach', tiles: [[x, y]], who? }      指定のマスに到達（who は仲間id。省略で誰でも）
//   lose      敗北条件（省略可。味方の全滅は常に敗北）
//             { protect: ['rou'], rounds: 10 }              指定の仲間・tag が倒れたら負け／ラウンド超過で負け
//   events    戦闘中イベント（省略可）。手番の開始ごとに when を調べ、満たしたら1回だけ実行（repeat: true で毎回）
//             [{ id?, when: { start | round: n | ko: tag | hpBelow: { tag, ratio } | reach: { tiles, who? } | flag | every: n | alive: tag },
//                flags: [...] はすべての戦闘フラグ、gameFlag: 'f.名前' は物語のフラグ（Game.state.flags）が立っているとき
//                every: n は n ラウンドごと（repeat: true と組で）、alive: tag はその敵が生きている間だけ（2-4 守護像の復活）
//                talk?: [{ who, text }], spawn?: [敵データ＋{ x, y, team? }], flag?, win?, lose? }]
//   lift      昇降機（地形 'e'）{ heights: [0, 4], every: 1 }。water { levels: [0, 2], every: 2 }（水位、N-3）。crumble { tiles, perRound }、dark { lights, torches, torchRadius }（js/battle/gimmicks.js）
//   events の実行内容には tiles: [[x, y, 高さ, 地形?]]（スイッチで橋を下ろす など）も書ける
//   joinOnWin 勝ったら仲間に加わる人物id の配列（1-3 のヨハン など）
//   onWin     勝ったときに呼ぶ関数 onWin(result)。result.flags に物語のフラグを足せる（第3章の結末の格 endingFlags）
//   leaveOnWin 勝ったら隊を一時離脱する仲間id の配列（C-4 のテオ）。仲間データに away: true
//   absent    この戦場から隊を離れている仲間id（出撃させない。L-1 のシエナ）。仲間データに away: true
//   gold?       勝利で得る銀貨（省略時は 敵のLv合計 × GOLD_PER_ENEMY_LV）
//   events の optional: true は寄り道の目標（1-4 の水売りの救出）。自動対戦の味方は目的地にしない
//   events の実行内容：talk / spawn（{ member: 人物id, guest? } で味方・加勢も出せる）/ join: 人物id（その場で味方に加わる）
//             / leave: tag（撤退させる）/ tiles / flag / win / lose
//   persuade  説得（省略可）[{ by: 仲間id, target: 敵の tag, flag?, join?: 仲間になる人物id, talk? }]
//   heights   高さ 0〜9 の文字列を行ごとに（行＝y、列＝x）。正方形
//   terrain   地形の1文字を行ごとに（js/data/terrain.js）
//   props     小物（省略可）[[x, y, 小物ID], ...]（js/data/terrain.js の PROPS。'none' で既定の小物を消す）
//             森は木、岩は岩山が自動で立つ。通れない小物（家・城壁・井戸など）を置いたマスは通れなくなる
//   rot       最初の視点（0〜3）
//   deploy    味方の初期配置マス [x, y] の配列（出撃の順に並ぶ。数＝出撃できる上限）
//   deployDir 味方の最初の向き（0=+x 1=+y 2=-x 3=-y）
//   enemies   [{ type, lv, x, y, dir, name?, elem?, cls?, equip?, boss?, tag?, machine?, ai? }]（ai は js/data/ai.js の性格ID）
//             type は ENEMY_TYPES のID。name 等を書けば上書き
//   intro     戦闘開始時のログ
// }

const BATTLES = {};
