// 見下ろしの描画。Codex の絵（第1・2便、2026-12-20 納品）を `view\sprites.js` で切り出して描く。画像が無いもの（ボス・未納品）は下の仮の絵で描く。
// 論理解像度 480×270。マップは 30×14 マス（16px）、下の 46px が手札など。
(function () {
  const EG = window.EG = window.EG || {};
  const TS = 16, VW = 30, VH = 14, LW = 480, LH = 270, HUD_Y = 224;
  EG.VIEW = { TS, VW, VH, LW, LH, HUD_Y };
  const FONT = '"Yu Gothic UI","Meiryo","Hiragino Sans",sans-serif';
  EG.FONT = FONT;

  // 札の結果の見積もり（狙いの向きが変わったときだけ、写しの状態で試す）
  let pvKey = null, pvVal = null;
  function aimPreview(S, p, slot, dir, direct) {
    if (!S || !S.floor) return null;
    // 盤面（地形・体の位置と体力・罠）が変わったら作り直す（試遊レビュー第2回：油を足しても前の予想のままだった）
    let sig = 0; const tr = S.floor.terrain; for (let i = 0; i < tr.length; i++) if (tr[i]) sig = (sig * 31 + i * 7 + tr[i].length + tr[i].charCodeAt(0)) | 0;
    for (const u of S.floor.units) sig = (sig * 31 + u.x * 97 + u.y * 13 + u.hp) | 0;
    for (const t of S.floor.traps || []) sig = (sig * 31 + t.x + t.y * 5 + (t.gone ? 1 : 0)) | 0;
    const key = S.turn + ':' + S.floor.w + ':' + slot + ':' + dir + ':' + p.x + ',' + p.y + ':' + (p.hand || []).join(',') + ':' + sig;
    if (key === pvKey) return pvVal;
    pvKey = key; pvVal = null;
    try {
      const C = EG.save.deserialize(EG.save.serialize(S)), fl0 = S.floor, cp = EG.player(C);
      const hp0 = {}; for (const u of C.floor.units) hp0[u.id] = u.hp;
      const ev = EG.resolveAction(C, { actor: 'p', type: 'card', slot, dir });
      if (!ev.some(e => e.t === 'card')) return null;
      const inDirect = (x, y) => direct.some(t => t[0] === x && t[1] === y);
      const tiles = [];
      for (let i = 0; i < fl0.terrain.length; i++) { const x = i % fl0.w, y = (i / fl0.w) | 0; if (C.floor.terrain[i] !== fl0.terrain[i] && !inDirect(x, y)) tiles.push([x, y]); }
      const hurt = [], seen = new Set(); let foes = 0, dmg = 0, self = 0;
      for (const e of ev) if (e.t === 'damage' && e.amount > 0) {
        if (e.id === 'p') { self += e.amount; continue; }
        const u0 = S.floor.units.find(u => u.id === e.id); if (!u0 || u0.side === p.side) continue;
        dmg += e.amount; if (!seen.has(e.id)) { seen.add(e.id); foes++; if (!inDirect(u0.x, u0.y)) hurt.push([u0.x, u0.y, e.id]); }
      }
      const out = { tiles, hurt: hurt.map(h => [h[0], h[1], false]), foes, dmg, self };
      if (self) out.hurt.push([p.x, p.y, true]);
      pvVal = out;
    } catch (e) { pvVal = null; }
    return pvVal;
  }

  function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  // 章の色板（暗い：設計\10の1b）
  const PAL = { wall: '#141218', wallTop: '#3a3340', wallEdge: '#58505e', floor: '#40382f', floor2: '#3a332b', line: '#2a241f', stairs: '#0b0a0c' };

  // 画像（Codex の第1・2便）があれば画像で描く。無ければ下の仮の絵
  const SP = () => EG.SPR;
  const pickCache = {};
  function pick(key, prefix) { // 「壁_面4」→ その章の「壁_面4_燭台」など
    const ck = key + '|' + prefix; if (ck in pickCache) return pickCache[ck];
    const idx = SP() && SP().index[key]; if (!idx) return null;
    const n = Object.keys(idx).find(k => k.startsWith(prefix)) || null;
    if (SP().ready[key]) pickCache[ck] = n;
    return n;
  }
  let tileKey = 'ch1_tiles';
  function drawTileImg(ctx, fl, x, y, sx, sy, t) {
    const T = EG.T, k = tileKey;
    if (!SP() || !SP().ready[k]) return false;
    const h = hash(x, y);
    if (t === T.WALL) {
      const below = EG.F.walkable(fl, x, y + 1), above = EG.F.walkable(fl, x, y - 1);
      let n;
      if (below) {
        if (EG.F.walkable(fl, x - 1, y)) n = '壁_面の左端';
        else if (EG.F.walkable(fl, x + 1, y)) n = '壁_面の右端';
        else n = h < 0.42 ? '壁_面1' : h < 0.84 ? '壁_面2' : pick(k, '壁_面' + (3 + Math.floor((h - 0.84) * 25) % 4));
      } else if (above) n = '壁_上の縁（床が上にある壁）';
      else n = h < 0.5 ? '壁_中（面なし）1' : '壁_中（面なし）2';
      return SP().draw(ctx, k, n || '壁_面1', sx, sy);
    }
    const fn = h < 0.45 ? '床1' : h < 0.86 ? '床2' : pick(k, '床' + (3 + Math.floor((h - 0.86) * 28) % 4));
    SP().draw(ctx, k, fn || '床1', sx, sy);
    if (t === T.STAIRS) SP().draw(ctx, k, '下り階段', sx, sy);
    return true;
  }

  function drawTile(ctx, fl, x, y, sx, sy, t) {
    if (drawTileImg(ctx, fl, x, y, sx, sy, t)) return;
    const T = EG.T;
    if (t === T.WALL) {
      // 床に接する壁だけ、石積みの面を描く
      const below = EG.F.walkable(fl, x, y + 1);
      ctx.fillStyle = PAL.wall; ctx.fillRect(sx, sy, TS, TS);
      if (below) {
        ctx.fillStyle = PAL.wallTop; ctx.fillRect(sx, sy + 6, TS, 10);
        ctx.fillStyle = PAL.wallEdge; ctx.fillRect(sx, sy + 6, TS, 1);
        ctx.fillStyle = '#1d1a22'; ctx.fillRect(sx + ((x % 2) ? 3 : 9), sy + 7, 1, 4); ctx.fillRect(sx + ((x % 2) ? 11 : 5), sy + 11, 1, 5); ctx.fillRect(sx, sy + 11, TS, 1);
      }
      return;
    }
    const h = hash(x, y);
    ctx.fillStyle = h < 0.5 ? PAL.floor : PAL.floor2; ctx.fillRect(sx, sy, TS, TS);
    ctx.fillStyle = PAL.line; ctx.fillRect(sx, sy, TS, 1); ctx.fillRect(sx, sy, 1, TS);
    if (h > 0.86) { ctx.fillStyle = '#3a2020'; ctx.fillRect(sx + 4 + (h * 50 % 6), sy + 6, 3, 2); ctx.fillRect(sx + 6, sy + 8, 2, 2); } // 古い染み
    else if (h > 0.7) { ctx.fillStyle = '#332c27'; ctx.fillRect(sx + (h * 97 % 10) + 2, sy + (h * 53 % 10) + 3, 2, 1); }
    if (t === T.STAIRS) {
      ctx.fillStyle = PAL.stairs; ctx.fillRect(sx + 2, sy + 2, 12, 12);
      ctx.fillStyle = '#4a4038'; for (let i = 0; i < 4; i++) ctx.fillRect(sx + 3 + i, sy + 3 + i * 3, 10 - i * 2, 1);
    }
  }

  const TERR = { water: ['terrain', '水たまり'], oil: ['terrain', '油膜'], ice: ['terrain', '氷床'], fire: ['terrain', '炎上'], poison: ['terrain', '毒沼'], fog: ['terrain', '霧'], ash: ['terrain', '灰'], mud: ['terrain2', '泥濘'], pit: ['terrain2', '穴'], steam: ['terrain2', '蒸気'] };
  function drawTerrain(ctx, kind, sx, sy, time, x, y) {
    const tm = TERR[kind];
    if (tm && SP() && SP().ready[tm[0]]) { const f = 1 + Math.floor(time / (kind === 'fire' ? 110 : 260) + hash(x, y) * 4) % 4; if (SP().draw(ctx, tm[0], tm[1] + f, sx, sy)) return; }
    const ph = (time / 300 + hash(x, y) * 6) % 6.28;
    switch (kind) {
      case 'water': ctx.fillStyle = 'rgba(30,70,140,0.75)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(120,170,230,0.5)'; ctx.fillRect(sx + 2 + Math.sin(ph) * 2, sy + 5, 6, 1); ctx.fillRect(sx + 7 + Math.cos(ph) * 2, sy + 11, 5, 1); break;
      case 'oil': ctx.fillStyle = 'rgba(25,18,10,0.85)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(150,110,170,0.35)'; ctx.fillRect(sx + 3 + Math.sin(ph) * 2, sy + 4, 5, 2); ctx.fillStyle = 'rgba(200,170,60,0.25)'; ctx.fillRect(sx + 9, sy + 10, 4, 1); break;
      case 'ice': ctx.fillStyle = 'rgba(150,210,235,0.6)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(sx + 3, sy + 3, 4, 1); ctx.fillRect(sx + 9, sy + 9, 3, 1); break;
      case 'fire': {
        ctx.fillStyle = 'rgba(120,30,10,0.6)'; ctx.fillRect(sx, sy, TS, TS);
        const f = Math.floor(time / 90 + hash(x, y) * 4) % 4;
        ctx.fillStyle = '#ff6a1a'; ctx.fillRect(sx + 3 + f, sy + 6, 4, 8); ctx.fillRect(sx + 9 - f, sy + 4, 3, 10);
        ctx.fillStyle = '#ffd24a'; ctx.fillRect(sx + 4 + f, sy + 9, 2, 4); ctx.fillRect(sx + 10 - f, sy + 8, 1, 5);
        break;
      }
      case 'poison': ctx.fillStyle = 'rgba(60,110,30,0.7)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(170,230,90,0.5)'; ctx.fillRect(sx + 5, sy + 5 + Math.sin(ph) * 2, 2, 2); break;
      case 'fog': ctx.fillStyle = 'rgba(150,150,160,0.5)'; ctx.fillRect(sx, sy, TS, TS); break;
      case 'mud': ctx.fillStyle = 'rgba(70,50,28,0.8)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(40,28,16,0.9)'; ctx.fillRect(sx + 3, sy + 5, 3, 2); ctx.fillRect(sx + 9, sy + 10, 3, 2); ctx.fillStyle = 'rgba(140,110,70,0.35)'; ctx.fillRect(sx + 6 + Math.sin(ph), sy + 8, 4, 1); break;
      case 'pit': ctx.fillStyle = '#050405'; ctx.fillRect(sx + 1, sy + 1, TS - 2, TS - 2); ctx.fillStyle = '#2a2420'; ctx.fillRect(sx + 1, sy + 1, TS - 2, 1); ctx.fillRect(sx + 3, sy + 3, 2, 1); ctx.fillRect(sx + 11, sy + 12, 2, 1); break; // 陥没の穴
      case 'ash': ctx.fillStyle = 'rgba(80,75,70,0.5)'; ctx.fillRect(sx + 3, sy + 4, 2, 1); ctx.fillRect(sx + 9, sy + 10, 3, 1); ctx.fillRect(sx + 6, sy + 12, 1, 1); break;
    }
  }

  // 体（仮）：暗いシルエット＋光る目。主人公はランタンを持つ
  EG.drawUnit = (ctx, u, sx, sy, time) => drawUnit(ctx, u, sx, sy, time); // 演出（倒れる直前の体）で使う
  const BOSS_ROW = { b1: 'b1_石秤の門衛', b2: 'b2_潮騒の監査官', b3: 'b3_二重像の司書', b3c: 'b3c_写し', b4:'b4_折れた分銅・ガルド', b4s:'b4s_固定の杭', b5:'b5_残響の天秤' };
  const OBST = { pot: '聖油の壺', rock: '岩柱', decoy: '写し身', shade: '依代の影' };
  function drawUnitImg(ctx, u, sx, sy, time, moving) {
    const sp = SP(); if (!sp) return false;
    const seed = (u.id.charCodeAt(1) || 0) * 0.37;
    if (u.kind === 'player') {
      if (!sp.ready.player) return false;
      const d = sp.dir4(u.facing);
      let n;
      if (u.hp <= 0) n = 'レン_倒れ2';
      else if (u.hurtT && time - u.hurtT < 220) n = 'レン_被弾_' + d;
      else if (EG.M1 && EG.M1.ui && EG.M1.ui.mode === 'aim') n = 'レン_札を使う_' + (d === '上' ? '上' : '下');
      else if (moving) n = 'レン_' + d + '_歩き' + (1 + Math.floor(time / 110) % 4);
      else n = 'レン_' + d + '_待機' + (1 + Math.floor(time / 520) % 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(sx + 3, sy + 13, 10, 2);
      return sp.draw(ctx, 'player', n, sx - 4, sy - 8); // 24×24 の下端をマスの下端に
    }
    if (u.kind === 'obstacle') {
      if (!u.sub) return sp.draw(ctx, 'objects', '氷柱', sx, sy);
      let n = OBST[u.sub]; if (!n) return false;
      if (u.sub === 'decoy' && /柱/.test(u.name || '')) n = '写し身の柱';
      const ghost = u.sub === 'decoy' || u.sub === 'shade';
      return sp.draw(ctx, 'objects2', n, sx, sy, ghost ? { alpha: 0.6 + 0.15 * Math.sin(time / 150) } : null);
    }
    if (u.isBoss || u.isCopy) {
      const row = BOSS_ROW[u.data], sheet=/^b[45]/.test(u.data)?'bosses2':'bosses'; if (!row || !sp.ready[sheet]) return false;
      const S = EG.M1 && EG.M1.S, ph = S && S.duel ? S.duel.phase : 0, p = S && EG.player(S);
      let n = row + '_待機' + (1 + Math.floor(time / 600) % 2);
      if (EG.hasStatus(u, 'broken')) n = row + '_崩れ';
      else if (u.hurtT && time - u.hurtT < 220) n = row + '_被弾';
      else if (u.atkT && time >= u.atkT && time - u.atkT < 420) n = row + '_攻撃';
      else if (u.prepT && time - u.prepT < 700) n = row + '_構え';
      else if (ph >= 2 && sp.has(sheet, row + '_段階3')) n = row + '_段階3';
      else if (ph >= 1 && sp.has(sheet, row + '_段階2')) n = row + '_段階2';
      return sp.draw(ctx, sheet, n, sx - 8, sy - 16, { flip: p && p.x > u.x, alpha: u.isCopy && u.data!=='b4s' ? 0.65 + 0.15 * Math.sin(time / 150) : null });
    }
    const d = EG.ENEMIES[u.data]; if (!d) return false;
    const key = sp.has('enemies_ch1', u.data + '_' + d.name + '_下1') ? 'enemies_ch1' : 'enemies_ch2';
    const f = 1 + Math.floor(time / 330 + seed) % 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(sx + 3, sy + 13, 10, 2);
    return sp.draw(ctx, key, u.data + '_' + d.name + '_' + sp.dir4(u.facing) + f, sx, sy, { alert: !!u.alert });
  }
  function drawUnit(ctx, u, sx, sy, time, moving) {
    if (u.job === 'ren' || u.data === 'm24') { // 前の周のレン：レンの絵を半ば透かし、紫の影をまとわせる（2周目）
      const sp2 = SP();
      if (sp2 && sp2.ready.player) { ctx.fillStyle = 'rgba(150,100,220,' + (0.25 + 0.1 * Math.sin(time / 300)) + ')'; ctx.beginPath(); ctx.arc(sx + 8, sy + 6, 9, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.globalAlpha = 0.72; const ok = sp2.draw(ctx, 'player', 'レン_' + sp2.dir4(u.facing) + '_待機' + (1 + Math.floor(time / 520) % 2), sx - 4, sy - 8); ctx.restore(); if (ok) {
        // 前周の灯は逆さまに零れる。暗い床でも本体と取り違えない。
        ctx.fillStyle='#ddc2ff';ctx.fillRect(sx+1,sy+4,3,3);
        ctx.fillStyle='#af76ef';ctx.fillRect(sx+2,sy+7,1,3);
        for(let k=0;k<3;k++)ctx.fillRect(sx+1+k,sy+11+Math.floor((time/130+k*3)%6),1,1);
        if (u.kind === 'adventurer') advMarks(ctx, u, sx, sy, time); return; } }
    }
    if (u.kind === 'adventurer') return drawAdventurer(ctx, u, sx, sy, time);
    if (drawUnitImg(ctx, u, sx, sy, time, moving)) return;
    const bob = Math.sin(time / 260 + (u.id.charCodeAt(1) || 0)) > 0 ? 0 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx + 3, sy + 13, 10, 2);
    if (u.kind === 'player') {
      ctx.fillStyle = '#1a1716'; ctx.fillRect(sx + 4, sy + 3 + bob, 8, 11 - bob);       // 外套
      ctx.fillStyle = '#3a2f28'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 4);              // 頭巾
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 4 + bob, 4, 2);              // 顔の影
      ctx.fillStyle = '#0d0b0b'; ctx.fillRect(sx + 6, sy + 4 + bob, 4, 1);
      ctx.fillStyle = '#6b5a48'; ctx.fillRect(sx + 3, sy + 7 + bob, 1, 6);              // 腕
      // ランタン（向きの側）
      const [dx] = EG.DIRS[u.facing] || [0, 1];
      const lx = dx < 0 ? sx + 1 : sx + 12;
      ctx.fillStyle = '#ffcf6a'; ctx.fillRect(lx, sy + 9 + bob, 3, 3);
      ctx.fillStyle = '#7a5a2a'; ctx.fillRect(lx, sy + 8 + bob, 3, 1);
      return;
    }
    if (u.kind === 'obstacle' && u.sub === 'pot') { // 聖油の壺
      ctx.fillStyle = '#2a1c12'; ctx.fillRect(sx + 4, sy + 6, 8, 8); ctx.fillRect(sx + 5, sy + 5, 6, 10);
      ctx.fillStyle = '#5a3a1c'; ctx.fillRect(sx + 5, sy + 7, 6, 5); ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 6, sy + 3, 4, 2); ctx.fillStyle = '#8a6a30'; ctx.fillRect(sx + 6, sy + 9, 4, 1);
      return;
    }
    if (u.kind === 'obstacle' && u.sub === 'rock') { // 岩柱
      ctx.fillStyle = '#4a4038'; ctx.fillRect(sx + 3, sy + 3, 10, 12); ctx.fillStyle = '#8a7a62'; ctx.fillRect(sx + 4, sy + 2, 7, 9); ctx.fillStyle = '#c8b898'; ctx.fillRect(sx + 5, sy + 3, 2, 5); ctx.fillStyle = '#2a2420'; ctx.fillRect(sx + 9, sy + 6, 1, 6);
      return;
    }
    if (u.kind === 'obstacle' && u.sub === 'decoy') { // 写し身：半透明のレン
      ctx.globalAlpha = 0.45 + 0.15 * Math.sin(time / 160);
      ctx.fillStyle = '#9fb8ff'; ctx.fillRect(sx + 4, sy + 3 + bob, 8, 11 - bob); ctx.fillStyle = '#d8e4ff'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 4);
      ctx.globalAlpha = 1;
      return;
    }
    if (u.kind === 'obstacle' && u.sub === 'shade') { // 依代の影：黒い半透明のレン
      ctx.globalAlpha = 0.55 + 0.1 * Math.sin(time / 140);
      ctx.fillStyle = '#141018'; ctx.fillRect(sx + 4, sy + 3 + bob, 8, 11 - bob); ctx.fillStyle = '#3a2a5a'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 4); ctx.fillStyle = '#b48cff'; ctx.fillRect(sx + 6, sy + 4 + bob, 1, 1); ctx.fillRect(sx + 9, sy + 4 + bob, 1, 1);
      ctx.globalAlpha = 1;
      return;
    }
    if (u.kind === 'obstacle') { // 氷柱
      ctx.fillStyle = '#5a8aa8'; ctx.fillRect(sx + 3, sy + 2, 10, 13);
      ctx.fillStyle = '#9fe6ff'; ctx.fillRect(sx + 4, sy + 3, 3, 10); ctx.fillStyle = '#e8fbff'; ctx.fillRect(sx + 5, sy + 4, 1, 5);
      return;
    }
    const d = EG.ENEMIES[u.data] || {};
    if (u.isBoss || u.isCopy) { // 章の主：マスからはみ出す大きな影（Codex の絵が届くまで）
      const c = d.color || '#888', g = u.isCopy ? 0.5 + 0.15 * Math.sin(time / 150) : 1;
      ctx.globalAlpha = g;
      ctx.fillStyle = shade(c, -0.6); ctx.fillRect(sx - 2, sy - 8 + bob, 20, 22 - bob);
      ctx.fillStyle = shade(c, -0.3); ctx.fillRect(sx, sy - 10 + bob, 16, 6); ctx.fillRect(sx - 4, sy - 2 + bob, 4, 12); ctx.fillRect(sx + 16, sy - 2 + bob, 4, 12);
      ctx.fillStyle = shade(c, 0.1); ctx.fillRect(sx + 1, sy - 10 + bob, 14, 1);
      if (u.data === 'b1') { ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 2, sy - 13 + bob, 12, 1); ctx.fillRect(sx + 7, sy - 15 + bob, 2, 3); } // 天秤の竿
      if (u.data === 'b2') { ctx.fillStyle = '#2a5aa0'; ctx.fillRect(sx - 2, sy + 10, 20, 3); }
      if (u.data === 'b3' || u.data === 'b3c') { ctx.fillStyle = '#c8d4e0'; ctx.fillRect(sx + 3, sy - 6 + bob, 10, 1); }
      ctx.fillStyle = EG.hasStatus(u, 'broken') ? '#9fe6ff' : '#ff3b2a'; ctx.fillRect(sx + 4, sy - 6 + bob, 2, 2); ctx.fillRect(sx + 10, sy - 6 + bob, 2, 2);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = shade(d.color || '#666', -0.55); ctx.fillRect(sx + 2, sy + 5 + bob, 12, 9 - bob);
    ctx.fillStyle = shade(d.color || '#666', -0.25); ctx.fillRect(sx + 3, sy + 4 + bob, 10, 3);
    ctx.fillStyle = shade(d.color || '#666', 0); ctx.fillRect(sx + 4, sy + 4 + bob, 8, 1);
    // 光る目（向きに合わせて）
    const [fx, fy] = EG.DIRS[u.facing] || [0, 1];
    const ex = sx + 5 + fx * 2, ey = sy + 7 + bob + (fy > 0 ? 1 : 0);
    ctx.fillStyle = u.alert ? '#ff3b2a' : '#d9a640';
    ctx.fillRect(ex, ey, 2, 1); ctx.fillRect(ex + 4, ey, 2, 1);
    if (u.ai === 'caster') { ctx.fillStyle = '#8a5a20'; ctx.fillRect(sx + 11, sy + 9 + bob, 4, 4); ctx.fillStyle = '#20140a'; ctx.fillRect(sx + 12, sy + 9 + bob, 2, 1); }
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }

  EG.render2d = function (ctx, V, time) {
    const S = V.S, fl = S && S.floor;
    if(EG.hud && fl) EG.hud.sky(ctx,S);
    else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, LW, LH); }
    if (!fl) return;
    const p = EG.player(S);
    const W = fl.w;
    { let n = Math.max(1, Math.min(5, S.chapter || 1)); while (n > 1 && !(SP() && SP().ready['ch' + n + '_tiles'])) n--; tileKey = 'ch' + n + '_tiles'; } // 4〜5章は第5便が届くまで3章の絵
    // カメラ（なめらかに追う）
    const camX = V.cam.x - VW / 2 + 0.5, camY = V.cam.y - VH / 2 + 0.5;
    const ox = -Math.round((camX - Math.floor(camX)) * TS), oy = -Math.round((camY - Math.floor(camY)) * TS);
    const bx = Math.floor(camX), by = Math.floor(camY);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, LW, HUD_Y); ctx.clip();
    for (let vy = -1; vy <= VH + 1; vy++) for (let vx = -1; vx <= VW + 1; vx++) {
      const x = bx + vx, y = by + vy;
      if (x < 0 || y < 0 || x >= fl.w || y >= fl.h) continue;
      const i = y * W + x;
      if (!fl.seen[i] && !V.reveal) continue;
      const sx = vx * TS + ox, sy = vy * TS + oy;
      drawTile(ctx, fl, x, y, sx, sy, fl.tiles[i]);
      const tk = EG.VFX ? EG.VFX.terrainAt(x, y, fl.terrain[i]) : fl.terrain[i]; // 演出が届くまでは前の地形
      if (tk) drawTerrain(ctx, tk, sx, sy, time, x, y);
    }
    const toS = (x, y) => [(x - bx) * TS + ox, (y - by) * TS + oy];
    const vis = (x, y) => V.reveal || EG.isVisible(S, x, y);
    // 5章：天窓の光の帯（Gemini 案906・907）。光の列は淡い金、影の列は青紫に沈める。帯の始まりの列（境目）は細い線
    if (fl.light) {
      for (let x = 0; x < fl.w; x++) {
        const lit = EG.isLit(fl, x), [sx] = toS(x, 0), edge = lit !== EG.isLit(fl, x - 1);
        for (let y = 0; y < fl.h; y++) { if (!fl.seen[y * W + x] || !EG.F.walkable(fl, x, y)) continue; const [, sy] = toS(x, y);
          ctx.fillStyle = lit ? 'rgba(255,230,160,' + (0.10 + 0.03 * Math.sin(time / 700 + x)).toFixed(3) + ')' : 'rgba(40,30,80,0.22)'; ctx.fillRect(sx, sy, TS, TS);
          if (edge) { ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(sx, sy, 1, TS); } }
      }
    }
    // ③の視察で見つけた罠は、①で赤く脈打たせる（2026-12-21 試遊レビュー・Gemini 案567）
    for (const tr of fl.traps) {
      if (!tr.viaInspect || tr.gone || tr.spent || !fl.seen[tr.y * W + tr.x]) continue;
      const [sx, sy] = toS(tr.x, tr.y), a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(time / 180));
      ctx.fillStyle = 'rgba(255,60,40,' + a.toFixed(2) + ')'; ctx.fillRect(sx, sy, TS, TS);
      ctx.strokeStyle = 'rgba(255,90,60,0.9)'; ctx.strokeRect(sx + 0.5, sy + 0.5, TS - 1, TS - 1);
    }
    // 罠（見つけたものだけ）
    for (const tr of fl.traps) {
      if (!(tr.found || V.reveal) || !fl.seen[tr.y * W + tr.x]) continue;
      const [sx, sy] = toS(tr.x, tr.y);
      if (EG.DTRAPS && EG.DTRAPS[tr.id]) { if (!tr.gone) EG.drawDefTrap(ctx, tr, sx, sy, time); continue; } // ④の罠
      const td = EG.TRAPS[tr.id] || {};
      if (SP() && SP().ready.traps) {
        let k = 'traps', n = null;
        if (tr.id === 't01') { k = 'objects'; n = tr.spent ? '罠_針の床_発動' : '罠_針の床_待機'; }
        else if (td.pendulum) n = 't07_振り子の刃_' + (Math.floor(time / 260 + tr.x) % 2 ? '振れ' : '待機');
        else if (td.spikes) n = 't08_突き出る針_' + (S.turn % td.spikes === 0 ? '突き出る' : '引っこむ');
        else if (td.conduit) n = 't09_溜まる導線_' + (tr.charge >= td.conduit ? '放電' : tr.charge ? '充電' : '待機');
        else if (td.mirror) n = 't10_鏡の枠';
        else { const nm = tr.id + '_' + td.name; n = nm + '_' + (tr.spent ? (tr.id === 't03' ? '崩れた' : '発動') : '待機'); }
        if (n && SP().draw(ctx, k, n, sx, sy)) continue;
      }
      if (td.creak) { const ready = !tr.cdUntil || S.turn >= tr.cdUntil; ctx.fillStyle = ready ? '#8a6a3a' : '#3a3026'; ctx.fillRect(sx + 1, sy + 6, 14, 4); ctx.fillStyle = ready ? '#c8a050' : '#5a4a3a'; ctx.fillRect(sx + 7, sy + 3, 2, 10); ctx.fillRect(sx + 2, sy + 4 + ((tr.x + tr.y) % 2 ? 0 : 6), 4, 2); continue; } // 軋み板：シーソーの板
      if (td.skyshard) { ctx.fillStyle = 'rgba(255,240,200,' + (0.5 + 0.3 * Math.sin(time / 200 + tr.x)).toFixed(2) + ')'; ctx.beginPath(); ctx.moveTo(sx + 8, sy + 2); ctx.lineTo(sx + 13, sy + 8); ctx.lineTo(sx + 8, sy + 14); ctx.lineTo(sx + 3, sy + 8); ctx.closePath(); ctx.fill(); continue; } // 天蓋の鏡片
      if (td.pendulum) { const sw = Math.round(Math.sin(time / 260 + tr.x) * 4); ctx.fillStyle = '#4a4a52'; ctx.fillRect(sx + 7, sy, 2, 6); ctx.fillStyle = '#c0c8d0'; ctx.fillRect(sx + 4 + sw, sy + 6, 8, 2); ctx.fillRect(sx + 6 + sw, sy + 8, 4, 1); continue; } // 振り子の刃
      if (td.spikes) { const up = S.turn % td.spikes === 0; ctx.fillStyle = up ? '#e8e8f0' : '#2a2628'; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) ctx.fillRect(sx + 3 + k * 4, sy + 3 + j * 4 - (up ? 1 : 0), 2, up ? 3 : 1); continue; } // 突き出る針（白い時に踏むと痛い）
      if (td.conduit) { ctx.fillStyle = tr.charge ? '#4ac8ff' : '#8a5a2a'; ctx.fillRect(sx + 1, sy + 7, 14, 2); ctx.fillRect(sx + 7, sy + 1, 2, 14); if (tr.charge) { ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 7, sy + 7, 2, 2); } continue; } // 溜まる導線
      if (td.mirror) { ctx.fillStyle = '#9aa0b0'; ctx.fillRect(sx + 3, sy + 2, 10, 1); ctx.fillRect(sx + 3, sy + 13, 10, 1); ctx.fillRect(sx + 3, sy + 2, 1, 12); ctx.fillRect(sx + 12, sy + 2, 1, 12); ctx.fillStyle = 'rgba(200,230,255,' + (0.3 + 0.2 * Math.sin(time / 300)).toFixed(2) + ')'; ctx.fillRect(sx + 4, sy + 3, 8, 10); continue; } // 鏡の枠
      ctx.fillStyle = tr.spent ? '#3a3330' : '#6a5a50';
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) ctx.fillRect(sx + 3 + k * 4, sy + 3 + j * 4, 2, 2);
    }
    // 拾い物・宝箱・灯火台
    for (const it of fl.items) {
      if (!vis(it.x, it.y)) continue;
      const [sx, sy] = toS(it.x, it.y);
      if (SP() && SP().ready.objects) { const MAT = { stone: '素材_石片', moss: '素材_湿り苔', oil: '素材_油の滴', ice: '素材_氷晶', thunder: '素材_雷の羽', spirit: '素材_霊の砂' }; if (SP().draw(ctx, 'objects', it.kind === 'item' ? '道具_苔の薬' : (MAT[it.id] || '落とし物の袋'), sx, sy)) continue; }
      if (it.kind === 'item') { ctx.fillStyle = '#3d6a3a'; ctx.fillRect(sx + 6, sy + 6, 4, 6); ctx.fillStyle = '#9fd08a'; ctx.fillRect(sx + 7, sy + 7, 2, 2); ctx.fillStyle = '#5a4a3a'; ctx.fillRect(sx + 6, sy + 5, 4, 1); }
      else { ctx.fillStyle = '#8a7a60'; ctx.fillRect(sx + 6, sy + 8, 4, 4); ctx.fillStyle = '#c8b890'; ctx.fillRect(sx + 7, sy + 8, 1, 1); }
    }
    for (const ch of fl.chests) {
      if (!fl.seen[ch.y * W + ch.x]) continue;
      const [sx, sy] = toS(ch.x, ch.y);
      if (SP() && SP().ready.objects) {
        let ok;
        if (ch.sealed && !ch.opened) ok = SP().draw(ctx, 'objects2', '封じた宝箱', sx, sy);
        else if (ch.trap && !ch.opened && vis(ch.x, ch.y)) ok = SP().draw(ctx, 'objects2', '罠つきの宝箱', sx, sy);
        else ok = SP().draw(ctx, 'objects', ch.opened ? '宝箱_開' : '宝箱_閉', sx, sy);
        if (ok) continue;
      }
      ctx.fillStyle = '#3a2614'; ctx.fillRect(sx + 2, sy + 5, 12, 9);
      ctx.fillStyle = ch.opened ? '#1a120a' : '#5a3a1c'; ctx.fillRect(sx + 2, sy + 5, 12, 3);
      ctx.fillStyle = '#8a7030'; ctx.fillRect(sx + 7, sy + 8, 2, 2); ctx.fillRect(sx + 2, sy + 8, 12, 1);
      if (ch.sealed && !ch.opened) { ctx.fillStyle = '#141018'; ctx.fillRect(sx + 4, sy + 5, 1, 9); ctx.fillRect(sx + 8, sy + 5, 1, 9); ctx.fillRect(sx + 11, sy + 5, 1, 9); ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 4, sy + 9, 1, 1); ctx.fillRect(sx + 11, sy + 9, 1, 1); } // 封印の黒い帯
      if (ch.trap && !ch.opened && vis(ch.x, ch.y)) { const f = Math.floor(time / 110 + ch.x) % 3; ctx.fillStyle = '#4aa3ff'; ctx.fillRect(sx + 7, sy + 6 - f, 2, 2 + f); ctx.fillStyle = '#cfefff'; ctx.fillRect(sx + 7, sy + 7, 1, 1); } // 鍵穴の青火：罠つきの予兆
    }
    for (const cu of (fl.curios || [])) { // 迷宮の置き物（案100 #83〜90）
      if (!fl.seen[cu.y * W + cu.x]) continue;
      const [sx, sy] = toS(cu.x, cu.y), on = !cu.used, f = Math.floor(time / 160 + cu.x) % 4;
      const CUN = { altar: '祭壇', pool: '鏡像の泉', gear: '朽ちた観測機', portrait: '囁く肖像画', kaleido: '古い万華鏡', steps: '残った足跡', rune: '血文字の碑', statue: '番人の石像' };
      if (SP() && SP().ready.curios && CUN[cu.id] && SP().draw(ctx, 'curios', CUN[cu.id] + (on ? '' : '_使用後'), sx, sy)) continue;
      ctx.globalAlpha = on ? 1 : 0.45;
      switch (cu.id) {
        case 'altar': ctx.fillStyle = '#4a4640'; ctx.fillRect(sx + 2, sy + 8, 12, 6); ctx.fillStyle = '#6a6458'; ctx.fillRect(sx + 1, sy + 7, 14, 2); if (on) { ctx.fillStyle = 'rgba(255,255,240,0.7)'; ctx.fillRect(sx + 7, sy + 1, 2, 6); } break;
        case 'pool': ctx.fillStyle = '#3a3634'; ctx.fillRect(sx + 1, sy + 6, 14, 8); ctx.fillStyle = on ? '#2a5aa0' : '#1a2a40'; ctx.fillRect(sx + 3, sy + 7, 10, 5); if (on) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(sx + 4 + f, sy + 9, 3, 1); } break;
        case 'gear': ctx.fillStyle = '#5a4a2a'; ctx.fillRect(sx + 5, sy + 9, 6, 6); ctx.fillStyle = '#a08040'; ctx.fillRect(sx + 4, sy + 3, 8, 7); ctx.fillStyle = '#2a2014'; ctx.fillRect(sx + 7, sy + 5, 2, 3); if (on) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(sx + 4 + (f % 2) * 6, sy + 3 + (f >> 1) * 5, 2, 2); } break;
        case 'portrait': ctx.fillStyle = '#5a3a1c'; ctx.fillRect(sx + 3, sy + 1, 10, 13); ctx.fillStyle = '#1a1210'; ctx.fillRect(sx + 4, sy + 2, 8, 11); ctx.fillStyle = on ? '#e8e0c8' : '#5a5040'; ctx.fillRect(sx + 5 + (f % 2), sy + 6, 1, 1); ctx.fillRect(sx + 9 + (f % 2), sy + 6, 1, 1); break;
        case 'kaleido': ctx.fillStyle = '#6a5a3a'; ctx.fillRect(sx + 3, sy + 8, 10, 4); ctx.fillStyle = ['#ff6a1a', '#9fe6ff', '#b48cff', '#ffe14a'][f]; ctx.fillRect(sx + 11, sy + 8, 3, 4); break;
        case 'steps': ctx.fillStyle = on ? 'rgba(159,214,255,0.6)' : 'rgba(80,90,110,0.4)'; ctx.fillRect(sx + 3, sy + 10, 3, 4); ctx.fillRect(sx + 9, sy + 4, 3, 4); ctx.fillRect(sx + 4, sy + 2, 2, 2); break;
        case 'rune': ctx.fillStyle = '#4a4440'; ctx.fillRect(sx + 4, sy + 2, 8, 12); ctx.fillStyle = on ? '#c02a20' : '#4a2020'; ctx.fillRect(sx + 6, sy + 4, 4, 1); ctx.fillRect(sx + 7, sy + 6, 1, 4); ctx.fillRect(sx + 5, sy + 9, 5, 1); break;
        case 'statue': ctx.fillStyle = '#6a6660'; ctx.fillRect(sx + 4, sy + 4, 8, 10); ctx.fillRect(sx + 5, sy + 1, 6, 4); ctx.fillStyle = '#3a3836'; ctx.fillRect(sx + 6, sy + 8, 1, 5); if (on) { ctx.fillStyle = '#ff3b2a'; ctx.fillRect(sx + 6, sy + 2, 1, 1); ctx.fillRect(sx + 9, sy + 2, 1, 1); } break;
      }
      ctx.globalAlpha = 1;
    }
    for (const li of fl.lights) {
      if (!fl.seen[li.y * W + li.x]) continue;
      const [sx, sy] = toS(li.x, li.y);
      if(!li.lit){
        ctx.save();ctx.fillStyle='#0d2525';ctx.fillRect(sx+4,sy-8,9,9);
        ctx.fillStyle='#8bffc2';ctx.fillRect(sx+5,sy-5,7,2);ctx.fillRect(sx+8,sy-7,2,7);ctx.restore();
      }
      if (SP() && SP().ready.objects && SP().draw(ctx, 'objects', li.lit ? '灯火台_灯' + (1 + Math.floor(time / 140 + li.x) % 4) : '灯火台_消', sx, sy)) continue;
      ctx.fillStyle = '#2a2420'; ctx.fillRect(sx + 6, sy + 6, 4, 9); ctx.fillStyle = '#4a4038'; ctx.fillRect(sx + 4, sy + 4, 8, 3);
      if (li.lit) { const f = Math.floor(time / 120) % 2; ctx.fillStyle = '#ff9a2a'; ctx.fillRect(sx + 6, sy + 1 + f, 4, 3); ctx.fillStyle = '#ffe08a'; ctx.fillRect(sx + 7, sy + 2 + f, 2, 2); }
    }
    for (const s of (S.seekers || [])) { if (s.layer !== S.layer || !vis(s.x, s.y)) continue; const [sx, sy] = toS(s.x, s.y); if (SP() && SP().draw(ctx, 'objects2', '球電', sx, sy)) continue; const f = Math.floor(time / 80) % 2; ctx.fillStyle = '#b48cff'; ctx.fillRect(sx + 6, sy + 6, 4, 4); ctx.fillStyle = f ? '#ffffff' : '#ffe14a'; ctx.fillRect(sx + 7, sy + 7, 2, 2); } // 球電
    if (p && EG.hasStatus(p, 'hoard') && p.stock) { const [sx, sy] = toS(p.x, p.y); for (let i = 0; i < p.stock; i++) { ctx.fillStyle = p.stock >= 5 ? '#ffd24a' : '#b48cff'; ctx.fillRect(sx - 2 + i * 4, sy - 7, 3, 4); } } // 残響の蓄え：頭上の札
    // 予告（赤い点滅）
    const blink = Math.floor(time / 220) % 2 === 0;
    for (const tg of S.telegraphs) for (const [x, y] of tg.tiles) {
      if (!fl.seen[y * W + x]) continue;
      const [sx, sy] = toS(x, y);
      const TGC = { spark: '#ff5a1a', brand: '#ffb04a', spit: '#8ac83a', rite: '#ff3a2a', volley: '#e8e0c8', chain: '#b48cff', mud: '#a07040', stomp: '#e0c090', shred: '#9fb8ff', pendulum: '#c0c8d0', boss: '#ff3a2a', bossAll: '#c878ff' };
      ctx.strokeStyle = blink ? (TGC[tg.kind] || '#c03020') : (tg.kind === 'brand' ? 'rgba(255,170,60,0.35)' : 'rgba(160,40,30,0.4)');
      ctx.lineWidth = 1; ctx.strokeRect(sx + 1.5, sy + 1.5, TS - 3, TS - 3);
      // 斜線（点滅しない）：止まった画面でも危ないマスが分かる（2026-12-21 試遊レビュー）
      ctx.save(); ctx.beginPath(); ctx.rect(sx + 1, sy + 1, TS - 2, TS - 2); ctx.clip();
      ctx.strokeStyle = tg.kind === 'bossAll' ? 'rgba(200,120,255,0.45)' : 'rgba(255,70,40,0.35)';
      const off = Math.floor(time / 90) % 6;
      ctx.beginPath(); for (let k = -TS; k < TS * 2; k += 6) { ctx.moveTo(sx + k + off, sy + TS); ctx.lineTo(sx + k + off + TS, sy); } ctx.stroke(); ctx.restore();
    }
    // 体（なめらかな位置 V.anim）
    const units = fl.units.slice().sort((a, b) => (V.anim[a.id] ? V.anim[a.id].y : a.y) - (V.anim[b.id] ? V.anim[b.id].y : b.y));
    for (const u of units) {
      if (u.kind !== 'player' && !vis(u.x, u.y)) continue;
      const a = V.anim[u.id] || { x: u.x, y: u.y };
      const sx = (a.x - bx) * TS + ox, sy = (a.y - by) * TS + oy;
      if(!fl.duel&&u.kind==='monster'){
        ctx.fillStyle='#28090789';ctx.fillRect(Math.round(sx)+1,Math.round(sy)+1,14,14);
        ctx.strokeStyle='#fc8964';ctx.strokeRect(Math.round(sx)+.5,Math.round(sy)+.5,15,15);
      }
      drawUnit(ctx, u, Math.round(sx), Math.round(sy), time, Math.abs(a.x - u.x) + Math.abs(a.y - u.y) > 0.05);
      if ((u.hp < u.hpMax || (!fl.duel&&u.kind==='monster')) && u.kind !== 'player' && u.kind !== 'adventurer') { // 冒険者は④が足元に帯を出す（24×24の絵で顔にかかるため）
        ctx.fillStyle = '#000'; ctx.fillRect(Math.round(sx) + 2, Math.round(sy) - 1, 12, 2);
        ctx.fillStyle = '#c0302a'; ctx.fillRect(Math.round(sx) + 2, Math.round(sy) - 1, Math.max(1, Math.round(12 * u.hp / u.hpMax)), 2);
      }
      if (u.status.length && u.kind !== 'player') {
        let k = 0; for (const s of u.status) { ctx.fillStyle = statusColor(s.id); ctx.fillRect(Math.round(sx) + 2 + k * 3, Math.round(sy) + 15, 2, 1); k++; }
      }
    }
    /* 改善提案8（2026-12-21）：4章の主の杭がある間、杭を点滅させ、主へ点線を引く（杭を壊せば守りが解ける、を見せる） */
    if (S.duel && !S.duel.done && S.duel.bossData === 'b4' && S.duel.copy) {
      const st = EG.getUnit(S, S.duel.copy), bo = S.duel.boss && EG.getUnit(S, S.duel.boss);
      if (st && st.hp > 0) {
        const [kx, ky] = toS(st.x, st.y);
        ctx.save(); ctx.lineWidth = 1;
        if (bo && bo.hp > 0) { const [qx, qy] = toS(bo.x, bo.y); ctx.setLineDash([2, 3]); ctx.strokeStyle = 'rgba(220,190,120,' + (blink ? 0.7 : 0.35) + ')'; ctx.beginPath(); ctx.moveTo(kx + TS / 2, ky + TS / 2); ctx.lineTo(qx + TS / 2, qy + TS / 2); ctx.stroke(); ctx.setLineDash([]); }
        ctx.strokeStyle = blink ? '#ffd24a' : '#a07830'; ctx.strokeRect(kx - 0.5, ky - 0.5, TS + 1, TS + 1);
        ctx.font = '7px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(kx - 6, ky + TS + 1, TS + 12, 9); ctx.fillStyle = '#ffd88a'; ctx.fillText('壊すと隙', kx + TS / 2, ky + TS + 8); ctx.textAlign = 'left';
        ctx.restore();
      }
    }
    // 札の狙い（予告の黄色い枠）
    if (V.ui.mode === 'aim') {
      const card = EG.CARDS[p.hand[V.ui.slot]];
      if (card) {
        const tg = EG.cardTiles(S, p, card, V.ui.dir);
        for (const [x, y] of tg.tiles) {
          const [sx, sy] = toS(x, y);
          ctx.fillStyle = 'rgba(255,220,90,' + (blink ? 0.28 : 0.16) + ')'; ctx.fillRect(sx, sy, TS, TS);
          ctx.strokeStyle = '#ffd24a'; ctx.strokeRect(sx + 0.5, sy + 0.5, TS - 1, TS - 1);
        }
        // 連鎖の予告：写しの状態で札を試し、直撃の外で地形が変わるマス・傷つく体を点線で出す（2026-12-21 試遊レビュー・Gemini 案044）
        const pv = aimPreview(S, p, V.ui.slot, V.ui.dir, tg.tiles);
        if (pv) {
          ctx.save(); ctx.setLineDash([2, 2]);
          for (const [x, y] of pv.tiles) { if (!fl.seen[y * W + x]) continue; const [sx, sy] = toS(x, y); ctx.strokeStyle = blink ? '#ff8a3d' : '#c05a20'; ctx.strokeRect(sx + 1.5, sy + 1.5, TS - 3, TS - 3); }
          for (const [x, y, self] of pv.hurt) { if (!fl.seen[y * W + x]) continue; const [sx, sy] = toS(x, y); ctx.strokeStyle = self ? '#ff3030' : '#ffe0a0'; ctx.strokeRect(sx + 0.5, sy + 0.5, TS - 1, TS - 1); }
          ctx.restore();
          if (pv.self || pv.foes) { ctx.font = '8px ' + FONT; let yy = HUD_Y - 15; // 自分にも当たる時は、明るい赤の別の行にする（試遊レビュー第2回）
            if (pv.self) { const t2 = '自分にも ' + pv.self + '！'; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(4, yy - 8, ctx.measureText(t2).width + 6, 11); ctx.fillStyle = '#ff5a4a'; ctx.fillText(t2, 7, yy); yy -= 12; }
            if (pv.foes) { const t = '予想ダメージ：敵' + pv.foes + '体に計' + pv.dmg; ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(4, yy - 8, ctx.measureText(t).width + 6, 11); ctx.fillStyle = '#ffe0a0'; ctx.fillText(t, 7, yy); } }
        }
      }
    }
    // 光と闇：ランタンの周りだけ明るい（暗い雰囲気）
    if (p) {
      const a = V.anim.p || p;
      const cx = (a.x - bx) * TS + ox + 8, cy = (a.y - by) * TS + oy + 8;
      const g = ctx.createRadialGradient(cx, cy, 48, cx, cy, 260);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, LW, HUD_Y);
      const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
      g2.addColorStop(0, 'rgba(255,190,90,0.16)'); g2.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g2; ctx.fillRect(cx - 40, cy - 40, 80, 80);
    }
    // 見えていない記憶のマスを暗く
    for (let vy = -1; vy <= VH + 1; vy++) for (let vx = -1; vx <= VW + 1; vx++) {
      const x = bx + vx, y = by + vy;
      if (x < 0 || y < 0 || x >= fl.w || y >= fl.h) continue;
      const i = y * W + x;
      if (fl.seen[i] && !fl.vis[i] && !V.reveal) { ctx.fillStyle = 'rgba(5,4,10,0.5)'; ctx.fillRect(vx * TS + ox, vy * TS + oy, TS, TS); }
    }
    // 攻撃と魔法の演出（闇の上に光として重ねる）
    if (EG.VFX) EG.VFX.draw(ctx, toS, V, time);
    // 効果（数字・光）
    for (const f of V.fx) {
      if (f.t < 0) continue; // 演出が当たるまで待つ
      const k = f.t / f.life;
      if (f.kind === 'text') {
        const [sx, sy] = toS(f.x, f.y);
        const fs = f.size || 9, pop = fs > 9 && k < 0.15 ? 1 + (0.15 - k) * 2 : 1; /* 大きな数字は出だしに少し膨らむ */
        ctx.font = 'bold ' + Math.round(fs * pop) + 'px ' + FONT; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText(f.text, sx + 8 + 1, sy - 2 - k * 10 + 1);
        ctx.fillStyle = f.color; ctx.fillText(f.text, sx + 8, sy - 2 - k * 10);
      } else if (f.kind === 'flash') {
        ctx.fillStyle = f.color.replace('A', String(0.6 * (1 - k)));
        for (const [x, y] of f.tiles) { const [sx, sy] = toS(x, y); ctx.fillRect(sx, sy, TS, TS); }
      }
    }
    ctx.restore();
  };

  // 札の範囲の小さな図（Gemini 改良案 183・198）。5×5 のマス。向きのある札は下の真ん中が自分（上が向いている方）、
  // まわり・見える敵・自分の札は真ん中が自分。Codex の第6便（ui/marks2.png の「範囲_…」）が届けばそれを使う
  const SHAPE_MARK = { adj: '隣', line: '一直線', cross: '十字', arc: '弧', fan: '扇', around: 'まわり', sight: '見える敵', self: '自分', bounce: '一直線', area3: 'まわり' };
  EG.shapeCells = function (card) {
    const on = [], put = (dx, dy) => on.push([dx, dy]), d = card.dist || 2;
    switch (card.shape) {
      case 'adj': put(0, -1); break;
      case 'line': case 'bounce': for (let i = 1; i <= Math.min(4, card.range || 3); i++) put(0, -i); break;
      case 'cross': for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x, y - d); break;
      case 'area3': for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) put(x, y - d); break;
      case 'arc': put(-1, -1); put(0, -1); put(1, -1); break;
      case 'fan': put(-1, -1); put(0, -1); put(1, -1); put(-2, -2); put(0, -2); put(2, -2); break;
      case 'around': { const rr = Math.min(2, card.radius || 1); for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x || y) put(x, y); break; }
      case 'sight': put(-2, -2); put(1, -2); put(2, 0); put(-1, 1); break;
    }
    return on;
  };
  EG.drawShapeIcon = function (ctx, card, cx, cy, s) {
    const sz = 5 * s + 1, x0 = Math.round(cx - sz / 2), y0 = Math.round(cy - sz / 2);
    if (EG.SPR && SHAPE_MARK[card.shape] && card.shape !== 'area3' && EG.SPR.drawPart(ctx, 'marks2', '範囲_' + SHAPE_MARK[card.shape], 0, 0, 12, 12, x0, y0, sz, sz)) return;
    const centered = card.shape === 'around' || card.shape === 'sight' || card.shape === 'self', oy = centered ? 2 : 4;
    const on = {}; for (const [dx, dy] of EG.shapeCells(card)) on[dx + ',' + dy] = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(x0, y0, sz, sz);
    for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 5; gx++) {
      const dx = gx - 2, dy = gy - oy, self = !dx && !dy, hit = on[dx + ',' + dy];
      ctx.fillStyle = hit ? (card.el ? EG.ELEM[card.el].color : '#f0e0c0') : self ? '#6ab0ff' : 'rgba(150,140,125,0.45)';
      ctx.fillRect(x0 + 1 + gx * s, y0 + 1 + gy * s, s - 1, s - 1);
      if (hit && self) { ctx.fillStyle = '#6ab0ff'; ctx.fillRect(x0 + 1 + gx * s + 1, y0 + 1 + gy * s + 1, Math.max(1, s - 3), Math.max(1, s - 3)); }
    }
  };

  // ④の罠（針の床・油の床・火口の罠）
  EG.drawDefTrap = function (ctx, tr, sx, sy, time) {
    const sp = SP(), off = tr.cd > 0 || tr.spent;
    if (tr.id === 'd01') { if (sp && sp.draw(ctx, 'objects', off ? '罠_針の床_発動' : '罠_針の床_待機', sx, sy)) return; ctx.fillStyle = off ? '#e8e8f0' : '#6a5a50'; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) ctx.fillRect(sx + 3 + k * 4, sy + 3 + j * 4, 2, 2); return; }
    if (tr.id === 'd02') { if (sp && sp.draw(ctx, 'objects2', '聖油の壺', sx, sy, off ? { alpha: 0.3 } : null)) return; ctx.fillStyle = off ? '#2a1c12' : '#5a3a1c'; ctx.fillRect(sx + 4, sy + 5, 8, 9); ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 6, sy + 3, 4, 2); return; }
    if (tr.id === 'd03') { // 火口：黒い鉄格子と、中の残り火
      ctx.fillStyle = '#141014'; ctx.fillRect(sx + 2, sy + 4, 12, 10); ctx.fillStyle = '#3a3036'; ctx.fillRect(sx + 2, sy + 4, 12, 1);
      const f = 0.5 + 0.5 * Math.sin(time / 180 + sx);
      ctx.fillStyle = off ? '#3a1a10' : 'rgba(255,' + Math.round(90 + 80 * f) + ',30,1)'; ctx.fillRect(sx + 4, sy + 7, 8, 5);
      ctx.fillStyle = '#2a2428'; for (let k = 0; k < 4; k++) ctx.fillRect(sx + 3 + k * 3, sy + 5, 1, 9);
    }
  };
  // 冒険者（④）：Codex の絵が届くまでの仮の姿
  const ADV_NAME = { sword: '剣士', scout: '斥候', mage: '魔導師', priest: '僧侶', engineer: '工兵', bounty: '賞金稼ぎ', celia: 'セリア' };
  function drawAdventurer(ctx, u, sx, sy, time) {
    const bob = Math.sin(time / 240 + (u.id.charCodeAt(1) || 0)) > 0 ? 0 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(sx + 3, sy + 13, 10, 2);
    // Codex の第4便（chara/adventurers.png、24×24）が届いていれば、それを使う
    const sp = SP(), base = ADV_NAME[u.job];
    if (sp && sp.ready.adventurers && base) {
      const n = u.surrender ? base + '_降参' : (u.hurtT && time - u.hurtT < 220) ? base + '_被弾' : base + '_' + sp.dir4(u.facing) + (1 + Math.floor(time / 300 + (u.id.charCodeAt(1) || 0)) % 2);
      if (sp.draw(ctx, 'adventurers', n, sx - 4, sy - 8)) { advMarks(ctx, u, sx, sy, time); return; }
    }
    if (u.job === 'sword') {
      ctx.fillStyle = '#3a4048'; ctx.fillRect(sx + 4, sy + 4 + bob, 8, 10 - bob);   // 鎧
      ctx.fillStyle = '#8a9aaa'; ctx.fillRect(sx + 5, sy + 1 + bob, 6, 5);          // 兜
      ctx.fillStyle = '#141018'; ctx.fillRect(sx + 6, sy + 3 + bob, 4, 1);          // 面の隙間
      ctx.fillStyle = '#a0302a'; ctx.fillRect(sx + 7, sy + bob, 2, 2);              // 房
      ctx.fillStyle = '#6a5030'; ctx.fillRect(sx + 1, sy + 6 + bob, 4, 7); ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 2, sy + 8 + bob, 2, 2); // 盾
      ctx.fillStyle = '#d8dce0'; ctx.fillRect(sx + 12, sy + 4 + bob, 1, 8);         // 剣
    } else if (u.job === 'mage') {
      ctx.fillStyle = '#2a1a34'; ctx.fillRect(sx + 4, sy + 4 + bob, 8, 10 - bob);   // 長衣
      ctx.fillStyle = '#4a2a5a'; ctx.fillRect(sx + 5, sy + 1 + bob, 6, 5); ctx.fillRect(sx + 7, sy - 1 + bob, 2, 2); // 尖り帽
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 4 + bob, 4, 2);
      ctx.fillStyle = '#6a5030'; ctx.fillRect(sx + 12, sy + 1 + bob, 1, 12);        // 杖
      ctx.fillStyle = (u.task && u.task.kind === 'blast') ? '#ffd24a' : '#b48cff'; ctx.fillRect(sx + 11, sy + bob, 3, 2); // 杖の玉（詠唱で光る）
    } else if (u.job === 'priest') {
      ctx.fillStyle = '#a89c80'; ctx.fillRect(sx + 4, sy + 4 + bob, 8, 10 - bob);   // 白い法衣
      ctx.fillStyle = '#d8ccb0'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 5);          // 頭巾
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 4 + bob, 4, 2);
      ctx.fillStyle = '#c8a040'; ctx.fillRect(sx + 7, sy + 8 + bob, 2, 4); ctx.fillRect(sx + 6, sy + 9 + bob, 4, 1); // 胸の聖印
    } else if (u.job === 'engineer') {
      ctx.fillStyle = '#4a3a22'; ctx.fillRect(sx + 3, sy + 5 + bob, 10, 9 - bob);   // 革の前掛け（がっしり）
      ctx.fillStyle = '#6a5a48'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 4);          // 鉄の帽子
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 5 + bob, 4, 1);
      ctx.fillStyle = '#8a9aaa'; ctx.fillRect(sx + 12, sy + 3 + bob, 3, 2); ctx.fillStyle = '#6a5030'; ctx.fillRect(sx + 13, sy + 5 + bob, 1, 7); // 金槌
    } else if (u.job === 'bounty') {
      ctx.fillStyle = '#3a1414'; ctx.fillRect(sx + 4, sy + 4 + bob, 8, 10 - bob);   // 暗い赤の外套
      ctx.fillStyle = '#26221f'; ctx.fillRect(sx + 4, sy + 2 + bob, 8, 3);          // つば広の帽子
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 5 + bob, 4, 2);
      ctx.fillStyle = '#d8dce0'; ctx.fillRect(sx + 1, sy + 8 + bob, 3, 1); ctx.fillRect(sx + 12, sy + 8 + bob, 3, 1); // 両手の短剣
    } else {
      ctx.fillStyle = '#26301c'; ctx.fillRect(sx + 4, sy + 4 + bob, 8, 10 - bob);   // 外套
      ctx.fillStyle = '#4f5a2e'; ctx.fillRect(sx + 5, sy + 2 + bob, 6, 5);          // 頭巾
      ctx.fillStyle = '#c9b8a0'; ctx.fillRect(sx + 6, sy + 4 + bob, 4, 2);
      ctx.fillStyle = '#e8e8f0'; ctx.fillRect(sx + 12, sy + 9 + bob, 3, 1);         // 短剣
    }
    advMarks(ctx, u, sx, sy, time);
  }
  function advMarks(ctx, u, sx, sy, time) {
    const sp = SP(), base = ADV_NAME[u.job];
    if (sp && sp.ready.adv_marks && base) { // 第4便：左に職の印、右に目標の印（核へ・核を運ぶ・撤退・降参）
      sp.draw(ctx, 'adv_marks', '印_' + base, sx, sy - 11);
      const goal = u.surrender ? '印_降参' : u.carry ? '目標_核' : u.goal === 'out' ? '目標_撤退' : u.goal === 'loot' ? '目標_宝' : null;
      if (goal) sp.draw(ctx, 'adv_marks', goal, sx + 8, sy - 11);
    }
    if (u.carry) { const p = 0.5 + 0.5 * Math.sin(time / 120); ctx.fillStyle = 'rgba(159,208,255,' + (0.6 + 0.4 * p).toFixed(2) + ')'; ctx.fillRect(sx + 6, sy - 4, 4, 4); } // 奪った核
    if (u.surrender) { ctx.fillStyle = '#e8e8f0'; ctx.fillRect(sx + 13, sy - 2, 1, 8); ctx.fillRect(sx + 14, sy - 2, 3, 2); } // 白い布
    if (u.task) { const k = (time / 200) % 1; ctx.fillStyle = 'rgba(232,224,200,' + (0.5 + 0.5 * k).toFixed(2) + ')'; ctx.fillRect(sx + 4, sy - 3, 8 * k, 1); } // 仕事の進み（詠唱・鉄板・柵壊し）
  }

  function statusColor(id) { return { mirror: '#c0d8ff', burn: '#ff7a2a', freeze: '#9fe6ff', shock: '#ffe14a', poison: '#8ad04a', broken: '#ffffff', guard: '#a0a0ff', slow: '#888', silence: '#b48cff', chill: '#2a5aa0', blind: '#e8e8f0', rot: '#5a8a2a', mired: '#8a6a3a', curse: '#a060c0', hoard: '#d8c8ff', rage: '#ff3a2a', bleed: '#a0302a' }[id] || '#ccc'; }
  EG.statusColor = statusColor;
})();
