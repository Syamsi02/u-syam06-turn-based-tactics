// Ashen Banner boot, game loop and command handling.
import { CLASSES, MAPS } from './config.js';
import { reachableTiles, pathTo, attackableFoes, unitAt, terrainAt, dist, hasSight, key } from './board.js';
import { newCampaign, startBattle, heroes, foes, selected, logLine, checkBattleEnd, beginHeroTurn, beginFoeTurn } from './state.js';
import { previewAttack, resolveAttack, useAbility } from './combat.js';
import { takeFoeTurn } from './ai.js';
import { drawBattle, drawTitle, BUTTONS } from './render.js';
import { attachInput, tileAtPoint, inButton } from './input.js';
import { seedFromUrl } from './rng.js';
import { setupShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const campaign = newCampaign(seedFromUrl());
const ui = { help: false };
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(campaign, shot);

function battle() { return campaign.battle; }

function computeUi() {
  const b = battle();
  ui.moveTiles = []; ui.path = []; ui.targets = []; ui.abilityTiles = [];
  ui.preview = null; ui.tileInfo = ''; ui.hoverUnit = null;
  if (!b) return;
  if (b.hover) {
    ui.hoverUnit = unitAt(b, b.hover.x, b.hover.y);
    const t = terrainAt(b, b.hover.x, b.hover.y);
    ui.tileInfo = t.name + (t.glyph ? ' · ' + t.glyph : '') + ' · move cost ' + (t.blocked ? '—' : t.cost);
  }
  const sel = selected(b);
  if (!sel || b.phase !== 'hero' || b.over) return;
  if (b.mode === 'ability') {
    if (sel.cls === 'mage' && b.hover) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = b.hover.x + dx, y = b.hover.y + dy;
        if (x >= 0 && y >= 0 && x < 10 && y < 8) ui.abilityTiles.push({ x, y });
      }
    } else if (sel.cls === 'scout') {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) {
        if (dist(sel, { x, y }) <= 4 && dist(sel, { x, y }) > 0 && !unitAt(b, x, y) &&
            !terrainAt(b, x, y).blocked) ui.moveTiles.push({ x, y, cost: 1 });
      }
    } else if (sel.cls === 'cleric') {
      ui.targets = heroes(b).filter((u) => dist(sel, u) <= 3);
    } else if (sel.cls === 'archer') {
      ui.targets = foes(b).filter((u) => dist(sel, u) >= 2 && dist(sel, u) <= 4 && hasSight(b, sel, u));
    }
    return;
  }
  if (sel.ap > 0) {
    const reach = reachableTiles(b, sel);
    ui.moveTiles = reach.tiles;
    ui.targets = attackableFoes(b, sel);
    if (b.hover && reach.tiles.some((t) => t.x === b.hover.x && t.y === b.hover.y)) {
      ui.path = pathTo(reach.prev, sel, b.hover.x, b.hover.y);
    }
  }
  const pending = b.units.find((u) => u.id === b.pendingTargetId);
  const previewFoe = (ui.hoverUnit && ui.hoverUnit.side === 'foe' && ui.targets.includes(ui.hoverUnit))
    ? ui.hoverUnit : pending;
  if (previewFoe && sel.ap > 0) {
    ui.preview = {
      ...previewAttack(b, sel, previewFoe),
      attackerName: sel.name, defenderName: previewFoe.name,
    };
  }
}

function afterAction() {
  checkBattleEnd(campaign);
  const b = battle();
  if (b.over === 'victory') sfx.win();
  computeUi();
}

function endTurn() {
  const b = battle();
  if (!b || b.phase !== 'hero' || b.over) return;
  sfx.turn();
  beginFoeTurn(campaign);
  computeUi();
}

function doAbility() {
  const b = battle();
  const sel = selected(b);
  if (!sel || sel.ap <= 0 || sel.cd > 0 || b.phase !== 'hero') return;
  if (sel.cls === 'knight') {
    useAbility(campaign, sel, null);
    sfx.select();
    afterAction();
  } else {
    b.mode = b.mode === 'ability' ? 'move' : 'ability';
    logLine(b, sel.name + ' readies ' + CLASSES[sel.cls].ability + ': choose a target.');
    sfx.select();
    computeUi();
  }
}

function clickTile(tile) {
  const b = battle();
  if (!b || b.phase !== 'hero' || b.over) return;
  const sel = selected(b);
  const clicked = unitAt(b, tile.x, tile.y);
  if (b.mode === 'ability' && sel) {
    if (sel.cls === 'mage' && dist(sel, tile) <= 3) {
      useAbility(campaign, sel, tile); b.mode = 'move'; sfx.nova(); afterAction(); return;
    }
    if (sel.cls === 'cleric' && clicked && clicked.side === 'hero' && dist(sel, clicked) <= 3) {
      useAbility(campaign, sel, clicked); b.mode = 'move'; sfx.heal(); afterAction(); return;
    }
    if (sel.cls === 'archer' && clicked && clicked.side === 'foe' &&
        dist(sel, clicked) >= 2 && dist(sel, clicked) <= 4) {
      sel.cd = 3; b.mode = 'move';
      const r = resolveAttack(campaign, sel, clicked, { ignoreCover: true, hitBonus: 25 });
      r.hit ? sfx.hit() : sfx.miss(); afterAction(); return;
    }
    if (sel.cls === 'scout' && !clicked && dist(sel, tile) <= 4 && !terrainAt(b, tile.x, tile.y).blocked) {
      sel.x = tile.x; sel.y = tile.y; sel.ap -= 1; sel.cd = 3; b.mode = 'move';
      b.floaters.push({ x: tile.x, y: tile.y, text: 'SHADOW STEP', color: '#5ac8d8', t: 0 });
      logLine(b, sel.name + ' shadow-steps behind the line.');
      sfx.move(); afterAction(); return;
    }
    b.mode = 'move'; computeUi(); return;
  }
  if (clicked && clicked.side === 'hero') {
    b.selectedId = clicked.id; b.pendingTargetId = null; b.mode = 'move';
    sfx.select(); computeUi(); return;
  }
  if (sel && clicked && clicked.side === 'foe' && sel.ap > 0 &&
      attackableFoes(b, sel).includes(clicked)) {
    if (b.pendingTargetId === clicked.id) {
      b.pendingTargetId = null;
      const r = resolveAttack(campaign, sel, clicked);
      r.hit ? sfx.hit() : sfx.miss();
      afterAction();
    } else {
      b.pendingTargetId = clicked.id;
      sfx.select(); computeUi();
    }
    return;
  }
  if (sel && sel.ap > 0 && ui.moveTiles.some((t) => t.x === tile.x && t.y === tile.y)) {
    sel.x = tile.x; sel.y = tile.y; sel.ap -= 1; b.pendingTargetId = null;
    const cover = terrainAt(b, tile.x, tile.y).cover;
    logLine(b, sel.name + ' moves' + (cover ? ' into cover (+' + cover + '%).' : '.'));
    sfx.move(); afterAction(); return;
  }
  b.selectedId = null; b.pendingTargetId = null;
  computeUi();
}

function onClick(p) {
  if (ui.help) { ui.help = false; return; }
  if (campaign.screen === 'title') {
    if (inButton(p, BUTTONS.start)) { startBattle(campaign); sfx.turn(); computeUi(); }
    return;
  }
  const b = battle();
  if (!b) return;
  if (b.over) {
    if (inButton(p, BUTTONS.next) || inButton(p, BUTTONS.restart)) {
      if (b.over === 'victory' && campaign.mapIndex < MAPS.length - 1) campaign.mapIndex += 1;
      else if (b.over === 'victory') { campaign.mapIndex = 0; campaign.score = 0; campaign.kills = 0; }
      startBattle(campaign); computeUi();
    }
    return;
  }
  if (inButton(p, BUTTONS.help)) { ui.help = true; return; }
  if (inButton(p, BUTTONS.endTurn)) { endTurn(); return; }
  if (inButton(p, BUTTONS.ability)) { doAbility(); return; }
  if (inButton(p, BUTTONS.wait)) {
    const sel = selected(b);
    if (sel) { sel.ap = 0; logLine(b, sel.name + ' waits.'); computeUi(); }
    return;
  }
  const tile = tileAtPoint(p);
  if (tile) { b.cursor = tile; clickTile(tile); }
}

function onHover(p) {
  const b = battle();
  if (!b || campaign.screen !== 'battle') return;
  const tile = tileAtPoint(p);
  if (tile && (!b.hover || b.hover.x !== tile.x || b.hover.y !== tile.y)) {
    b.hover = tile;
    computeUi();
  }
}

function onKey(k) {
  const b = battle();
  if (k === 'h' || k === 'H') { ui.help = !ui.help; return; }
  if (campaign.screen === 'title') {
    if (k === 'Enter' || k === ' ') { startBattle(campaign); computeUi(); }
    return;
  }
  if (!b) return;
  const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  if (dirs[k]) {
    b.cursor.x = Math.max(0, Math.min(9, b.cursor.x + dirs[k][0]));
    b.cursor.y = Math.max(0, Math.min(7, b.cursor.y + dirs[k][1]));
    b.hover = { ...b.cursor };
    computeUi();
  } else if (k === 'Enter' || k === ' ') clickTile({ ...b.cursor });
  else if (k === 'Tab') {
    const ready = heroes(b).filter((u) => u.ap > 0);
    if (ready.length) {
      const idx = ready.findIndex((u) => u.id === b.selectedId);
      const next = ready[(idx + 1) % ready.length];
      b.selectedId = next.id; b.cursor = { x: next.x, y: next.y }; b.mode = 'move';
      sfx.select(); computeUi();
    }
  } else if (k === 'e' || k === 'E') endTurn();
  else if (k === 'a' || k === 'A') doAbility();
  else if (k === 'w' || k === 'W') {
    const sel = selected(b);
    if (sel) { sel.ap = 0; computeUi(); }
  } else if (k === 'Escape') {
    b.mode = 'move'; b.pendingTargetId = null; computeUi();
  }
}

attachInput(canvas, { onClick, onHover, onKey });
computeUi();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const b = battle();
  if (b && campaign.screen === 'battle' && !shot) {
    for (const f of b.floaters) f.t += dt;
    b.floaters = b.floaters.filter((f) => f.t < 1.5);
    if (b.banner) b.banner.t += dt;
    if (b.shake > 0) b.shake = Math.max(0, b.shake - dt * 22);
    if (b.phase === 'foe' && !b.over) {
      b.aiTimer -= dt;
      if (b.aiTimer <= 0) {
        const id = b.aiQueue.shift();
        const foe = b.units.find((u) => u.id === id);
        if (foe && foe.hp > 0) { takeFoeTurn(campaign, foe); sfx.hit(); }
        checkBattleEnd(campaign);
        b.aiTimer = 0.75;
        if (b.aiQueue.length === 0 && !b.over) { beginHeroTurn(campaign); sfx.turn(); }
        computeUi();
      }
    }
  }
  if (campaign.screen === 'title') drawTitle(ctx, campaign, now / 1000);
  else drawBattle(ctx, campaign, ui, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
