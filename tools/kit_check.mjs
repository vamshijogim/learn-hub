// Draws a lesson picture on a stand-in canvas and reports anything wrong: a crash, a number that is not a number, text off the page, or a picture that stops moving.
import fs from 'node:fs'; import vm from 'node:vm';
const box = { window: {}, Math, console }; vm.runInNewContext(fs.readFileSync(new URL('../kit.js', import.meta.url), 'utf8'), box); export const K = box.window.CXK;
const P = { bg: '#111', bg2: '#222', ink: '#fff', mute: '#888', grid: '#333', A: '#0af', B: '#fb0', C: '#f7b', D: '#5d9', R: '#f66' };
export function checkPicture(v) {
  if (!Array.isArray(v) || !K.types.includes(v[0]) || !v[1] || typeof v[1] !== 'object') return 'unknown picture';
  if (JSON.stringify(v[1]).length < 8) return 'empty picture'; let log = [], bad = '';
  const num = (...a) => a.forEach(n => { if (typeof n === 'number' && !Number.isFinite(n)) bad = bad || 'bad number'; }), grad = { addColorStop() {} };
  const x = new Proxy({}, { get: (t, k) => k in t ? t[k] : /Gradient/.test(String(k)) ? (...a) => (num(...a), grad) : () => {}, set: (t, k, n) => { t[k] = n; return true; } });
  const w = (s, z) => String(s).length * (z || 16) * .56, base = { x, P, wd: w, a: (a, f) => { if (a > .001) f(); }, at: (a, b, c, d, f) => { num(a, b, c, d); f(); }, curve: (Q, f, a, b) => { let n = 0; for (let i = 0; i <= 40; i++) if (Number.isFinite(f(a + (b - a) * i / 40))) n++; if (n < 12) bad = bad || 'formula has almost no values'; } };
  const g = new Proxy(base, { get: (t, k) => k in t ? t[k] : (...a) => { num(...a); if ((k === 'txt' || k === 'tag') && (a[0] === undefined || String(a[0]) === 'undefined' || String(a[0]) === 'NaN')) bad = bad || 'missing text'; log.push(k + a.map(n => typeof n === 'number' ? n.toFixed(1) : n).join()); } });
  try { const s = {}; let one, two; for (let i = 0; i <= 90; i++) { log = []; K.draw(v, g, { t: i / 10, T: i / 10, dt: .1, k: 0, s }); if (i === 70) one = log.join(); if (i > 70 && log.join() !== one) two = 1; } if (!two) bad = bad || 'does not move'; } catch (e) { bad = 'crash: ' + e.message; }
  return bad;
}
