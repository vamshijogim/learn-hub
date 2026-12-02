// Drive-mode validation + demo recording with the REAL Gemini key.
// Phone-sized browser, real AI calls, speech produced with espeak-ng so the recording has sound,
// spoken answers simulated. Output: demo/drive-demo.mp4 and demo/drive-demo.md.
import { chromium, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const KEY = process.env.GEMINI_API_KEY || '';
if (!KEY) { console.log('RESULT: GEMINI_API_KEY secret is not set.'); process.exit(0); }
const OUT = 'demo', TMP = 'demo_tmp';
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP + '/wav', { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'text/plain' }); r.end(d); } }); }).listen(8812);

const RATE = 22050, spoken = [], steps = [];
let t0 = 0, n = 0;
function tts(text, role) {
  const f = `${TMP}/wav/${String(++n).padStart(4, '0')}.wav`;
  execFileSync('espeak-ng', ['-v', role === 'b' ? 'en-us+f3' : 'en-us', '-s', '165', '-w', f, text]);
  const buf = fs.readFileSync(f); const di = buf.indexOf('data');
  const samples = buf.readUInt32LE(di + 4) / 2;
  spoken.push({ at: Date.now() - t0, file: f, pcm: buf.subarray(di + 8, di + 8 + samples * 2), role, text });
  return Math.round(samples / RATE * 1000) + 120;
}
const log = (ok, name, info) => { const line = `${ok ? 'PASS' : 'FAIL'} | ${name} | ${String(info).replace(/\s+/g, ' ').slice(0, 260)}`; steps.push(line); console.log('STEP | ' + line); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['Pixel 7'], recordVideo: { dir: TMP, size: { width: 412, height: 915 } } });
await ctx.exposeFunction('__tts', (t, r) => tts(t, r));
await ctx.addInitScript(([key]) => {
  localStorage.setItem('sc_key', key); window.__fcBgMs = 1e9; window.__heard = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  const cap = () => { let c = document.getElementById('__cap'); if (!c) { c = document.createElement('div'); c.id = '__cap'; c.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:999;background:rgba(20,22,31,.92);color:#fff;font:600 15px/1.35 system-ui;padding:10px 12px;border-radius:12px;display:none'; document.body.appendChild(c); } return c; };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() { this._c = (this._c || 0) + 1; }, speak(u) { const c = this._c, role = u.pitch > 1 ? 'b' : 'a'; const el = cap(); el.style.display = 'block'; el.textContent = '🔊 ' + u.text; window.__tts(u.text, role).then(ms => setTimeout(() => { if (this._c === c && u.onend) u.onend(); }, ms)); } } });
  window.SpeechRecognition = class { start() { setTimeout(() => { const t = window.__heard.shift(); const el = cap(); if (t) { el.style.display = 'block'; el.textContent = '🎙 You: ' + t; this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: true })] }); } setTimeout(() => this.onend && this.onend(), 1500); }, 1200); } stop() {} };
}, [KEY]);
const page = await ctx.newPage(); t0 = Date.now();
page.on('pageerror', e => log(false, 'page error', e.message));
await page.goto('http://127.0.0.1:8812/index.html');
const said = () => spoken.map(s => s.text).join(' ');
const waitSaid = (re, ms) => new Promise((res, rej) => { const s = Date.now(), iv = setInterval(() => { if (re.test(said())) { clearInterval(iv); res(); } else if (Date.now() - s > ms) { clearInterval(iv); rej(new Error('timed out waiting for ' + re)); } }, 500); });

try { // 1. career episode, real AI
  await page.click('nav [data-t="drive"]'); await page.waitForTimeout(1500);
  const s0 = spoken.length;
  await page.click('[data-a="epMake"][data-t^="Salary negotiation, word for word"]');
  await page.waitForFunction(() => SC.S.lib.some(x => x.kind === 'episode'), null, { timeout: 200000 });
  const ep = await page.evaluate(() => { const e = SC.S.lib.find(x => x.kind === 'episode'); return { title: e.title, seg: e.data.segments.length, scripts: (e.data.scripts || []).length, roleplay: (e.data.roleplay || []).length }; });
  await new Promise(r => setTimeout(r, 75000));
  log(spoken.length - s0 > 8, 'Career episode written and played', `${ep.title}: ${ep.seg} segments, ${ep.scripts} scripts, ${ep.roleplay}-line roleplay; ${spoken.length - s0} lines spoken in the first 75 s`);
  await page.click('[data-a="drvStop"]');
} catch (e) { log(false, 'Career episode', e.message); }
try { // 2. answer out loud, graded by real AI
  await page.evaluate(() => { window.__heard = ['I would first check the credit exposure in the credit management cockpit, then look at the blocked order list, release the orders that are within risk tolerance and agree a temporary limit increase with finance for the key account. Done.']; });
  const s0 = spoken.length;
  await page.click('[data-a="drvList"][data-k="qanswer"]');
  await waitSaid(/You scored \d+ out of 10/, 200000); await new Promise(r => setTimeout(r, 15000));
  log(true, 'Answer out loud, coached by voice', spoken.slice(s0).map(s => s.text).filter(t => /scored|missing|strong answer/i.test(t)).join(' ').slice(0, 260));
  await page.click('[data-a="drvStop"]');
} catch (e) { log(false, 'Answer out loud', e.message); }
try { // 3. voice conversation with the mentor
  await page.evaluate(() => { window.__heard = ['Which new technologies should I learn next to grow from SAP order to cash consultant into an architect role?', 'stop']; });
  const s0 = spoken.length;
  await page.click('[data-a="drvList"][data-k="talk"]');
  await waitSaid(/Talk soon/, 200000);
  log(true, 'Talk to my mentor (voice conversation)', 'Mentor said: ' + spoken.slice(s0).filter(s => s.role === 'b').map(s => s.text).join(' ').slice(0, 240));
} catch (e) { log(false, 'Talk to my mentor', e.message); }
try { // 4. playlists build from real content
  const counts = await page.evaluate(async () => { const o = {}; for (const k of ['career', 'sop', 'qlisten', 'panel', 'mix']) o[k] = (await driveTracks(k)).length; return o; });
  log(counts.sop > 0 && counts.qlisten > 0, 'Playlists build from your library', JSON.stringify(counts));
} catch (e) { log(false, 'Playlists', e.message); }

const vid = await page.video().path(); await ctx.close(); await browser.close(); srv.close();
const dur = Math.max(...spoken.map(s => s.at + s.pcm.length / 2 / RATE * 1000)) + 2000;
const total = Math.ceil(dur / 1000 * RATE), pcm = Buffer.alloc(total * 2);
for (const s of spoken) { const off = Math.floor(s.at / 1000 * RATE) * 2; s.pcm.copy(pcm, off, 0, Math.min(s.pcm.length, pcm.length - off)); }
const hdr = Buffer.alloc(44); hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(RATE, 24); hdr.writeUInt32LE(RATE * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(TMP + '/audio.wav', Buffer.concat([hdr, pcm]));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-i', TMP + '/audio.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-shortest', OUT + '/drive-demo.mp4']);
const md = ['# Drive mode — validation run with the real key', '', 'Run: ' + new Date().toISOString(), '', '## Results', ...steps.map(s => '- ' + s), '', '## Everything that was spoken', '', ...spoken.map(s => `- ${(s.at / 1000).toFixed(1)}s ${s.role === 'b' ? '(voice 2)' : '(voice 1)'} ${s.text}`)];
fs.writeFileSync(OUT + '/drive-demo.md', md.join('\n'));
fs.rmSync(TMP, { recursive: true, force: true });
console.log('SUMMARY | ' + steps.filter(s => s.startsWith('PASS')).length + ' passed, ' + steps.filter(s => s.startsWith('FAIL')).length + ' failed | video ' + Math.round(fs.statSync(OUT + '/drive-demo.mp4').size / 1024) + ' KB');
