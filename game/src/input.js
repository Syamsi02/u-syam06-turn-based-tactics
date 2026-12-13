// Mouse and keyboard input, translated to board tiles and commands.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}
export function tileAtPoint(p) {
  const x = Math.floor((p.x - BOARD_X) / TILE);
  const y = Math.floor((p.y - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}
export function inButton(p, btn) {
  return p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h;
}
export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (e) => handlers.onHover(canvasPoint(canvas, e)));
  canvas.addEventListener('click', (e) => handlers.onClick(canvasPoint(canvas, e)));
  window.addEventListener('keydown', (e) => {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Tab', ' '];
    if (keys.includes(e.key)) e.preventDefault();
    handlers.onKey(e.key);
  });
}
