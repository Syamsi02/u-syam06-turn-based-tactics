// Combat maths: hit previews, strikes, counters and abilities.
import { terrainAt, dist, hasSight } from './board.js';
import { CLASSES } from './config.js';
import { rollInt } from './rng.js';
import { logLine } from './state.js';

export function previewAttack(state, attacker, defender, opts = {}) {
  const cover = opts.ignoreCover ? 0 : terrainAt(state, defender.x, defender.y).cover;
  const high = terrainAt(state, attacker.x, attacker.y).high ? 10 : 0;
  const low = terrainAt(state, defender.x, defender.y).high && !terrainAt(state, attacker.x, attacker.y).high ? -10 : 0;
  const flank = attacker.cls === 'scout' && dist(attacker, defender) === 1 ? 8 : 0;
  let hit = attacker.hit + high + low + flank - cover + (opts.hitBonus || 0);
  hit = Math.max(25, Math.min(98, hit));
  const why = [];
  if (cover) why.push('cover -' + cover + '%');
  if (high) why.push('high ground +10%');
  if (low) why.push('shooting uphill -10%');
  if (flank) why.push('scout flank +8%');
  if (opts.ignoreCover) why.push('piercing: cover ignored');
  const guardNote = defender.guard ? ' (Guard halves damage)' : '';
  return {
    hit, dmgLo: attacker.dmg[0], dmgHi: attacker.dmg[1],
    crit: 10, why: why.join(' · ') || 'clear shot', guardNote,
    kills: attacker.dmg[1] >= defender.hp,
  };
}

function floater(b, unit, text, color) {
  b.floaters.push({ x: unit.x, y: unit.y, text, color, t: 0 });
}

export function resolveAttack(campaign, attacker, defender, opts = {}) {
  const b = campaign.battle;
  const p = previewAttack(b, attacker, defender, opts);
  attacker.ap -= 1;
  const roll = Math.floor(b.rng() * 100) + 1;
  if (roll > p.hit) {
    floater(b, defender, 'MISS', '#d8d2c4');
    logLine(b, attacker.name + ' misses ' + defender.name + ' (' + roll + ' vs ' + p.hit + '% — ' + p.why + ').');
    return { hit: false };
  }
  let dmg = rollInt(b.rng, attacker.dmg[0], attacker.dmg[1]);
  const crit = b.rng() * 100 < p.crit;
  if (crit) dmg = Math.round(dmg * 1.5);
  if (defender.guard) dmg = Math.ceil(dmg / 2);
  defender.hp -= dmg;
  floater(b, defender, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd94a' : '#ff7a5c');
  b.shake = crit ? 6 : 3;
  logLine(b, attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' (critical!)' : '') + '.');
  if (attacker.cls === 'hexer' && defender.hp > 0) {
    defender.poison = 2;
    logLine(b, defender.name + ' is withered: poisoned for 2 turns.');
  }
  if (defender.hp <= 0) {
    defender.hp = 0;
    floater(b, defender, 'FALLEN', '#ffffff');
    logLine(b, defender.name + ' falls!');
    if (defender.side === 'foe') { campaign.kills += 1; campaign.score += 40; }
    return { hit: true, killed: true };
  }
  // Counterattack when the defender can reach back.
  const d = dist(defender, attacker);
  if (!opts.noCounter && d >= defender.range[0] && d <= defender.range[1] && hasSight(b, defender, attacker)) {
    const cp = previewAttack(b, defender, attacker);
    const croll = Math.floor(b.rng() * 100) + 1;
    if (croll <= cp.hit - 15) {
      let cdmg = Math.ceil(rollInt(b.rng, defender.dmg[0], defender.dmg[1]) / 2);
      if (attacker.guard) cdmg = Math.ceil(cdmg / 2);
      attacker.hp -= cdmg;
      floater(b, attacker, 'counter -' + cdmg, '#ffb27a');
      logLine(b, defender.name + ' counters for ' + cdmg + '.');
      if (attacker.hp <= 0) { attacker.hp = 0; logLine(b, attacker.name + ' falls to the counter!'); }
    } else {
      floater(b, attacker, 'counter missed', '#d8d2c4');
    }
  }
  return { hit: true, killed: false };
}

export function useAbility(campaign, unit, target) {
  const b = campaign.battle;
  const cls = CLASSES[unit.cls];
  unit.ap -= 1;
  unit.cd = 3;
  if (unit.cls === 'knight') {
    unit.guard = true;
    floater(b, unit, 'GUARD', '#ffd94a');
    logLine(b, unit.name + ' raises Shield Wall: damage halved.');
  } else if (unit.cls === 'cleric' && target) {
    const healed = Math.min(10, target.max - target.hp);
    target.hp += healed;
    target.poison = 0;
    floater(b, target, '+' + healed + ' HP', '#9fe8a8');
    logLine(b, unit.name + ' mends ' + target.name + ' for ' + healed + ' HP.');
  } else if (unit.cls === 'mage' && target) {
    logLine(b, unit.name + ' unleashes Ember Nova!');
    for (const u of b.units) {
      if (u.hp <= 0 || Math.abs(u.x - target.x) > 1 || Math.abs(u.y - target.y) > 1) continue;
      if (u.side === 'hero' && u.id !== unit.id) continue;
      const dmg = rollInt(b.rng, 5, 8);
      u.hp -= dmg;
      floater(b, u, 'nova -' + dmg, '#ffb27a');
      if (u.hp <= 0) { u.hp = 0; logLine(b, u.name + ' is consumed by fire!'); if (u.side === 'foe') campaign.kills += 1; }
    }
    b.shake = 7;
  }
  return cls.ability;
}
