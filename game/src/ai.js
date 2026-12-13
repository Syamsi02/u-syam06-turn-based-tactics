// Enemy AI: pick a target, take cover, strike the weakest reachable hero.
import { reachableTiles, attackableFoes, terrainAt, dist, hasSight, inRange } from './board.js';
import { heroes, logLine } from './state.js';
import { resolveAttack, previewAttack } from './combat.js';

function bestTargetFrom(state, foe, spot) {
  const ghost = { ...foe, x: spot.x, y: spot.y };
  let best = null;
  for (const h of heroes(state)) {
    if (!inRange(ghost, h) || !hasSight(state, ghost, h)) continue;
    const p = previewAttack(state, ghost, h);
    const value = p.hit * 2 - h.hp + (p.kills ? 60 : 0) + (h.cls === 'cleric' ? 12 : 0);
    if (!best || value > best.value) best = { hero: h, value };
  }
  return best;
}

export function takeFoeTurn(campaign, foe) {
  const b = campaign.battle;
  if (foe.hp <= 0) return;
  let acted = 0;
  while (foe.ap > 0 && acted < 2) {
    acted += 1;
    const here = bestTargetFrom(b, foe, foe);
    const melee = foe.range[1] === 1;
    if (here && (melee || foe.ap === 1)) {
      resolveAttack(campaign, foe, here.hero);
      continue;
    }
    if (foe.ap < 2 && here) {
      resolveAttack(campaign, foe, here.hero);
      continue;
    }
    // Move: prefer a tile that enables a shot, then cover, then closeness.
    const { tiles } = reachableTiles(b, foe);
    let bestTile = null;
    for (const t of tiles) {
      const shot = bestTargetFrom(b, foe, t);
      const cover = terrainAt(b, t.x, t.y).cover;
      const nearest = Math.min(...heroes(b).map((h) => dist(t, h)));
      const score = (shot ? 200 + shot.value : 0) + cover - nearest * 14 - t.cost;
      if (!bestTile || score > bestTile.score) bestTile = { ...t, score };
    }
    if (!bestTile) break;
    foe.x = bestTile.x; foe.y = bestTile.y;
    foe.ap -= 1;
    logLine(b, foe.name + ' advances' + (terrainAt(b, foe.x, foe.y).cover ? ' into cover.' : '.'));
    const after = bestTargetFrom(b, foe, foe);
    if (after && foe.ap > 0) resolveAttack(campaign, foe, after.hero);
  }
  foe.ap = 0;
}

export function foeThreatSummary(state) {
  const names = attackableFoes(state, state.units.find((u) => u.side === 'foe') || { x: 0, y: 0, range: [1, 1], side: 'foe' });
  return names.length;
}
