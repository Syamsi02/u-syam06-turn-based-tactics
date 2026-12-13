// Canvas rendering: board, terrain, units, overlays, panel and screens.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, CLASSES, TERRAIN } from './config.js';
import { heroes, foes, selected } from './state.js';
import { terrainAt } from './board.js';

export const BUTTONS = {
  ability: { x: 868, y: 548, w: 178, h: 46, label: 'Ability' },
  wait: { x: 1058, y: 548, w: 178, h: 46, label: 'Wait' },
  endTurn: { x: 868, y: 606, w: 368, h: 54, label: 'END TURN  (E)' },
  help: { x: 1156, y: 18, w: 100, h: 38, label: 'Help (H)' },
  start: { x: 440, y: 560, w: 400, h: 64, label: 'RAISE THE BANNER' },
  next: { x: 440, y: 540, w: 400, h: 60, label: 'NEXT MAP' },
  restart: { x: 440, y: 540, w: 400, h: 60, label: 'TRY AGAIN' },
};

const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = weight + ' ' + size + 'px Georgia, serif';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawTerrain(ctx, b) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
    const ch = b.map.rows[y][x];
    const h = hash(x, y);
    const base = (x + y) % 2 ? '#5d6b3f' : '#66754a';
    ctx.fillStyle = ch === '~' ? '#274b5e' : ch === 'B' ? '#8a6a45' : ch === 'H' ? '#7d7448' : base;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(255,240,200,' + (0.03 + (h % 5) * 0.012) + ')';
    ctx.fillRect(px + (h % 50), py + (h % 37), 18, 5);
    if (ch === 'F') {
      for (let i = 0; i < 3; i++) {
        const tx = px + 18 + ((h >> (i * 3)) % 42), ty = py + 22 + ((h >> (i * 5)) % 34);
        ctx.fillStyle = '#4a3520'; ctx.fillRect(tx - 2, ty + 8, 5, 12);
        ctx.fillStyle = i ? '#2f5230' : '#38603a';
        ctx.beginPath(); ctx.moveTo(tx, ty - 18); ctx.lineTo(tx - 14, ty + 12); ctx.lineTo(tx + 14, ty + 12); ctx.fill();
      }
    } else if (ch === 'H') {
      ctx.strokeStyle = 'rgba(60,45,25,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 12, py + 58); ctx.lineTo(px + 40, py + 24); ctx.lineTo(px + 68, py + 58); ctx.stroke();
      text(ctx, '▲', px + 40, py + 18, 15, '#e8d9a0', 'center');
    } else if (ch === '#') {
      ctx.fillStyle = '#6d675f'; ctx.fillRect(px + 4, py + 8, 72, 64);
      ctx.fillStyle = '#837c72'; ctx.fillRect(px + 4, py + 8, 72, 14);
      ctx.strokeStyle = 'rgba(30,25,20,.5)'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 8, 72, 64);
      ctx.beginPath(); ctx.moveTo(px + 4, py + 40); ctx.lineTo(px + 76, py + 40);
      ctx.moveTo(px + 40, py + 8); ctx.lineTo(px + 40, py + 40); ctx.moveTo(px + 24, py + 40); ctx.lineTo(px + 24, py + 72); ctx.stroke();
    } else if (ch === '~') {
      ctx.strokeStyle = 'rgba(170,220,240,.65)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(px + 20 + i * 20, py + 26 + (i % 2) * 24, 10, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    } else if (ch === 'B') {
      ctx.strokeStyle = 'rgba(60,40,20,.6)'; ctx.lineWidth = 3;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + i * 16, py + 4); ctx.lineTo(px + i * 16, py + 76); ctx.stroke(); }
    } else if (ch === 'R') {
      ctx.fillStyle = '#9a9184';
      ctx.fillRect(px + 10, py + 34, 22, 34); ctx.fillRect(px + 48, py + 22, 18, 46);
      ctx.fillStyle = '#b3aa9c'; ctx.fillRect(px + 8, py + 28, 26, 8); ctx.fillRect(px + 46, py + 16, 22, 8);
    }
    ctx.strokeStyle = 'rgba(20,16,10,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
}

function drawWeapon(ctx, glyph, cx, cy, color, foe) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const d = foe ? -1 : 1;
  if (glyph === 'sword' || glyph === 'dagger') {
    ctx.beginPath(); ctx.moveTo(cx + 14 * d, cy + 8); ctx.lineTo(cx + 30 * d, cy - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 10 * d, cy - 2); ctx.lineTo(cx + 20 * d, cy + 4); ctx.stroke();
  } else if (glyph === 'bow') {
    ctx.beginPath(); ctx.arc(cx + 16 * d, cy - 2, 20, -1.2, 1.2, d < 0); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 23 * d, cy - 20); ctx.lineTo(cx + 23 * d, cy + 16); ctx.stroke();
  } else if (glyph === 'staff') {
    ctx.beginPath(); ctx.moveTo(cx + 18 * d, cy + 22); ctx.lineTo(cx + 24 * d, cy - 22); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 24 * d, cy - 26, 7, 0, 7); ctx.fill();
  } else if (glyph === 'cross') {
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + 22 * d, cy - 20); ctx.lineTo(cx + 22 * d, cy + 14);
    ctx.moveTo(cx + 12 * d, cy - 10); ctx.lineTo(cx + 32 * d, cy - 10); ctx.stroke();
  } else if (glyph === 'club' || glyph === 'axe') {
    ctx.beginPath(); ctx.moveTo(cx + 16 * d, cy + 12); ctx.lineTo(cx + 30 * d, cy - 16); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 31 * d, cy - 18, 9, 0, 7); ctx.fill();
  }
}

function drawUnit(ctx, u, isSel, time) {
  const c = CLASSES[u.cls];
  const cx = BOARD_X + u.x * TILE + 40;
  const bob = Math.sin(time * 2.4 + u.id * 1.7) * 1.6;
  const cy = BOARD_Y + u.y * TILE + 42 + bob;
  const scale = u.cls === 'warlord' ? 1.22 : u.cls === 'brute' ? 1.12 : 1;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 30, 26, 8, 0, 0, 7); ctx.fill();
  if (isSel) {
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 30, 32 + Math.sin(time * 5) * 2, 11, 0, 0, 7); ctx.stroke();
  }
  // cloak / body silhouette, distinct per class family
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 30); ctx.lineTo(cx - 15, cy - 8); ctx.lineTo(cx, cy - 20);
  ctx.lineTo(cx + 15, cy - 8); ctx.lineTo(cx + 20, cy + 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 30); ctx.lineTo(cx - 11, cy - 6); ctx.lineTo(cx + 11, cy - 6); ctx.lineTo(cx + 15, cy + 30);
  ctx.closePath(); ctx.fill();
  if (u.cls === 'knight') { // shield
    ctx.fillStyle = '#c8ccd4'; rr(ctx, cx - 26, cy - 6, 20, 30, 6); ctx.fill();
    ctx.fillStyle = '#e8b64c'; ctx.fillRect(cx - 18, cy - 6, 4, 30);
  }
  // head + headgear
  ctx.fillStyle = u.side === 'foe' ? '#c9a186' : '#e8c39a';
  ctx.beginPath(); ctx.arc(cx, cy - 18, 11, 0, 7); ctx.fill();
  ctx.fillStyle = c.dark;
  if (u.cls === 'mage' || u.cls === 'hexer') {
    ctx.beginPath(); ctx.moveTo(cx - 14, cy - 24); ctx.lineTo(cx + 3, cy - 46); ctx.lineTo(cx + 14, cy - 24); ctx.fill();
  } else if (u.cls === 'warlord') {
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 10 - 4, cy - 26); ctx.lineTo(cx + i * 10, cy - 40); ctx.lineTo(cx + i * 10 + 4, cy - 26); ctx.fill(); }
  } else if (u.cls === 'knight' || u.cls === 'brute') {
    ctx.beginPath(); ctx.arc(cx, cy - 20, 12, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 12, cy - 22, 24, 5);
  } else {
    ctx.beginPath(); ctx.arc(cx, cy - 20, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(cx - 4, cy - 17, 1.8, 0, 7); ctx.arc(cx + 4, cy - 17, 1.8, 0, 7); ctx.fill();
  drawWeapon(ctx, c.glyph, cx, cy, u.side === 'foe' ? '#e8d9c8' : '#f4ead2', u.side === 'foe');
  if (u.guard) text(ctx, '⛨', cx - 26, cy - 30, 20, '#ffd94a', 'center');
  if (u.poison > 0) text(ctx, '☠', cx + 26, cy - 30, 18, '#b8e986', 'center');
  ctx.restore();
  // HP bar + AP pips
  const bw = 56, bx = cx - bw / 2, by = BOARD_Y + u.y * TILE + 66;
  ctx.fillStyle = 'rgba(10,8,6,.75)'; rr(ctx, bx - 2, by - 2, bw + 4, 12, 4); ctx.fill();
  ctx.fillStyle = u.side === 'hero' ? '#69c24a' : '#d84a3a';
  ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.max), 5);
  text(ctx, u.hp + '', cx, by + 3, 10, '#fff', 'center');
  if (u.side === 'hero') {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < u.ap ? '#ffd94a' : 'rgba(255,255,255,.25)';
      ctx.beginPath(); ctx.arc(cx - 8 + i * 16, BOARD_Y + u.y * TILE + 12, 5, 0, 7); ctx.fill();
    }
  }
}

function drawButton(ctx, btn, enabled, accent) {
  ctx.fillStyle = enabled ? (accent ? '#a33b2a' : '#3a2f24') : 'rgba(58,47,36,.45)';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.fill();
  ctx.strokeStyle = enabled ? '#e8b64c' : 'rgba(232,182,76,.3)'; ctx.lineWidth = 2;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 10); ctx.stroke();
  text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, btn.h > 50 ? 22 : 17,
    enabled ? '#f7ecd2' : 'rgba(247,236,210,.45)', 'center');
}

function wrap(ctx, s, x, y, maxW, size, color, lh = 20) {
  const words = s.split(' ');
  let line = '', yy = y;
  ctx.font = 'bold ' + size + 'px Georgia, serif';
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color); line = ''; yy += lh;
    }
    line += w + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color);
  return yy + lh;
}

function drawPanel(ctx, campaign, ui) {
  const b = campaign.battle;
  ctx.fillStyle = '#241c14'; rr(ctx, 848, 96, 408, 640, 14); ctx.fill();
  ctx.strokeStyle = '#6b5636'; ctx.lineWidth = 2; rr(ctx, 848, 96, 408, 640, 14); ctx.stroke();
  const sel = selected(b);
  const hoverUnit = ui.hoverUnit;
  const focus = hoverUnit || sel;
  let y = 122;
  text(ctx, b.map.name, 868, y, 20, '#f2d492'); y += 28;
  y = wrap(ctx, b.map.objective, 868, y, 368, 14, '#cbbd9d', 19); y += 6;
  // turn order strip
  text(ctx, 'TURN ORDER', 868, y, 13, '#9a8a68'); y += 24;
  const order = [...heroes(b), ...foes(b)];
  const step = Math.min(40, 368 / Math.max(1, order.length));
  order.forEach((u, i) => {
    const ox = 868 + i * step;
    ctx.fillStyle = CLASSES[u.cls].dark; rr(ctx, ox, y - 16, 34, 34, 8); ctx.fill();
    ctx.strokeStyle = sel && u.id === sel.id ? '#ffd94a' : u.side === 'hero' ? '#69c24a' : '#d84a3a';
    ctx.lineWidth = 2; rr(ctx, ox, y - 16, 34, 34, 8); ctx.stroke();
    text(ctx, CLASSES[u.cls].name[0], ox + 17, y - 2, 17, '#fff', 'center');
    text(ctx, u.hp + '', ox + 17, y + 11, 10, '#f2d492', 'center');
  });
  y += 34;
  if (focus) {
    const c = CLASSES[focus.cls];
    ctx.fillStyle = 'rgba(255,240,200,.07)'; rr(ctx, 868, y - 14, 368, 118, 10); ctx.fill();
    text(ctx, focus.name, 882, y + 6, 21, c.color);
    text(ctx, c.name + (focus.side === 'foe' ? ' · ENEMY' : ' · AP ' + focus.ap + '/2'), 882, y + 32, 14, '#cbbd9d');
    text(ctx, 'HP ' + focus.hp + '/' + focus.max + '   Move ' + focus.move +
      '   Range ' + focus.range[0] + '-' + focus.range[1] + '   Dmg ' + focus.dmg[0] + '-' + focus.dmg[1],
      882, y + 56, 15, '#f7ecd2');
    wrap(ctx, c.desc + '  Ability: ' + c.ability + (focus.cd ? ' (ready in ' + focus.cd + ')' : '') +
      (c.abilityText ? ' — ' + c.abilityText : ''), 882, y + 80, 340, 13, '#a99a7c', 17);
    y += 118;
  } else {
    y = wrap(ctx, 'Click a hero to move and strike. Blue tiles are moves, red rings are targets in range. Hover a foe to preview the shot; click twice to attack.',
      868, y + 8, 368, 15, '#cbbd9d', 21) + 8;
  }
  if (ui.preview) {
    const p = ui.preview;
    ctx.fillStyle = 'rgba(163,59,42,.25)'; rr(ctx, 868, y - 12, 368, 86, 10); ctx.fill();
    ctx.strokeStyle = '#e0734a'; rr(ctx, 868, y - 12, 368, 86, 10); ctx.stroke();
    text(ctx, '⚔ ' + p.attackerName + ' → ' + p.defenderName, 882, y + 8, 16, '#ffd9c4');
    text(ctx, 'Hit ' + p.hit + '% · Damage ' + p.dmgLo + '-' + p.dmgHi + ' · Crit ' + p.crit + '%' +
      (p.kills ? ' · CAN KILL' : ''), 882, y + 32, 16, '#fff');
    wrap(ctx, p.why + p.guardNote + '  Click the foe again to strike.', 882, y + 56, 340, 13, '#e8c9a8', 17);
    y += 92;
  } else if (ui.tileInfo) {
    text(ctx, ui.tileInfo, 868, y + 6, 14, '#a99a7c');
    y += 30;
  }
  // log
  text(ctx, 'BATTLE LOG', 868, 452, 13, '#9a8a68');
  b.log.slice(0, 5).forEach((line, i) => {
    wrap(ctx, '· ' + line, 868, 474 + i * 17, 368, 13, i === 0 ? '#f2d492' : '#a99a7c', 15);
  });
  const abilityReady = sel && sel.ap > 0 && sel.cd === 0 && b.phase === 'hero' && !b.over;
  drawButton(ctx, { ...BUTTONS.ability, label: sel ? '✦ ' + CLASSES[sel.cls].ability : '✦ Ability' }, !!abilityReady);
  drawButton(ctx, BUTTONS.wait, !!(sel && sel.ap > 0 && b.phase === 'hero'));
  drawButton(ctx, BUTTONS.endTurn, b.phase === 'hero' && !b.over, true);
}

function drawOverlays(ctx, b, ui) {
  for (const t of ui.moveTiles || []) {
    ctx.fillStyle = 'rgba(80,160,255,.34)';
    ctx.fillRect(BOARD_X + t.x * TILE + 3, BOARD_Y + t.y * TILE + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = 'rgba(160,210,255,.8)'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + t.x * TILE + 3, BOARD_Y + t.y * TILE + 3, TILE - 6, TILE - 6);
  }
  for (const t of ui.abilityTiles || []) {
    ctx.fillStyle = 'rgba(240,115,74,.4)';
    ctx.fillRect(BOARD_X + t.x * TILE + 3, BOARD_Y + t.y * TILE + 3, TILE - 6, TILE - 6);
  }
  if (ui.path && ui.path.length) {
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 5; ctx.setLineDash([2, 10]); ctx.lineCap = 'round';
    ctx.beginPath();
    const sel = selected(b);
    ctx.moveTo(BOARD_X + sel.x * TILE + 40, BOARD_Y + sel.y * TILE + 40);
    for (const p of ui.path) ctx.lineTo(BOARD_X + p.x * TILE + 40, BOARD_Y + p.y * TILE + 40);
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const u of ui.targets || []) {
    ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(BOARD_X + u.x * TILE + 40, BOARD_Y + u.y * TILE + 40, 34, 0, 7); ctx.stroke();
    text(ctx, '⚔', BOARD_X + u.x * TILE + 40, BOARD_Y + u.y * TILE + 8, 20, '#ff8a6a', 'center');
  }
  if (b.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + b.hover.x * TILE + 2, BOARD_Y + b.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X + b.cursor.x * TILE + 6, BOARD_Y + b.cursor.y * TILE + 6, TILE - 12, TILE - 12);
}

export function drawBattle(ctx, campaign, ui, time) {
  const b = campaign.battle;
  ctx.fillStyle = '#17120d'; ctx.fillRect(0, 0, 1280, 800);
  ctx.save();
  if (b.shake > 0) ctx.translate((Math.random() - 0.5) * b.shake, (Math.random() - 0.5) * b.shake);
  text(ctx, '⚑ ASHEN BANNER', 24, 34, 30, '#f2d492');
  text(ctx, 'Turn ' + b.turn + ' · ' + (b.phase === 'hero' ? 'Your move' : 'Enemy turn') +
    ' · Heroes ' + heroes(b).length + ' vs Foes ' + foes(b).length +
    ' · Score ' + campaign.score, 24, 68, 17, '#cbbd9d');
  drawButton(ctx, BUTTONS.help, true);
  drawTerrain(ctx, b);
  drawOverlays(ctx, b, ui);
  const sorted = [...b.units].filter((u) => u.hp > 0).sort((a, c) => a.y - c.y);
  for (const u of sorted) drawUnit(ctx, u, sel0(b, u), time);
  for (const f of b.floaters) {
    const alpha = Math.max(0, 1 - f.t / 1.4);
    ctx.globalAlpha = alpha;
    text(ctx, f.text, BOARD_X + f.x * TILE + 40, BOARD_Y + f.y * TILE + 6 - f.t * 34, 21, f.color, 'center');
    ctx.globalAlpha = 1;
  }
  drawPanel(ctx, campaign, ui);
  if (b.banner && b.banner.t < 1.6) {
    ctx.globalAlpha = Math.min(1, (1.6 - b.banner.t) * 2);
    ctx.fillStyle = 'rgba(20,14,8,.82)'; rr(ctx, 220, 380, 420, 64, 14); ctx.fill();
    ctx.strokeStyle = '#e8b64c'; rr(ctx, 220, 380, 420, 64, 14); ctx.stroke();
    text(ctx, b.banner.text, 430, 412, 28, '#f2d492', 'center');
    ctx.globalAlpha = 1;
  }
  if (ui.help) drawHelp(ctx);
  if (b.over) drawEnd(ctx, campaign);
  ctx.restore();
}
function sel0(b, u) { return b.selectedId === u.id; }

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(12,9,6,.88)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#241c14'; rr(ctx, 290, 110, 700, 580, 18); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; rr(ctx, 290, 110, 700, 580, 18); ctx.stroke();
  text(ctx, 'How to Command', 640, 160, 36, '#f2d492', 'center');
  const lines = [
    'Click a hero, then a blue tile to move (1 AP).',
    'Red-ringed foes are in range: hover for the hit preview,',
    'click twice to attack (1 AP). Defenders may counter.',
    'Forest +25% cover · Ruins +15% · Hills +10% aim.',
    'Walls block sight. Archers cannot shoot point-blank.',
    'Each hero has 2 AP and an ability on a 3-turn cooldown.',
    'Keys: arrows move cursor · Enter select/confirm · Tab next hero',
    'A ability · W wait · E end turn · Esc cancel · H help',
    'Clear all three maps. Survivors and speed raise your score.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 225 + i * 42, 21, '#e8dcc0', 'center', 'normal'));
  text(ctx, 'Press H or click to close', 640, 640, 17, '#9a8a68', 'center');
}

function drawEnd(ctx, campaign) {
  const b = campaign.battle;
  ctx.fillStyle = 'rgba(12,9,6,.72)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#241c14'; rr(ctx, 340, 190, 600, 430, 20); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3; rr(ctx, 340, 190, 600, 430, 20); ctx.stroke();
  if (b.over === 'victory') {
    text(ctx, 'VICTORY', 640, 260, 54, '#ffd94a', 'center');
    text(ctx, '★'.repeat(b.stars || 1) + '☆'.repeat(3 - (b.stars || 1)), 640, 320, 44, '#ffd94a', 'center');
    text(ctx, b.map.name + ' cleared in ' + b.turn + ' turns', 640, 375, 22, '#e8dcc0', 'center', 'normal');
    text(ctx, 'Survivors ' + heroes(b).length + '/5 · Score ' + campaign.score, 640, 415, 22, '#cbbd9d', 'center', 'normal');
    const last = campaign.mapIndex >= 2;
    drawButton(ctx, { ...BUTTONS.next, label: last ? 'CAMPAIGN COMPLETE — PLAY AGAIN' : 'NEXT MAP →' }, true, true);
  } else {
    text(ctx, 'DEFEAT', 640, 270, 54, '#e0734a', 'center');
    text(ctx, 'The banner falls on ' + b.map.name, 640, 340, 22, '#e8dcc0', 'center', 'normal');
    text(ctx, 'Score ' + campaign.score + ' · Foes felled ' + campaign.kills, 640, 385, 22, '#cbbd9d', 'center', 'normal');
    drawButton(ctx, BUTTONS.restart, true, true);
  }
}

export function drawTitle(ctx, campaign, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#2b1d12'); grad.addColorStop(0.6, '#17120d'); grad.addColorStop(1, '#0d0a07');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  // ember particles + distant ruined skyline
  for (let i = 0; i < 70; i++) {
    const x = (hash(i, 3) % 1280), y = 800 - ((hash(i, 7) % 800) + time * (14 + (i % 5) * 6)) % 800;
    ctx.fillStyle = 'rgba(240,150,70,' + (0.25 + (i % 4) * 0.15) + ')';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#100c08';
  for (let i = 0; i < 12; i++) {
    const w = 90 + (hash(i, 11) % 70), h = 90 + (hash(i, 13) % 150);
    ctx.fillRect(i * 112 - 20, 800 - h, w, h);
  }
  text(ctx, '⚑', 640, 130, 64, '#e8b64c', 'center');
  text(ctx, 'ASHEN BANNER', 640, 215, 76, '#f2d492', 'center');
  text(ctx, 'A turn-based tactics campaign in three battles', 640, 272, 24, '#cbbd9d', 'center', 'normal');
  const cards = [
    ['Knight', 'Shield Wall', '#e8b64c'], ['Archer', 'Piercing Shot', '#7ec850'],
    ['Pyromancer', 'Ember Nova', '#f0734a'], ['Cleric', 'Mend', '#f2ead8'], ['Scout', 'Shadow Step', '#5ac8d8'],
  ];
  cards.forEach(([name, ab, color], i) => {
    const x = 190 + i * 184;
    ctx.fillStyle = 'rgba(36,28,20,.92)'; rr(ctx, x, 330, 164, 150, 14); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; rr(ctx, x, 330, 164, 150, 14); ctx.stroke();
    text(ctx, name, x + 82, 375, 21, color, 'center');
    text(ctx, '✦ ' + ab, x + 82, 415, 16, '#e8dcc0', 'center', 'normal');
  });
  text(ctx, 'Grid tactics · cover and high ground · damage previews · enemy AI · 3 maps', 640, 525, 19, '#a99a7c', 'center', 'normal');
  drawButton(ctx, BUTTONS.start, true, true);
  text(ctx, 'Mouse + keyboard · seed ' + campaign.seed + ' · H for help in battle', 640, 670, 16, '#77694e', 'center', 'normal');
}
export { terrainAt, TERRAIN };
