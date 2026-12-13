// Battle state: squads, phases, turn order, victory and defeat.
import { CLASSES, MAPS } from './config.js';
import { makeRng } from './rng.js';

let nextId = 1;
export function makeUnit(cls, side, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side, x, y,
    name: c.title, hp: c.hp, max: c.hp, move: c.move,
    dmg: c.dmg, hit: c.hit, range: c.range,
    ap: 2, cd: 0, guard: false, poison: 0, acted: false,
  };
}

export function newCampaign(seed) {
  return {
    seed, mapIndex: 0, score: 0, kills: 0, turnsTaken: 0,
    screen: 'title', battle: null,
  };
}

export function startBattle(campaign) {
  const map = MAPS[campaign.mapIndex];
  const units = [
    ...map.heroes.map(([cls, x, y]) => makeUnit(cls, 'hero', x, y)),
    ...map.foes.map(([cls, x, y]) => makeUnit(cls, 'foe', x, y)),
  ];
  const battle = {
    map, units, turn: 1, phase: 'hero',
    selectedId: null, mode: 'move', pendingTargetId: null,
    cursor: { x: 4, y: 6 }, hover: null,
    log: ['The banner is raised. Your move, commander.'],
    floaters: [], banner: null, over: null,
    rng: makeRng(campaign.seed + campaign.mapIndex * 101),
    aiQueue: [], aiTimer: 0, shake: 0,
  };
  campaign.battle = battle;
  campaign.screen = 'battle';
  return battle;
}

export const heroes = (b) => b.units.filter((u) => u.side === 'hero' && u.hp > 0);
export const foes = (b) => b.units.filter((u) => u.side === 'foe' && u.hp > 0);
export const selected = (b) => b.units.find((u) => u.id === b.selectedId) || null;

export function logLine(b, text) {
  b.log.unshift(text);
  if (b.log.length > 7) b.log.length = 7;
}

export function checkBattleEnd(campaign) {
  const b = campaign.battle;
  if (!b || b.over) return;
  if (foes(b).length === 0) {
    b.over = 'victory';
    const survivors = heroes(b).length;
    const stars = survivors >= 5 ? 3 : survivors >= 3 ? 2 : 1;
    b.stars = stars;
    campaign.score += 300 + survivors * 60 + Math.max(0, 140 - b.turn * 12);
    logLine(b, 'Victory! The field is yours.');
  } else if (heroes(b).length === 0) {
    b.over = 'defeat';
    logLine(b, 'The banner falls...');
  }
}

export function beginHeroTurn(campaign) {
  const b = campaign.battle;
  b.phase = 'hero';
  b.turn += 1;
  campaign.turnsTaken += 1;
  for (const u of heroes(b)) {
    u.ap = 2; u.acted = false; u.guard = false;
    if (u.cd > 0) u.cd -= 1;
    if (u.poison > 0) {
      u.hp -= 3; u.poison -= 1;
      b.floaters.push({ x: u.x, y: u.y, text: '-3 poison', color: '#b8e986', t: 0 });
      logLine(b, u.name + ' suffers 3 poison damage.');
    }
  }
  b.banner = { text: 'Turn ' + b.turn + ' — Your Move', t: 0 };
  checkBattleEnd(campaign);
}

export function beginFoeTurn(campaign) {
  const b = campaign.battle;
  b.phase = 'foe';
  b.selectedId = null;
  b.pendingTargetId = null;
  for (const u of foes(b)) { u.ap = 2; if (u.cd > 0) u.cd -= 1; }
  b.aiQueue = foes(b).map((u) => u.id);
  b.aiTimer = 0.55;
  b.banner = { text: 'Enemy Turn', t: 0 };
}
