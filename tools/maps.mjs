// Flow maps for recorded episodes: for each script in audio/scripts, Gemini draws a 4-9 box flow map and tags
// every spoken line with the box it is about. The app lights up the boxes in time with the recording.
// Writes audio/maps/<id>.json = {title, nodes, edges, n:[box per line]} or, for multi-part episodes, parts:[[...],[...]].
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash', FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX = Number(process.env.MAPS_MAX || 40);
let model = MODEL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

async function aj(p) {
  const body = { contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 12000, responseMimeType: 'application/json' } };
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(180000) });
      if (r.ok) { const j = await r.json(); const t = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join(''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
      last = new Error(`HTTP ${r.status} [${model}]`);
      if ((r.status === 429 || r.status >= 500) && model !== FALLBACK) { console.log(`${model}: ${r.status}, switching to ${FALLBACK}`); model = FALLBACK; continue; }
    } catch (e) { last = e; }
    await sleep(5000 * (i + 1));
  }
  throw last;
}

function diagram(d) {
  const nodes = (d.nodes || []).filter(x => x && x.id).slice(0, 10).map(x => ({ id: s(x.id, 8), label: s(x.label, 24), sub: s(x.sub, 28), detail: s(x.detail, 190) }));
  const ids = new Set(nodes.map(x => x.id));
  const edges = (d.edges || []).filter(e => Array.isArray(e) && ids.has(s(e[0], 8)) && ids.has(s(e[1], 8))).slice(0, 16).map(e => [s(e[0], 8), s(e[1], 8), s(e[2], 18)]);
  return { nodes, edges, ids };
}
const tagsFor = (arr, n, ids, first) => { const out = []; for (let i = 0; i < n; i++) { const v = s(arr && arr[i], 8); out.push(ids.has(v) ? v : (out[i - 1] || first)); } return out; };

fs.mkdirSync('audio/maps', { recursive: true });
let made = 0;
for (const f of fs.readdirSync('audio/scripts').filter(f => f.endsWith('.json')).sort()) {
  if (made >= MAX) break;
  const out = 'audio/maps/' + f;
  if (fs.existsSync(out)) continue;
  let sc; try { sc = JSON.parse(fs.readFileSync('audio/scripts/' + f, 'utf8')); } catch { continue; }
  const groups = sc.parts && sc.parts.length ? sc.parts.map(p => p.lines || []) : [sc.lines || []];
  if (!groups.some(g => g.length)) continue;
  let k = 0; const numbered = groups.map((g, pi) => (groups.length > 1 ? `--- PART ${pi + 1}: ${sc.parts[pi].title || ''}\n` : '') + g.map(l => `${k++}. ${l.who}: ${s(l.text, 400)}`).join('\n')).join('\n');
  const prompt = `This is the script of a recorded SAP Order-to-Cash learning episode: "${sc.title}". A listener will watch an animated flow map while it plays.
Draw ONE flow map of what the episode teaches: 4 to 9 boxes in the order the conversation moves through them (process steps, decisions, cause -> effect, or the stages of an interview), each box {"id":"b1","label":"at most 22 characters","sub":"transaction code, table, number or key phrase, at most 26 characters","detail":"one plain sentence, at most 170 characters"}, and arrows ["from","to","at most 3 words"].
Then tag EVERY numbered line (0 to ${k - 1}) with the id of the box it is about, in order: "tags":["b1","b1","b2",...] with exactly ${k} entries.
Facts must match the script; correct SAP terms only.
Return ONLY JSON {"nodes":[],"edges":[],"tags":[]}.
SCRIPT:
${numbered}`;
  try {
    const d = await aj(prompt), g = diagram(d);
    if (g.nodes.length < 3) { console.log(`skip ${f}: map too small`); continue; }
    const all = tagsFor(d.tags, k, g.ids, g.nodes[0].id);
    const map = { title: s(sc.title, 90), nodes: g.nodes, edges: g.edges };
    if (groups.length > 1) { let o = 0; map.parts = groups.map(gr => { const t = all.slice(o, o + gr.length); o += gr.length; return t; }); } else map.n = all;
    fs.writeFileSync(out, JSON.stringify(map));
    made++; console.log(`map: ${f} (${g.nodes.length} boxes, ${k} lines) [${model}]`);
  } catch (e) { console.log(`skip ${f}: ${e.message}`); }
}
console.log(`${made} new maps`);
