/* 案内と図鑑の中身。次の目あて・どこで取れるか・何に使えるか・次に作れる物。画面は使わない */
(function (root) {
'use strict';
const R = () => root.RULES, F = (w, id) => id in w.p.found, S = {};
const ERA = { now: '草原', swamp: '沼', desert: '砂漠', snow: '雪原', coast: '海岸', town: '埋もれた町', mist: '霧の王国', ice: '氷の時代', beast: '巨獣の森', sea: '海だった層', bamboo: '竹の林', sakura: '桜の里', maple: 'もみじの谷', volcano: '火山のふもと', sky: '空の島', moonlake: '月ごけの湖', works: '歯車の工場', fungus: '大きのこの森', crystal: '水晶の洞', bones: '骨の谷', lava: '溶岩の洞', palace: 'しずんだ宮殿', any: 'どの土地でも', deep: '深い地下' };
const BOSS = { greatclock: ['clock_key', 'town'], lampqueen: ['mist_lantern', 'mist'], frosthorn: ['frost_bell', 'ice'], oldjaw: ['beast_drum', 'beast'], deepmother: ['sea_horn', 'sea'], oldwillow: ['dream_seed', 'swamp'], sandserpent: ['sand_flute', 'desert'], stormroc: ['storm_kite', 'coast'], cropking: ['straw_crown', 'now'], snowmother: ['honey_drum', 'snow'], moonmoth: ['moon_lamp', 'any'], clockspider: ['thread_spool', 'deep'] };
const need = id => { const r = R().D.recipes.find(q => q.out === id); return r ? Object.keys(r.need).map(k => R().IT[k].name + r.need[k]).join('・') : ''; };
/* [名前, ひとこと, できたか, 行く碑, 主] */
const STEPS = [
  ['木を切る', '木の幹を長く押すと切れます', w => F(w, 'wood')],
  ['ウッドピッケルを作る', '「作る」を開いて、木材6個で作れます', w => w.made.pick_wood],
  ['ワークベンチを作って置く', '近くにワークベンチがあると、作れる物がふえます', w => w.made.workbench && (!R().count(w, 'workbench') || F(w, 'chest') || w.made.furnace || F(w, 'copper_bar'))]   /* 手もとに無い＝もう置いた。近くにいるかでは見ない（離れると目あてが戻ってしまう） */,
  ['石炭と銅の石を掘る', '草原の下に、黒い粒と、だいだいの粒があります', w => F(w, 'coal') && F(w, 'copper_ore')],
  ['ファーネスを作って、カッパーインゴットを作る', '石15個と石炭3個。ファーネスの近くで銅の石をとかします', w => F(w, 'copper_bar')],
  ['古井戸の底で、町の碑を起こす', '始まりの場所の右にある井戸を下ります。ふれて「起こす」を選ぶと、町の時代が目をさまします', w => w.woke.town, 'town'],
  ['こだまに仕事を見せる', '同じ石を4つ掘る、まっすぐ掘る、穴をふさぐ。見ていて覚えます', w => w.k.cards.length > 0],
  ['覚えた仕事を、こだまにまかせる', '「相棒」の札を押します', w => Object.keys(w.k.done).length > 0],
  ['アンビルで、カッパーピッケルを作る', '町の深くの鉄が掘れるようになります', w => w.made.pick_copper],
  ['ウッドベッドを作って、家に置く', '板8個と草の糸12個。朝になると、旅の商人が来ます', w => w.spawn.bed],
  ['町の層で鉄を掘り、アイアンピッケルを作る', '赤茶と銀の粒が鉄の石です', w => w.made.pick_iron],
  ['町の主を呼ぶ「ストップクロック・キー」を作る', () => need('clock_key') + '。とまったクロックハンドは、ベルリンガーとギアガードが落とします', w => w.made.clock_key || w.beat.greatclock],
  ['グレートクロック・ガーディアンをたおす', '夜の地上で鍵を使います。針が光ったら、しゃがむかわりに遠くへ。転がる歯車は跳びこえる', w => w.beat.greatclock, 0, 'greatclock'],
  ['霧の王国で、霧の碑を起こす', '町のさらに下です。苔むした石と、むらさきの岩が目じるし', w => w.woke.mist, 'mist'],
  ['ミストピッケルを作る', '霧の王国の、白くかがやく鉱石です。アイアンピッケルで掘れます', w => w.made.pick_mist],
  ['ランプクイーンをたおす', () => 'バイオレットランタン（' + need('mist_lantern') + '）を、夜の地上で使います。灯がともった所へ移ります', w => w.beat.lampqueen, 0, 'lampqueen'],
  ['氷の時代で、氷の碑を起こす', '霧の王国のさらに下です。寒い青い石が目じるし', w => w.woke.ice, 'ice'],
  ['フロストピッケルを作る', 'フロストクリスタルは、ミストピッケルで掘れます', w => w.made.pick_frost],
  ['夜だけの材料を集める', '夜、氷へつながる穴の近くに霜花が咲きます。ナイトギアは、町から上がってきた敵が落とします', w => F(w, 'frost_flower') && F(w, 'night_gear')],
  ['フロストホーン・キングをたおす', () => 'フローズンベル（' + need('frost_bell') + '）を、夜の地上で鳴らします。足もとが光ったら横へ。まっすぐ走ってきたら跳ぶ', w => w.beat.frosthorn || w.won, 0, 'frosthorn'],
  ['巨獣の森で、巨獣の碑を起こす', '氷のさらに下。太い根と、大きなしだの森です', w => w.woke.beast, 'beast'],
  ['アンバーピッケルを作る', '琥珀はフロストピッケルで掘れます。つながった鉱石をまとめて掘れます', w => w.made.pick_amber],
  ['オールドジョーをたおす', () => 'ビーストドラム（' + need('beast_drum') + '）を、夜の地上で使います。着地の前に、跳んでゆれをよける', w => w.beat.oldjaw, 0, 'oldjaw'],
  ['海だった層で、海の碑を起こす', '水の中です。ダイビングベル・エラのネックレス・昆布まきで、息をのばせます', w => w.woke.sea, 'sea'],
  ['ディープピッケルを作る', 'ディープアイアンは、アンバーピッケルで掘れます', w => w.made.pick_deep],
  ['ディープマザーをたおす', () => 'シーホーン（' + need('sea_horn') + '）を、夜の地上で使います。地面が光ったら横へ', w => w.beat.deepmother, 0, 'deepmother']];
function goal(w) {
  const i = STEPS.findIndex(s => !s[2](w)); if (i < 0) return { i: STEPS.length, n: STEPS.length, name: '好きに掘って、建てる', hint: '家を大きくする・全部の品を見つける・夜を平和にする' }; const s = STEPS[i]; let hint = typeof s[1] === 'function' ? s[1]() : s[1];
  const e = s[4] ? BOSS[s[4]][1] : i === 18 ? 'ice' : ''; if (e) { const f = R().forecast(w).find(q => q.era === e); if (!f) hint = ERA[e] + 'の碑が眠っています。もう一度ふれて起こすと、夜だけの材料が出るようになります'; else if (f.state !== 'open') hint = 'いま、' + ERA[e] + 'の碑から地上までの穴がふさがっています。空気の道をつなぐと、夜だけの材料が出て、主も呼べます'; }
  return { i, n: STEPS.length, name: s[0], hint };
}
const A = '草原の下', LAYER = { leaf_soil: 'もみじの谷の地面', ash: '火山のふもと', basalt: '火山のふもと・溶岩の洞', obsidian: '火山のふもとの地下・溶岩の洞', ruby_ore: '溶岩の洞（フロストピッケルから）', cloud: '空の島', sky_stone: '空の島', wind_ore: '空の島', glow_rock: '月ごけの湖', works_plate: '歯車の工場', steam_vent: '歯車の工場', fungus_soil: '大きのこの森', amethyst: '水晶の洞', crystal_spike: '水晶の洞', bone_soil: '骨の谷', great_bone: '骨の谷', palace_stone: 'しずんだ宮殿', palace_lamp: 'しずんだ宮殿', bamboo_shoot: '竹の林', sakura_grass: '桜の里', fire_flower: '火山のふもと・溶岩の洞', maple_mushroom: 'もみじの谷', cloud_berry: '空の島', moon_moss: '月ごけの湖', bone_flower: '骨の谷', grass: '草原の地面', dirt: A, stone: A + '・町の層', clay: '草原の浅い土の中・池の底', coal_ore: A + '・町の層', copper_ore: A + '・町の層', iron_ore: '埋もれた町・霧の王国・氷の時代（カッパーピッケルから）', old_brick: '埋もれた町の部屋のかべ', rubble: '埋もれた町', gear_brick: '埋もれた町', snow: '雪原・氷の時代', deep_snow: '雪原', ice: '雪原・氷の時代', frozen_dirt: '氷の時代', frost_ore: '氷の時代（ミストピッケルから）', trunk: '地上の木・巨獣の森', leaves: '地上の木', tall_grass: '草原・沼・海岸', herb: '草原・沼', mushroom: '草原・ほら穴・巨獣の森', berry: '草原', frost_flower: '夜、氷へつながる穴の近くの地上',
  sand: '砂漠・海岸', sandstone: '砂漠・海岸の下', mud: '沼', peat: '沼', moss_stone: ERA.mist, mist_stone: ERA.mist, fossil: ERA.beast + '（ミストピッケルから）', root: ERA.beast, living: ERA.beast, seabed: ERA.sea, coral: ERA.sea, salt: ERA.sea + '・海岸の下', gold_ore: '砂漠の下・埋もれた町', mist_ore: ERA.mist + '（アイアンピッケルから）', amber_ore: ERA.beast + '（フロストピッケルから）', deep_ore: ERA.sea + '（アンバーピッケルから）', crystal_ore: A + '・霧の王国・氷の時代', sulfur_ore: A + '・巨獣の森', star_rock: '流れ星の夜、地上に落ちてくる',
  kelp: '海岸・海だった層の水の中', sea_grass: '海岸・海だった層の水の中', reed: '沼・水べ', lotus: '沼の水の上', cactus: '砂漠', cotton: '砂漠', snow_berry: '雪原', moss: ERA.mist, glowcap: 'ほら穴・霧の王国', fern: ERA.beast, driftwood: '海岸', clam: '海岸・海だった層の水の中', night_lamp: '夜、霧の王国へつながる穴の近くの地上', night_amber: '夜、巨獣の森へつながる穴の近くの地上', moon_pearl: '夜、海だった層へつながる穴の近くの地上' };
const FISH = { river_fish: '草原と沼の水', sand_eel: '砂漠の泉', ice_fish: '雪原と氷の時代の水', mist_fish: '霧の王国の水', stone_fish: '巨獣の森の水', moon_fish: '夜の海岸', abyss_fish: '海だった層（ディープロッド）' };
function where(id) {
  if (id === 'bamboo') return ['竹の林の竹を切る'];
  if (S[id]) return S[id]; const D = R().D, l = [], W = root.WORLD; D.blocks.forEach(b => { if (b.drop === id && LAYER[b.id]) l.push(LAYER[b.id] + '（' + b.name + '）'); }); D.foes.forEach(f => f.drop.forEach(d => { if (d[0] === id) l.push((f.boss ? '主「' + f.name + '」' : f.name) + 'が落とす'); })); (D.critters || []).forEach(c => { if (c.catch === id) l.push('虫とりあみで、' + c.name + 'をつかまえる（' + c.era.map(e => ERA[e]).join('・') + '）'); if (c.gift === id) l.push(c.name + 'にふれる（' + c.era.map(e => ERA[e]).join('・') + '）'); if (c.wool === id) l.push(c.name + 'にふれる（霧の王国）'); });
  if (R().IT[id].fish && R().fishInfo) { const q = R().fishInfo(id); l.push('つり：' + q.where + '。' + q.pull + '。' + q.lo + '〜' + q.hi + 'cm'); } if (id === 'smoked_fish') l.push('スモークハウスに魚を入れて、朝を待つ'); if (id === 'night_gear') l.push('夜、町の穴から上がってきた敵が落とす'); if (id === 'honey') l.push('ビーハイブに、朝ごとにたまる'); if (id === 'fruit_wine') l.push('たるに野いちごを入れて、朝を待つ'); if (id === 'coin_lucky') l.push('古いつぼ・つりで、まれに出る'); if (id === 'shell') l.push('海岸・海だった層の大きな貝'); if (id === 'wood') { l.length = 0; l.push('木を切る', '海岸の流木'); }
  const bx = Object.keys(W.LOOT).filter(k => W.LOOT[k].includes(id)); if (bx.length) l.push('タイムボックス（' + bx.map(k => ERA[k]).join('・') + '）'); D.recipes.forEach(r => { if (r.out === id) l.unshift('作る：' + (r.at ? R().B[R().BI[r.at]].name + 'の近くで ' : '手で ') + Object.keys(r.need).map(k => R().IT[k].name + r.need[k]).join('・')); }); const st = (D.critters || []).filter(c => c.stall && c.stall.some(q => q[0] === id)); if (st.length) l.push(st.map(c => c.name).join('・') + 'の店'); return S[id] = [...new Set(l)];
}
function uses(id) { return R().D.recipes.filter(r => id in r.need).map(r => r.out); }
/* 次にできる事3つ：あと少しで作れて、まだ作っていない物を先に */
function next(w) { const st = R().stations(w), c = {}; return R().D.recipes.map((r, i) => { let nd = 0, have = 0, seen = true; for (const k in r.need) { if (!(k in w.p.found)) { seen = false; break; } nd += r.need[k]; if (!(k in c)) c[k] = R().count(w, k); have += Math.min(r.need[k], c[k]); } return { i, out: r.out, rate: have / (nd || 1), at: r.at && !st[r.at] ? r.at : '', made: !!w.made[r.out], seen }; }).filter(q => q.seen && !q.made).sort((a, b) => b.rate - a.rate || (a.at ? 1 : 0) - (b.at ? 1 : 0)).slice(0, 3); }
/* 目あての材料：次に作る物に、あと何がいるか。台がまだ無ければ台の分も、インゴットと板は元の石や木材までさかのぼって数える（地下にいる間に、足りない数が分かるように） */
const MAKE = { '木を切る': 'pick_wood', 'ウッドピッケルを作る': 'pick_wood', 'ワークベンチを作って置く': 'workbench', '石炭と銅の石を掘る': 'copper_bar', 'ファーネスを作って、カッパーインゴットを作る': 'copper_bar', 'アンビルで、カッパーピッケルを作る': 'pick_copper', 'ウッドベッドを作って、家に置く': 'bed', '町の層で鉄を掘り、アイアンピッケルを作る': 'pick_iron', 'ミストピッケルを作る': 'pick_mist', 'フロストピッケルを作る': 'pick_frost', 'アンバーピッケルを作る': 'pick_amber', 'ディープピッケルを作る': 'pick_deep' };
function mats(w) {
  const q = STEPS[goal(w).i]; if (!q) return null; const out = q[4] && !w.foes.some(f => f.boss) ? BOSS[q[4]][0] : MAKE[q[0]] || (q[0].includes('ストップクロック・キー') ? 'clock_key' : ''); if (!out || R().count(w, out) && out !== 'copper_bar') return null;
  const rec = id => R().D.recipes.find(r => r.out === id), l = [], see = id => { const r = rec(id); if (!r || l.includes(r)) return; if (r.at && !w.made[r.at] && !R().count(w, r.at)) see(r.at); l.push(r); }; see(out); if (!l.length) return null;
  const have = {}, all = {}, got = {}, H = k => k in have ? have[k] : have[k] = R().count(w, k), add = (k, n) => { const r = rec(k); if (r && (r.at === 'furnace' || k === 'plank') && r.out !== 'glass') { const u = Math.min(n, H(k)); have[k] -= u; n -= u; if (n > 0) for (const j in r.need) add(j, r.need[j] * Math.ceil(n / r.n)); return; } const u = Math.min(n, H(k)); have[k] -= u; all[k] = (all[k] || 0) + n; got[k] = (got[k] || 0) + u; };
  for (const r of l) for (const k in r.need) add(k, r.need[k]); const list = Object.keys(all).map(k => ({ id: k, n: got[k], need: all[k] })); return { out: l[0].out, ok: list.every(q => q.n >= q.need), list: list.sort((a, b) => (a.n >= a.need) - (b.n >= b.need)) };
}
/* 次に行く所。画面の矢印に使う */
function target(w) { const g = goal(w).i, q = STEPS[g], s = w.stele, b = w.foes.find(f => f.boss); if (b) return { x: b.x, y: b.y - 2, name: R().FO[b.id].name }; if (w.p.lead && w.p.lead.t > w.t && Math.hypot(w.p.lead.x - w.p.x, w.p.lead.y - w.p.y) > 2) return { x: w.p.lead.x, y: w.p.lead.y, name: 'タイムボックス' }; if (!q) return null; if (q[3] === 'town') return w.p.y < w.top[s.town.x + 5] + 3 && Math.abs(w.p.x - s.town.x - 5.5) > 2 ? { x: s.town.x + 5.5, y: w.top[s.town.x + 5], name: '古井戸' } : { x: s.town.x + .5, y: s.town.y, name: '町の碑' }; if (q[3]) return { x: s[q[3]].x + .5, y: s[q[3]].y, name: ERA[q[3]] + 'の碑' }; if (R().phase(w) === 'night' && w.flowers[0] && (q[4] || g === 18)) { const n = { frosthorn: 'frost_flower', lampqueen: 'night_lamp', oldjaw: 'night_amber', deepmother: 'moon_pearl' }[q[4]] || 'frost_flower', f = w.flowers.find(z => R().B[R().at(w, z[0], z[1])].id === n); if (f) return { x: f[0] + .5, y: f[1], name: R().IT[n].name }; } return null; }
/* 図鑑：名前・種類・説明・手に入れ方 */
root.GUIDE = { target, goal, mats, MAKE, where, uses, next, STEPS, ERA, BOSS, LAYER, FISH };
})(window);
