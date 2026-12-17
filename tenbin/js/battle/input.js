'use strict';
// プレイヤー操作の状態遷移

// ---------- プレイヤー操作 ----------
function playerTurnActive() { return S.current && S.current.team === 'player' && !S.busy && !S.over; }

function enterMove() {
  if (!canMove(S.current)) { log(`${S.current.name}は動けない`); return; }
  S.mode = 'move'; S.moveMap = moveRange(S.current); S.range = null; S.skill = null;
  renderUI();
}
function enterSkill(sid) {
  const u = S.current, sk = SKILLS[sid];
  if (!canUseSkill(u, sk)) { log(`${u.name}は${sk.name}を使えない`); return; }
  S.mode = 'skill'; S.skill = sk; S.moveMap = null;
  S.range = new Set(skillTiles(u, sk, u.x, u.y).map((t) => key(t.x, t.y)));
  S.predWt = 100 + (S.moved ? 20 : 0) + sk.wt;
  renderUI();
}
function enterFacing() {
  S.mode = 'facing'; S.range = null; S.moveMap = null; S.skill = null;
  S.threat = threatTiles(S.current);
  S.faceDir = S.current.dir;
  S.predWt = 100 + (S.moved ? 20 : 0) + (S.acted ? S.actWt : -20);
  renderUI();
}
function cancel() {
  if (!playerTurnActive()) return;
  if (S.mode === 'move' || S.mode === 'skill' || S.mode === 'facing') {
    if (S.mode === 'facing') S.current.dir = S.faceDir;
    S.mode = 'menu'; S.range = null; S.moveMap = null; S.skill = null; S.threat = null; S.predWt = null; S.facePreview = null;
    renderUI();
  }
}
function undoMove() {
  const u = S.current;
  u.x = S.origin.x; u.y = S.origin.y; u.dir = S.origin.dir;
  S.moved = false; S.mode = 'menu';
  renderUI();
}
function afterAction() {
  if (checkEnd()) return;
  if (!S.current.alive) { endTurn(); return; } // 反射・罠などで倒れた
  if (S.moved && S.acted) enterFacing();
  else { S.mode = 'menu'; S.range = null; S.moveMap = null; S.skill = null; S.predWt = null; renderUI(); }
}

async function onTileClick(t) {
  if (!playerTurnActive() || !t) return;
  const u = S.current;
  if (S.mode === 'move') {
    const info = S.moveMap.get(key(t.x, t.y));
    if (!info || info.blocked) { cancel(); return; }
    if (t.x === u.x && t.y === u.y) { cancel(); return; }
    S.busy = true; S.moveMap = null;
    await moveUnit(u, t.x, t.y);
    S.busy = false; S.moved = true;
    afterAction();
  } else if (S.mode === 'skill') {
    if (!S.range.has(key(t.x, t.y))) { cancel(); return; }
    const sk = S.skill;
    if (!canTargetTile(u, sk, t.x, t.y)) return;
    S.busy = true; S.range = null;
    await useSkill(u, sk, t.x, t.y);
    S.busy = false; S.acted = true; S.actWt = gearSkill(u, sk).wt;
    afterAction();
  } else if (S.mode === 'facing') {
    if (t.x === u.x && t.y === u.y) return;
    u.dir = dirToward(u.x, u.y, t.x, t.y);
    S.threat = null;
    endTurn();
  }
}
