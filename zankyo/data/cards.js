// 刻板（札）。設計\05・08の3章。縦切りの最小版で使う札だけ先に入れる。
// shape: bounce(壁ではね返る) / self / adj / line(n) / area3(中心は向いた方向へ dist マス) / cross / sight(見えている敵 range マス内 maxHit 体) / arc(前の3マス) / fan(前の扇6マス) / around(まわり radius マス)
// fx: 効果の列。damage は power>0 のとき自動。terrain は地形を置く。status は状態。
(function () {
  const EG = window.EG = window.EG || {};
  EG.CARDS = {
    c01: { id: 'c01', name: '斬る', el: null, rarity: 1, cost: 1, ap: 100, shape: 'adj', power: 130, poise: 20, fx: [], desc: '隣の敵を強く斬る（崩し20）' },
    c02: { id: 'c02', name: '一歩', el: null, rarity: 1, cost: 0, ap: 50, shape: 'self', power: 0, fx: [{ t: 'step' }], desc: '向いた方へ半分の時間で1歩' },
    c03: { id: 'c03', name: '構え', el: null, rarity: 1, cost: 1, ap: 100, shape: 'self', power: 0, fx: [{ t: 'status', id: 'guard', turns: 2 }], desc: '次に受けるダメージを半分' },
    c06: { id: 'c06', name: '炎の矢', el: 'fire', rarity: 1, cost: 1, ap: 100, shape: 'line', range: 3, magic: true, power: 120, poise: 5, fx: [], desc: '直線3マスに炎。油に当たると爆炎' },
    c07: { id: 'c07', name: '油を撒く', el: null, rarity: 1, cost: 1, ap: 100, shape: 'area3', dist: 2, power: 0, fx: [{ t: 'terrain', kind: 'oil' }], desc: '2マス先の3×3を油膜に' },
    c08: { id: 'c08', name: '火口', el: 'fire', rarity: 1, cost: 0, ap: 100, shape: 'adj', magic: true, power: 40, poise: 0, fx: [], desc: '隣のマスに小さな火。地形の反応用' },
    c09: { id: 'c09', name: '水を呼ぶ', el: null, rarity: 1, cost: 1, ap: 100, shape: 'cross', dist: 2, power: 0, fx: [{ t: 'terrain', kind: 'water' }], desc: '2マス先の十字を水たまりに' },
    c13: { id: 'c13', name: '雷の針', el: 'thunder', rarity: 1, cost: 1, ap: 100, shape: 'line', range: 4, magic: true, power: 100, poise: 10, fx: [{ t: 'status', id: 'shock', turns: 1, onHit: true }], desc: '直線4マスに雷。水たまり全体へ流れる' },
    c11: { id: 'c11', name: '凍える息', el: 'ice', rarity: 1, cost: 1, ap: 100, shape: 'line', range: 3, magic: true, power: 90, poise: 10, fx: [], desc: '直線3マスに冷気。水を凍らせる' },
    // ---- 2026-12-19 段2で追加（Gemini相談：敵を動かす・山札を掘る・地形を使う＝腕が効く役割） ----
    c04: { id: 'c04', name: '突き', el: null, rarity: 1, cost: 1, ap: 100, shape: 'line', range: 2, pierce: true, power: 110, poise: 15, fx: [], role: 'attack', desc: '2マス先まで貫く（2体まで当たる）' },
    c05: { id: 'c05', name: '足払い', el: null, rarity: 1, cost: 1, ap: 100, shape: 'adj', power: 60, poise: 50, fx: [], role: 'control', desc: '弱いが崩し50。崩れた敵は1手番休み' },
    c25: { id: 'c25', name: '背後取り', el: null, rarity: 2, cost: 1, ap: 100, shape: 'line', range: 2, power: 120, poise: 20, fx: [{ t: 'backstab' }], role: 'position', desc: '2マス内の敵の背後へ回り、斬る' },
    c26: { id: 'c26', name: '引き寄せ', el: null, rarity: 1, cost: 1, ap: 100, shape: 'line', range: 4, power: 0, fx: [{ t: 'pull' }], role: 'position', desc: '4マス内の敵を隣へ引く。敵は背を向ける' },
    c41: { id: 'c41', name: '写し絵', el: null, rarity: 2, cost: 0, ap: 50, shape: 'self', power: 0, fx: [{ t: 'recall' }], role: 'deck', desc: '直前に使った札を山札の一番上へ戻す' },
    c42: { id: 'c42', name: '残響の息吹', el: 'spirit', rarity: 2, cost: 0, ap: 50, shape: 'self', power: 0, fx: [{ t: 'refresh' }], role: 'deck', desc: 'ほかの手札を捨て、3枚引き直す' },
    c43: { id: 'c43', name: '導火線', el: 'fire', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 5, pierce: true, oilOnly: true, magic: true, power: 25, poise: 0, fx: [], role: 'combo', desc: '直線5マスの油すべてに火をつける' },
    c44: { id: 'c44', name: '霜柱', el: 'ice', rarity: 2, cost: 1, ap: 100, shape: 'adj', power: 0, fx: [{ t: 'icewall', hp: 15 }], role: 'control', desc: '前に氷柱（体力15）。隣の敵は凍える' },
    c45: { id: 'c45', name: '鏡盾', el: null, rarity: 2, cost: 1, ap: 100, shape: 'self', power: 0, fx: [{ t: 'status', id: 'mirror', turns: 2 }], role: 'defense', desc: '2手番、被ダメージ×0.4。隣の攻撃をはね返す' },
    c47: { id: 'c47', name: '残響の光球', el: null, rarity: 3, cost: 1, ap: 150, shape: 'area3', dist: 3, magic: true, power: 150, poise: 30, fx: [], role: 'attack', desc: '光を溜め、3マス先で光の球を炸裂（3×3に大打撃）。溜めに時間がかかる' },
    c48: { id: 'c48', name: '刻板の陣', el: null, rarity: 3, cost: 1, ap: 150, shape: 'sight', range: 5, maxHit: 4, magic: true, power: 110, poise: 25, fx: [], role: 'attack', desc: '刻板を頭上に並べ、見えている敵（5マス内・4体まで）へ光の柱を落とす' },
    c46: { id: 'c46', name: '断罪の刃', el: null, rarity: 3, cost: 1, ap: 100, shape: 'adj', power: 300, poise: 40, fx: [{ t: 'sacrifice', pct: 0.2, vsStatus: 1.6 }], role: 'attack', desc: '体力の2割を払い大打撃。状態異常の敵に×1.6' },

    // ---- 2026-12-19 技と演出の案100（設計\12）から。2章の報酬に出す ----
    c49: { id: 'c49', name: '刻針の連打', el: null, rarity: 2, cost: 1, ap: 100, shape: 'adj', power: 50, hits: 3, poise: 5, fx: [{ t: 'quickOnKill' }], role: 'attack', desc: '隣の敵へ3回の小さな打撃。倒すと次の手番が早く来る' },
    c50: { id: 'c50', name: '灰の弧月', el: null, rarity: 1, cost: 1, ap: 100, shape: 'arc', power: 90, poise: 15, fx: [{ t: 'douse' }], role: 'control', desc: '前の3マスを薙ぐ。燃えている床を灰にして消す' },
    c51: { id: 'c51', name: '鉛の分銅', el: null, rarity: 1, cost: 1, ap: 100, shape: 'line', range: 4, power: 90, poise: 20, fx: [{ t: 'knock', n: 1 }], role: 'position', desc: '4マス内の敵に分銅。1マス押し返す（壁なら追加の打撃）' },
    c52: { id: 'c52', name: '避雷の杭', el: 'thunder', rarity: 2, cost: 1, ap: 100, shape: 'area3', dist: 3, magic: true, power: 70, poise: 10, fx: [{ t: 'status', id: 'shock', turns: 1, onHit: true }], role: 'combo', desc: '3マス先に杭を打ち、3×3へ雷を呼ぶ。水・油・毒に流れる' },
    c53: { id: 'c53', name: '氷結の足枷', el: 'ice', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 3, magic: true, power: 40, poise: 10, fx: [{ t: 'status', id: 'freeze', turns: 1, onHit: true }, { t: 'iceAround' }], role: 'control', desc: '敵を凍らせ、まわりの水たまりを氷に変える' },
    c54: { id: 'c54', name: '鬼火の連鎖', el: 'fire', rarity: 3, cost: 1, ap: 100, shape: 'line', range: 4, magic: true, power: 90, poise: 5, fx: [{ t: 'wisp', power: 70, max: 3, range: 3 }], role: 'attack', desc: '炎の矢。倒すと鬼火が近くの敵へ跳ぶ（3回まで）' },
    c55: { id: 'c55', name: '灼熱の烙印', el: null, rarity: 2, cost: 1, ap: 100, shape: 'cross', dist: 2, power: 0, fx: [{ t: 'brand', power: 170 }], role: 'combo', desc: '床に烙印。次の自分の手番の始めに炎が爆ぜる（敵は避けようとする）' },
    c56: { id: 'c56', name: '引き寄せの陣', el: null, rarity: 2, cost: 1, ap: 100, shape: 'sight', range: 4, maxHit: 4, power: 0, fx: [{ t: 'gather' }], role: 'position', desc: '見えている敵（4マス内）を1マスずつ引き寄せる' },
    c57: { id: 'c57', name: '霜の陣', el: 'ice', rarity: 3, cost: 1, ap: 150, shape: 'sight', range: 5, maxHit: 4, magic: true, power: 45, poise: 10, fx: [{ t: 'status', id: 'freeze', turns: 1, onHit: true }], role: 'control', desc: '刻板の陣の氷。見えている敵を凍らせる' },
    c58: { id: 'c58', name: '炎の雨', el: 'fire', rarity: 3, cost: 1, ap: 150, shape: 'sight', range: 5, maxHit: 4, magic: true, power: 55, poise: 5, fx: [], role: 'attack', desc: '刻板の陣の炎。見えている敵へ炎が降る（油の上なら爆炎）' },
    c59: { id: 'c59', name: '弔いの鐘', el: 'spirit', rarity: 2, cost: 1, ap: 100, shape: 'around', radius: 2, magic: true, power: 55, poise: 10, fx: [{ t: 'vsTag', tag: 'spirit', mult: 2.5 }], role: 'attack', desc: 'まわり2マスに鐘の波紋。霊の敵に2.5倍' },
    c60: { id: 'c60', name: '墓碑の踏み潰し', el: 'earth', rarity: 2, cost: 1, ap: 100, shape: 'around', radius: 1, power: 75, poise: 30, fx: [{ t: 'strip' }], role: 'control', desc: 'まわり1マスに土の衝撃。敵の構えを崩す。水たまりは泥に' },
    c61: { id: 'c61', name: '隆起の拳', el: 'earth', rarity: 1, cost: 1, ap: 100, shape: 'adj', power: 0, fx: [{ t: 'wall', sub: 'rock', name: '岩柱', hp: 25, life: 4 }], role: 'defense', desc: '前に岩柱（体力25・4手番で崩れる）。道と視線をふさぐ' },
    c62: { id: 'c62', name: '潮騒の壁', el: null, rarity: 1, cost: 1, ap: 100, shape: 'arc', power: 40, poise: 10, fx: [{ t: 'knock', n: 1 }, { t: 'terrain', kind: 'water' }], role: 'control', desc: '前の3マスに波。敵を押し返し、水たまりを作る' },
    c63: { id: 'c63', name: '魂の糸切り', el: 'spirit', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 3, magic: true, power: 80, poise: 5, fx: [{ t: 'drain', pct: 0.6 }], role: 'attack', desc: '敵と魂を結んで断つ。与えた打撃の6割を回復' },
    c64: { id: 'c64', name: '封緘の帯', el: null, rarity: 1, cost: 1, ap: 100, shape: 'line', range: 4, power: 0, fx: [{ t: 'status', id: 'slow', turns: 3, onHit: true }, { t: 'cancel' }], role: 'control', desc: '敵を札の帯で縛る。遅くし、予告していた技を止める' },
    c65: { id: 'c65', name: '針孔の抜刀', el: null, rarity: 2, cost: 1, ap: 100, shape: 'adj', power: 150, poise: 10, ignoreDef: true, fx: [{ t: 'sacrifice', pct: 0.08, vsStatus: 1 }], role: 'attack', desc: '体力を少し払い、守りを無視して斬る' },
    c66: { id: 'c66', name: '帳簿の裁断', el: null, rarity: 1, cost: 1, ap: 100, shape: 'line', range: 3, power: 70, poise: 10, fx: [{ t: 'strip' }], role: 'control', desc: '回る札で裁つ。敵の構え・鏡盾を消す' },
    c67: { id: 'c67', name: '硝子の破片', el: 'ice', rarity: 2, cost: 1, ap: 100, shape: 'fan', power: 55, poise: 5, fx: [{ t: 'status', id: 'bleed', turns: 3, onHit: true }], role: 'attack', desc: '前の扇形に破片。当たった敵は出血する' },
    c68: { id: 'c68', name: '沸騰の飛沫', el: 'fire', rarity: 1, cost: 1, ap: 100, shape: 'area3', dist: 2, magic: true, power: 35, poise: 0, fx: [], role: 'combo', desc: '2マス先の3×3に熱い湯玉。水たまりは霧に、油は爆ぜる' },
    c69: { id: 'c69', name: '影の槍', el: null, rarity: 2, cost: 1, ap: 100, shape: 'line', range: 3, pierce: true, power: 100, poise: 15, fx: [{ t: 'status', id: 'guard', turns: 2 }], role: 'defense', desc: '影の槍で3マス貫き、自分は構える' },
    c70: { id: 'c70', name: '煤の渦巻き', el: 'fire', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 4, magic: true, power: 70, poise: 5, fx: [{ t: 'pull' }], role: 'position', desc: '4マス内の敵を炎の渦で隣へ引き寄せ、焼く' },
    c71: { id: 'c71', name: '沈み潮', el: null, rarity: 1, cost: 1, ap: 100, shape: 'area3', dist: 2, power: 0, fx: [{ t: 'terrain', kind: 'water' }, { t: 'status', id: 'slow', turns: 2, onHit: true }], role: 'control', desc: '2マス先の3×3を水に沈め、敵を遅くする' },
    c72: { id: 'c72', name: '亀裂の走査', el: 'earth', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 4, pierce: true, power: 55, poise: 35, fx: [], role: 'control', desc: '直線4マスに亀裂。崩しが強く、敵を転ばせる' },
    c73: { id: 'c73', name: '天秤の判決', el: null, rarity: 3, cost: 1, ap: 150, shape: 'sight', range: 5, maxHit: 1, pickStrong: true, magic: true, power: 90, poise: 30, fx: [{ t: 'judge' }], role: 'attack', desc: '見えている中で一番強い敵に金と赤の柱。体力が多い敵ほど重い' },
    // ---- 2026-12-20 案100の残り（設計\12）。3章（鏡面回廊）の報酬に出す ----
    c75: { id: 'c75', name: '断章の斬り上げ', el: null, rarity: 1, cost: 1, ap: 100, shape: 'adj', power: 100, poise: 15, fx: [{ t: 'vsTag', tag: 'flying', mult: 2 }], role: 'attack', desc: '下から縦に斬り上げる。飛ぶ敵に2倍' },
    c76: { id: 'c76', name: '残響の跳弾', el: 'spirit', rarity: 2, cost: 1, ap: 100, shape: 'bounce', range: 8, bounces: 2, maxHit: 3, magic: true, power: 70, poise: 10, fx: [], role: 'attack', desc: '青白い球が壁で2回はね返る。はね返るたび威力+30%（3体まで）' },
    c77: { id: 'c77', name: '白夜の霞', el: null, rarity: 1, cost: 1, ap: 100, shape: 'around', radius: 1, power: 0, fx: [{ t: 'selfTerrain', kind: 'fog' }, { t: 'terrain', kind: 'fog' }, { t: 'status', id: 'blind', turns: 3, onHit: true }], role: 'defense', desc: 'まわりを乳白色の霞に。敵は目がくらむ（遠くへの技の届く距離−1）。霞の中のレンは炎の打撃が半分' },
    c78: { id: 'c78', name: '蒸気の裂帛', el: 'fire', rarity: 2, cost: 1, ap: 100, shape: 'cross', dist: 2, magic: true, power: 60, poise: 10, fx: [{ t: 'terrain', kind: 'water' }], role: 'combo', desc: '十字に熱い帯。水を呼んですぐ蒸発させ、霧を作る' },
    c79: { id: 'c79', name: '零度の刻印', el: 'ice', rarity: 2, cost: 1, ap: 100, shape: 'line', range: 4, magic: true, power: 35, poise: 5, fx: [{ t: 'status', id: 'chill', turns: 4, onHit: true }], role: 'combo', desc: '暗い青の六角の印。印のついた敵は、次の氷の打撃が2倍' },
    c80: { id: 'c80', name: '球電の追尾', el: 'thunder', rarity: 2, cost: 1, ap: 100, shape: 'adj', power: 0, fx: [{ t: 'seeker', power: 90, turns: 3 }], role: 'attack', desc: '小さな紫電を放つ。自分の手番ごとに近い敵へ2マス寄り、触れると感電（3手番で消える）' },
    c81: { id: 'c81', name: '砂塵の幕', el: 'earth', rarity: 1, cost: 1, ap: 100, shape: 'area3', dist: 1, power: 0, fx: [{ t: 'status', id: 'blind', turns: 2, onHit: true }], role: 'control', desc: '目の前の3×3に砂ぼこり。油を埋めて消し、敵の目をくらませる' },
    c82: { id: 'c82', name: '陥没の口', el: 'earth', rarity: 2, cost: 1, ap: 100, shape: 'adj', power: 120, poise: 30, fx: [{ t: 'terrain', kind: 'pit' }], role: 'control', desc: '床を崩して敵を落とす打撃。そのマスは穴になる（入ると打撃と転倒）' },
    c83: { id: 'c83', name: '依代の影', el: 'spirit', rarity: 3, cost: 1, ap: 100, shape: 'line', range: 3, power: 90, poise: 15, fx: [{ t: 'shade', life: 3 }], role: 'position', desc: 'レンの影が敵の背後に立って斬る。影は3手番残り、毎手番となりの敵を斬る' },
    c84: { id: 'c84', name: '残響の蓄え', el: 'spirit', rarity: 2, cost: 0, ap: 50, shape: 'self', power: 0, fx: [{ t: 'status', id: 'hoard', turns: 12 }], role: 'deck', desc: '12手番、札を使うたびに頭上の札が1枚増える。5枚で次の札の威力が2倍' },
    c74: { id: 'c74', name: '写し身の柱', el: 'spirit', rarity: 2, cost: 0, ap: 100, shape: 'adj', power: 0, fx: [{ t: 'wall', sub: 'decoy', name: '写し身', hp: 12, life: 3, taunt: true }], role: 'defense', desc: '前に半透明の写し身（3手番）。近くの敵はそちらを狙う' },
  };
  // 役割（報酬3択の3枚目＝別軸の枠、で使う）
  const ROLE = { c01: 'attack', c02: 'position', c03: 'defense', c06: 'attack', c07: 'combo', c08: 'combo', c09: 'combo', c13: 'attack', c11: 'control' };
  for (const id in ROLE) EG.CARDS[id].role = ROLE[id];
  // 連鎖の相方（報酬3択の2枚目）
  EG.CARD_PARTNER = { c07: ['c06', 'c08', 'c43'], c06: ['c07', 'c43'], c08: ['c07'], c43: ['c07'], c09: ['c13', 'c11'], c13: ['c09'], c11: ['c09', 'c44'], c44: ['c09'], c26: ['c25', 'c07'], c25: ['c26', 'c05'], c05: ['c46', 'c25'], c46: ['c05'], c41: ['c46', 'c06'], c42: [], c47: ['c26'], c48: ['c05'], c49: ['c05'], c50: ['c07'], c51: ['c61'], c52: ['c09', 'c71'], c53: ['c09', 'c71'], c54: ['c07'], c55: ['c56', 'c64'], c56: ['c47', 'c55'], c57: ['c09'], c58: ['c07'], c59: ['c56'], c60: ['c71', 'c62'], c61: ['c51'], c62: ['c52', 'c53'], c63: ['c03'], c64: ['c55'], c65: ['c05'], c66: ['c01'], c67: ['c46'], c68: ['c09'], c69: ['c25'], c70: ['c25', 'c01'], c71: ['c52', 'c53'], c72: ['c49'], c73: ['c05'], c74: ['c55'] };
  // 1章の報酬に出る札（Gemini：全種は出さず12〜14種）
  EG.REWARD_POOL = { 1: ['c01', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09', 'c11', 'c13', 'c25', 'c26', 'c41', 'c42', 'c43', 'c44', 'c45', 'c46', 'c47', 'c48'] };
  // 2章：1章の札＋案100の札（2026-12-19）
  EG.REWARD_POOL[2] = EG.REWARD_POOL[1].concat(['c49', 'c50', 'c51', 'c52', 'c53', 'c54', 'c55', 'c56', 'c57', 'c58', 'c59', 'c60', 'c61', 'c62', 'c63', 'c64', 'c65', 'c66', 'c67', 'c68', 'c69', 'c70', 'c71', 'c72', 'c73', 'c74']);
  // 3章：2章の札＋案100の残り（2026-12-20）
  EG.REWARD_POOL[3] = EG.REWARD_POOL[2].concat(['c75', 'c76', 'c77', 'c78', 'c79', 'c80', 'c81', 'c82', 'c83', 'c84']);
  Object.assign(EG.CARD_PARTNER, { c75: ['c05'], c76: ['c77'], c77: ['c76', 'c59'], c78: ['c13', 'c59'], c79: ['c11', 'c53', 'c57'], c80: ['c09', 'c71'], c81: ['c07'], c82: ['c51', 'c62'], c83: ['c26', 'c25'], c84: ['c47', 'c48'] });
  // 結末の札（設計01の5章「結末を見ると、その結末の札が次の周の報酬に混ざる」。2026-12-21）
  Object.assign(EG.CARDS, {
    c85: { id: 'c85', name: '刻板の王笏', el: 'spirit', rarity: 3, cost: 1, ap: 100, shape: 'line', range: 5, pierce: true, magic: true, power: 140, poise: 20, fx: [{ t: 'drain', pct: 0.3 }], role: 'attack', desc: '直線5マスを貫く霊の光。与えた打撃の3割を回復（侵食の結末の札）' },
    c86: { id: 'c86', name: '重りのない空', el: null, rarity: 3, cost: 1, ap: 100, shape: 'self', power: 0, fx: [{ t: 'status', id: 'mirror', turns: 2 }, { t: 'refresh' }], role: 'defense', desc: '2手番、被ダメージ×0.4。ほかの手札を引き直す（解放の結末の札）' },
    c87: { id: 'c87', name: '静かな測定', el: null, rarity: 3, cost: 0, ap: 100, shape: 'sight', range: 5, maxHit: 1, pickStrong: true, magic: true, power: 70, poise: 40, fx: [{ t: 'status', id: 'slow', turns: 2, onHit: true }], role: 'control', desc: '見えている一番強い敵を量り、遅くする（均衡の結末の札）' },
  });
  EG.ENDING_CARD = { erode: 'c85', free: 'c86', even: 'c87' };
  // 4〜5章の札（Gemini 案896「重り札で天秤の暴走を抑える」。2026-12-21・作成中）
  EG.CARDS.c88 = { id: 'c88', name: '重りの札', el: 'earth', rarity: 2, cost: 0, ap: 50, shape: 'self', power: 0, fx: [{ t: 'steady' }, { t: 'status', id: 'guard', turns: 1 }], role: 'defense', desc: '札を重りにして塔を押さえる。次の塔の軋みを1回止め、次の被ダメージを半分（4章）' };
  EG.REWARD_POOL[4] = EG.REWARD_POOL[3].concat(['c88']);
  EG.REWARD_POOL[5] = EG.REWARD_POOL[3].slice(); /* 5章は軋みが無いので重りの札は出さない */
  // 最初のデッキ（12枚）
  EG.START_DECK = ['c01', 'c01', 'c01', 'c02', 'c03', 'c03', 'c06', 'c06', 'c07', 'c09', 'c13', 'c08'];
})();
