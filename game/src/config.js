// Ashen Banner: classes, terrain and campaign maps.
export const COLS = 10;
export const ROWS = 8;
export const TILE = 80;
export const BOARD_X = 24;
export const BOARD_Y = 96;

export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, cover: 0, glyph: '' },
  F: { name: 'Charwood Forest', cost: 2, cover: 25, glyph: 'cover +25%' },
  H: { name: 'Ember Hill', cost: 2, cover: 10, high: true, glyph: 'high ground' },
  R: { name: 'Broken Ruin', cost: 1, cover: 15, glyph: 'cover +15%' },
  '#': { name: 'Stone Wall', cost: 99, cover: 0, blocked: true, glyph: 'blocks sight' },
  '~': { name: 'Blackwater', cost: 99, cover: 0, blocked: true, glyph: 'impassable' },
  B: { name: 'Old Bridge', cost: 1, cover: 0, glyph: '' },
};

export const CLASSES = {
  knight: { name: 'Knight', title: 'Ser Brannock', hp: 34, move: 4, dmg: [8, 12], hit: 88, range: [1, 1],
    ability: 'Shield Wall', abilityText: 'Gain Guard: halve damage until next turn.',
    color: '#e8b64c', dark: '#8a6420', glyph: 'sword', desc: 'Armoured anchor. Holds the line.' },
  archer: { name: 'Archer', title: 'Wren of the Ash', hp: 22, move: 4, dmg: [6, 10], hit: 86, range: [2, 3],
    ability: 'Piercing Shot', abilityText: 'Shoot through cover at +25% hit.',
    color: '#7ec850', dark: '#3f6d27', glyph: 'bow', desc: 'Long bow. Deadly from hills.' },
  mage: { name: 'Pyromancer', title: 'Maelis Emberhand', hp: 20, move: 3, dmg: [7, 11], hit: 82, range: [1, 2],
    ability: 'Ember Nova', abilityText: 'Blast a 3x3 area for 5-8 fire damage.',
    color: '#f0734a', dark: '#8c3a22', glyph: 'staff', desc: 'Fire that bends around corners.' },
  cleric: { name: 'Cleric', title: 'Sister Odalune', hp: 24, move: 4, dmg: [4, 7], hit: 84, range: [1, 2],
    ability: 'Mend', abilityText: 'Heal an ally in range 3 for 10 HP.',
    color: '#f2ead8', dark: '#9a8a68', glyph: 'cross', desc: 'Keeps the banner standing.' },
  scout: { name: 'Scout', title: 'Pell Quickknife', hp: 24, move: 6, dmg: [6, 9], hit: 90, range: [1, 1],
    ability: 'Shadow Step', abilityText: 'Teleport up to 4 tiles, then strike.',
    color: '#5ac8d8', dark: '#2a6d78', glyph: 'dagger', desc: 'Fast feet, faster knife.' },
  brute: { name: 'Cinder Brute', title: 'Cinder Brute', hp: 36, move: 3, dmg: [8, 13], hit: 80, range: [1, 1],
    ability: 'Crush', abilityText: '', color: '#c8453a', dark: '#6e2019', glyph: 'club', desc: 'A wall of muscle and ash.' },
  skirmisher: { name: 'Ash Skirmisher', title: 'Ash Skirmisher', hp: 22, move: 5, dmg: [5, 9], hit: 86, range: [1, 1],
    ability: 'Flank', abilityText: '', color: '#d87a4a', dark: '#7d3f20', glyph: 'dagger', desc: 'Circles for the soft side.' },
  hexer: { name: 'Hexer', title: 'Hexer of Cinders', hp: 20, move: 3, dmg: [5, 8], hit: 84, range: [2, 3],
    ability: 'Wither', abilityText: '', color: '#a86fd8', dark: '#5b3a7d', glyph: 'staff', desc: 'Curses that rot the blood.' },
  warlord: { name: 'Warlord Vex', title: 'Warlord Vex', hp: 58, move: 4, dmg: [10, 15], hit: 86, range: [1, 1],
    ability: 'Dread Roar', abilityText: '', color: '#e03a5a', dark: '#70192c', glyph: 'axe', desc: 'The banner-burner himself.' },
};

export const MAPS = [
  {
    name: 'Map 1 · The Burned Ford',
    objective: 'Defeat every raider. Forest and ruins give cover; hills sharpen aim.',
    rows: [
      '..F....F..',
      '.F..##..R.',
      '....##....',
      '~~BB~~~~~~',
      '....HH....',
      '.R..HH..F.',
      '..F....F..',
      '....RR....',
    ],
    heroes: [['knight', 4, 6], ['archer', 2, 7], ['mage', 6, 7], ['cleric', 5, 7], ['scout', 7, 6]],
    foes: [['brute', 4, 1], ['skirmisher', 2, 2], ['skirmisher', 7, 2], ['hexer', 5, 0]],
  },
  {
    name: 'Map 2 · Ruins of the Bell',
    objective: 'Clear the ruins. Walls block sight — flank the hexers before they wither you.',
    rows: [
      '.R..##..R.',
      '....##....',
      'F...RR...F',
      '..#....#..',
      '..#..HH#..',
      '.F..HH..F.',
      '....RR....',
      '.R......R.',
    ],
    heroes: [['knight', 4, 7], ['archer', 1, 6], ['mage', 8, 6], ['cleric', 5, 7], ['scout', 6, 7]],
    foes: [['brute', 3, 1], ['brute', 6, 1], ['hexer', 1, 0], ['hexer', 8, 0], ['skirmisher', 5, 3]],
  },
  {
    name: 'Map 3 · Vex at the Ember Gate',
    objective: 'Bring down Warlord Vex and his guard. Save Ember Nova for the knot of foes.',
    rows: [
      '...####...',
      '.F.#..#.F.',
      '...#..#...',
      '..F.HH.F..',
      '....HH....',
      '.R......R.',
      '..F....F..',
      '....RR....',
    ],
    heroes: [['knight', 4, 6], ['archer', 2, 7], ['mage', 7, 7], ['cleric', 5, 7], ['scout', 6, 6]],
    foes: [['warlord', 4, 1], ['brute', 3, 2], ['brute', 6, 2], ['hexer', 5, 0], ['skirmisher', 2, 3], ['skirmisher', 7, 3]],
  },
];
