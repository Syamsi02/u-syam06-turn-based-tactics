// Tiny WebAudio cues, created on first user gesture. No audio files.
let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const c = ensure();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}
export const sfx = {
  select: () => tone(620, 0.07, 'triangle', 0.05),
  move: () => tone(300, 0.12, 'sine', 0.05, 420),
  hit: () => tone(180, 0.16, 'square', 0.06, 90),
  miss: () => tone(900, 0.14, 'sine', 0.04, 500),
  heal: () => tone(520, 0.25, 'sine', 0.05, 780),
  nova: () => tone(120, 0.4, 'sawtooth', 0.07, 40),
  turn: () => tone(440, 0.15, 'triangle', 0.05, 660),
  win: () => { tone(523, 0.2, 'triangle', 0.06); setTimeout(() => tone(784, 0.3, 'triangle', 0.06), 160); },
};
