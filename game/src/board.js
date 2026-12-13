// Grid queries: terrain, movement reach, paths, sight lines, attack ranges.
import { COLS, ROWS, TERRAIN } from './config.js';

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(state, x, y) {
  return TERRAIN[state.map.rows[y][x]] || TERRAIN['.'];
}
export function unitAt(state, x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; occupied tiles block, allies may be passed.
export function reachableTiles(state, unit) {
  const best = new Map();
  const prev = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, 0);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = terrainAt(state, nx, ny);
      if (t.blocked) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cost + t.cost;
      if (nc > unit.move) continue;
      if (nc < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), nc);
        prev.set(key(nx, ny), key(x, y));
        queue.push([nc, nx, ny]);
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of best) {
    if (k === start) continue;
    const [x, y] = k.split(',').map(Number);
    if (unitAt(state, x, y)) continue;
    tiles.push({ x, y, cost });
  }
  return { tiles, prev };
}

export function pathTo(prev, unit, tx, ty) {
  const path = [];
  let k = key(tx, ty);
  const start = key(unit.x, unit.y);
  while (k && k !== start) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    k = prev.get(k);
  }
  return path;
}

// Bresenham sight line; walls block, endpoints never block.
export function hasSight(state, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 40; guard++) {
    if (x === b.x && y === b.y) return true;
    if (!(x === a.x && y === a.y) && state.map.rows[y][x] === '#') return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

export function inRange(unit, target) {
  const d = dist(unit, target);
  return d >= unit.range[0] && d <= unit.range[1];
}

export function attackableFoes(state, unit) {
  return state.units.filter((u) =>
    u.hp > 0 && u.side !== unit.side && inRange(unit, u) && hasSight(state, unit, u));
}

// Every tile this unit could strike after moving: the threat overlay.
export function threatTiles(state, unit) {
  const { tiles } = reachableTiles(state, unit);
  const spots = [{ x: unit.x, y: unit.y }, ...tiles];
  const out = new Set();
  for (const s of spots) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - s.x) + Math.abs(y - s.y);
      if (d >= unit.range[0] && d <= unit.range[1] && hasSight(state, s, { x, y })) out.add(key(x, y));
    }
  }
  return out;
}
