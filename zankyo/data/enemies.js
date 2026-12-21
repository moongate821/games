// 敵（設計\08の1章）。最小版は3体。r=耐性倍率。
(function () {
  const EG = window.EG = window.EG || {};
  EG.ENEMIES = {
    m01: { id: 'm01', name: '苔ネズミ', hp: 14, atk: 4, def: 1, mag: 0, res: 1, spd: 120, poise: 10, ai: 'swarm', tags: ['beast'], r: { fire: 1.5 }, echo: 2, drop: { mat: 'moss', p: 0.3 }, glyph: '鼠', color: '#7d8a4a' },
    m02: { id: 'm02', name: '石くれ虫', hp: 22, atk: 6, def: 6, mag: 0, res: 2, spd: 80, poise: 25, ai: 'chaser', tags: ['beast'], r: { earth: 0.5, thunder: 1.5 }, echo: 3, drop: { mat: 'stone', p: 0.5 }, glyph: '虫', color: '#8a7f72' },
    m08: { id: 'm08', name: '油壺の小人', hp: 20, atk: 5, def: 2, mag: 6, res: 3, spd: 100, poise: 12, ai: 'caster', tags: ['humanoid'], r: { fire: 1.5 }, echo: 4, drop: { mat: 'oil', p: 0.6 }, onDeath: { terrain: 'oil', area: 1 }, glyph: '壺', color: '#a0662e' },
    // ---- 2026-12-19 案100（設計\12 の5章）から。2章に出す ----
    m03: { id: 'm03', name: '腐れ吐き', hp: 18, atk: 4, def: 2, mag: 6, res: 2, spd: 90, poise: 12, ai: 'spitter', tags: ['beast'], r: { fire: 1.3, poison: 0 }, echo: 4, drop: { mat: 'moss', p: 0.4 }, glyph: '吐', color: '#5a7a2a' },
    m04: { id: 'm04', name: '鎖の看守', hp: 26, atk: 5, def: 4, mag: 0, res: 2, spd: 90, poise: 30, ai: 'warden', tags: ['humanoid'], r: { thunder: 1.3 }, echo: 6, drop: { mat: 'stone', p: 0.5 }, glyph: '鎖', color: '#6a6a72' },
    m05: { id: 'm05', name: '吸魂の亡霊', hp: 18, atk: 5, def: 1, mag: 0, res: 3, spd: 100, poise: 15, ai: 'chaser', drainAtk: 0.4, tags: ['spirit', 'flying'], r: { spirit: 0.5, fire: 1.5 }, echo: 5, drop: { mat: 'spirit', p: 0.5 }, glyph: '霊', color: '#6a7aa0' },
    m06: { id: 'm06', name: '灯虫', hp: 10, atk: 3, def: 0, mag: 0, res: 0, spd: 120, poise: 5, ai: 'swarm', tags: ['beast', 'flying'], r: { fire: 0.5 }, echo: 2, drop: { mat: 'oil', p: 0.3 }, onDeath: { explode: 20 }, glyph: '灯', color: '#c08030' },
    m07: { id: 'm07', name: '骨の射手', hp: 16, atk: 7, def: 2, mag: 0, res: 2, spd: 100, poise: 12, ai: 'archer', tags: ['undead'], r: { earth: 1.5 }, echo: 5, drop: { mat: 'stone', p: 0.4 }, glyph: '弓', color: '#c8c0a8' },
    // ---- 2026-12-20 案100の残り（設計\12 の5章）。3章（鏡面回廊）に出す ----
    m09: { id: 'm09', name: '裂き爪の獣', hp: 22, atk: 6, def: 2, mag: 0, res: 1, spd: 110, poise: 15, ai: 'chaser', claw2: true, tags: ['beast'], r: { fire: 1.3 }, echo: 5, drop: { mat: 'moss', p: 0.4 }, glyph: '爪', color: '#8a3a3a' },       // #42 二本爪：出血、弱っているほど痛い
    m10: { id: 'm10', name: 'ランタン持ち', hp: 20, atk: 6, def: 3, mag: 0, res: 2, spd: 100, poise: 18, ai: 'chaser', lantern: true, tags: ['humanoid'], r: { ice: 1.3 }, echo: 5, drop: { mat: 'oil', p: 0.4 }, glyph: '提', color: '#b07a30' }, // #43 霧の中のレンに強い
    m11: { id: 'm11', name: '呪いの目', hp: 14, atk: 3, def: 1, mag: 6, res: 5, spd: 80, poise: 10, ai: 'eye', tags: ['spirit', 'flying'], r: { spirit: 0.5, earth: 1.5 }, echo: 5, drop: { mat: 'spirit', p: 0.5 }, glyph: '目', color: '#7a5a8a' },    // #45 見られている間、回復が半分
    m12: { id: 'm12', name: '泥こね', hp: 20, atk: 5, def: 3, mag: 5, res: 2, spd: 90, poise: 15, ai: 'mudder', tags: ['beast'], r: { water: 1.3, earth: 0.5 }, echo: 5, drop: { mat: 'stone', p: 0.4 }, glyph: '泥', color: '#6a5030' },           // #47 泥の塊：遠くへの札を封じる
    m13: { id: 'm13', name: '石の巨躯', hp: 40, atk: 8, def: 7, mag: 0, res: 2, spd: 70, poise: 45, ai: 'stomper', tags: ['construct'], r: { earth: 0.5, thunder: 1.3 }, echo: 8, drop: { mat: 'stone', p: 0.8 }, glyph: '巨', color: '#7a7268' }, // #49 踏み鳴らし：構えを貫く
    m14: { id: 'm14', name: '裁断の書記', hp: 26, atk: 4, def: 2, mag: 7, res: 4, spd: 100, poise: 15, ai: 'scribe', tags: ['humanoid'], r: { fire: 1.5 }, echo: 7, drop: { mat: 'spirit', p: 0.5 }, glyph: '書', color: '#4a4a6a' },     // #53 記憶の裁断：列ごとに3回斬る
    // ---- 2026-12-21 4章「天秤の軋み」（Gemini 改良案 846〜890 から）。絵は届くまで文字で描く ----
    m15: { id: 'm15', name: '軋む分銅兵', hp: 44, atk: 10, def: 7, mag: 0, res: 2, spd: 75, poise: 45, ai: 'stomper', tags: ['construct'], r: { thunder: 1.4, earth: 0.6 }, echo: 9, drop: { mat: 'stone', p: 0.7 }, glyph: '錘', color: '#8a7a5a' },
    m16: { id: 'm16', name: '鐘楼の亡霊', hp: 24, atk: 4, def: 1, mag: 9, res: 5, spd: 90, poise: 15, ai: 'scribe', tags: ['spirit', 'flying'], r: { spirit: 0.5, fire: 1.4 }, echo: 7, drop: { mat: 'spirit', p: 0.5 }, glyph: '鐘', color: '#8a8aa8' },   // 855 予告を撒く
    m17: { id: 'm17', name: '真鍮の猟犬', hp: 22, atk: 7, def: 3, mag: 0, res: 1, spd: 135, poise: 12, ai: 'swarm', tags: ['construct', 'beast'], r: { thunder: 1.5, water: 1.2 }, echo: 6, drop: { mat: 'stone', p: 0.4 }, glyph: '狗', color: '#b08a40' }, // 851
    m18: { id: 'm18', name: '殻の甲冑', hp: 32, atk: 7, def: 8, mag: 0, res: 3, spd: 70, poise: 35, ai: 'chaser', shell: 2, tags: ['construct'], r: { thunder: 1.3 }, echo: 8, drop: { mat: 'stone', p: 0.6 }, glyph: '殻', color: '#6a6a7a' }, // 852 2回打つと殻が割れて素早くなる
    // ---- 5章「最上天蓋」。光の床で弱る霊、天蓋の監視球 ----
    m19: { id: 'm19', name: '天蓋の監視球', hp: 24, atk: 4, def: 2, mag: 8, res: 6, spd: 90, poise: 12, ai: 'eye', tags: ['spirit', 'flying'], r: { spirit: 0.5, earth: 1.4 }, echo: 8, drop: { mat: 'spirit', p: 0.6 }, glyph: '球', color: '#c8c0e8' }, // 887
    m20: { id: 'm20', name: '光喰いの影', hp: 30, atk: 8, def: 3, mag: 0, res: 3, spd: 110, poise: 20, ai: 'chaser', tags: ['spirit'], r: { spirit: 0.6, fire: 1.3 }, echo: 9, drop: { mat: 'spirit', p: 0.6 }, glyph: '影', color: '#3a3050' }, // 853
    m24: { id: 'm24', name: '前の周のレン', hp: 70, atk: 12, def: 8, mag: 10, res: 8, spd: 110, poise: 40, ai: 'chaser', tags: ['humanoid'], r: {}, echo: 30, drop: { mat: 'spirit', p: 1 }, glyph: 'レ', color: '#c8b0e8' }, // 侵食の結末の後の周だけ（設計08 m24）
    m21: { id: 'm21', name: '刻板の守り手', hp: 40, atk: 8, def: 6, mag: 6, res: 5, spd: 80, poise: 40, ai: 'chaser', shell: 2, tags: ['humanoid'], r: { thunder: 1.2, ice: 1.2 }, echo: 12, drop: { mat: 'spirit', p: 0.8 }, glyph: '守', color: '#a89070' }, // 886
    // 長居の罰（設計04の7章）。出現表には入れない
    m90: { id: 'm90', name: '秤の番犬', hp: 70, atk: 13, def: 6, mag: 0, res: 4, spd: 130, poise: 40, ai: 'hound', tags: ['beast'], r: {}, echo: 10, drop: { mat: 'spirit', p: 1 }, glyph: '犬', color: '#5a2a2a' },
  };
  // 章ごとの出現。1章は自分の札で反応を覚える章なので、反応を使う敵（m08）は2章から（設計どおり）
  // 2026-12-19：1章に m08 を混ぜたら、ボットの1フロア踏破率が49%に落ちた（炎まわりの被害が約19/回）ため外した
  EG.SPAWN = {
    4: [['m08', 1], ['m04', 1], ['m07', 1], ['m09', 1], ['m12', 1], ['m13', 1], ['m14', 1], ['m15', 2], ['m16', 2], ['m17', 2], ['m18', 2]], // 2026-12-21 4章
    5: [['m05', 1], ['m10', 1], ['m11', 1], ['m13', 1], ['m15', 1], ['m16', 1], ['m17', 1], ['m18', 1], ['m19', 2], ['m20', 2], ['m21', 1]], // 2026-12-21 5章（1〜4章の残像も混ざる。案923）
    1: [['m01', 5], ['m02', 3]],
    2: [['m01', 2], ['m02', 2], ['m08', 1], ['m03', 2], ['m04', 2], ['m05', 2], ['m06', 1], ['m07', 2]], // 2026-12-19 案100の敵を足した
    3: [['m01', 1], ['m02', 1], ['m08', 2], ['m03', 1], ['m04', 1], ['m05', 2], ['m06', 1], ['m07', 1], ['m09', 2], ['m10', 2], ['m11', 1], ['m12', 2], ['m13', 1], ['m14', 1]], // 2026-12-20 鏡面回廊（案100の残り）
  };
})();
