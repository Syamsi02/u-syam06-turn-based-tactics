// Deterministic screenshot scenes (?shot=cover|ability|enemy|victory).
import { startBattle, logLine } from './state.js';

function place(b, cls, side, x, y, hp) {
  const u = b.units.find((v) => v.cls === cls && v.side === side && v.hp > 0);
  if (u) { u.x = x; u.y = y; if (hp) u.hp = hp; }
  return u;
}

export function setupShot(campaign, shot) {
  if (shot === 'title') { campaign.screen = 'title'; return; }
  if (shot === 'ability') campaign.mapIndex = 1;
  const b = startBattle(campaign);
  campaign.score = 420;
  if (shot === 'cover') {
    b.turn = 3;
    const archer = place(b, 'archer', 'hero', 4, 4);
    place(b, 'knight', 'hero', 3, 5, 26);
    place(b, 'scout', 'hero', 7, 4, 18);
    place(b, 'mage', 'hero', 6, 6);
    place(b, 'cleric', 'hero', 5, 6, 20);
    const brute = place(b, 'brute', 'foe', 4, 2, 24);
    place(b, 'skirmisher', 'foe', 2, 3, 15);
    place(b, 'hexer', 'foe', 6, 0);
    b.selectedId = archer.id;
    b.pendingTargetId = brute.id;
    b.hover = { x: 4, y: 2 };
    b.cursor = { x: 4, y: 2 };
    logLine(b, 'Wren takes the Ember Hill: +10% aim.');
    logLine(b, 'Ser Brannock holds the bridge approach.');
  } else if (shot === 'ability') {
    b.turn = 4;
    const mage = place(b, 'mage', 'hero', 5, 5);
    place(b, 'knight', 'hero', 3, 5, 22);
    place(b, 'archer', 'hero', 2, 6);
    place(b, 'cleric', 'hero', 6, 6);
    place(b, 'scout', 'hero', 7, 5, 16);
    place(b, 'brute', 'foe', 4, 2, 30);
    const brutes = b.units.filter((u) => u.cls === 'brute');
    if (brutes[1]) { brutes[1].x = 6; brutes[1].y = 2; brutes[1].hp = 27; }
    place(b, 'skirmisher', 'foe', 5, 3, 19);
    place(b, 'hexer', 'foe', 5, 1);
    b.selectedId = mage.id;
    b.mode = 'ability';
    b.hover = { x: 5, y: 2 };
    b.cursor = { x: 5, y: 2 };
    logLine(b, 'Maelis gathers ember: choose the Nova centre.');
    logLine(b, 'The raiders bunch up in the ruins...');
  } else if (shot === 'enemy') {
    b.turn = 2;
    b.phase = 'foe';
    const knight = place(b, 'knight', 'hero', 3, 4, 19);
    knight.guard = true;
    place(b, 'archer', 'hero', 2, 6, 22);
    place(b, 'mage', 'hero', 6, 6, 14);
    place(b, 'cleric', 'hero', 5, 6);
    place(b, 'scout', 'hero', 7, 5, 12);
    place(b, 'brute', 'foe', 3, 3, 28);
    place(b, 'skirmisher', 'foe', 6, 4, 17);
    place(b, 'hexer', 'foe', 5, 1);
    b.banner = { text: 'Enemy Turn', t: 0.4 };
    b.floaters = [
      { x: 3, y: 4, text: 'counter -5', color: '#ffb27a', t: 0.25 },
      { x: 7, y: 5, text: 'MISS', color: '#d8d2c4', t: 0.1 },
      { x: 6, y: 6, text: '-3 poison', color: '#b8e986', t: 0.45 },
    ];
    logLine(b, 'Cinder Brute hits Ser Brannock, Guard halves it.');
    logLine(b, 'Ash Skirmisher misses Pell (cover -25%).');
  } else if (shot === 'victory') {
    b.turn = 6;
    b.over = 'victory';
    b.stars = 3;
    campaign.score = 1080;
    for (const u of b.units) if (u.side === 'foe') u.hp = 0;
    place(b, 'knight', 'hero', 4, 4, 21);
    logLine(b, 'Victory! The field is yours.');
  }
}
