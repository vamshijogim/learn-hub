// "See it move": animated, tappable concept maps for the family learning apps (two tracks: grade 9 and first-year engineering).
// Writes concepts/index.json + concepts/<id>.json. A few new topics per run until the list is done. Public repo: nothing personal here.
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash', FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
const PER_RUN = +process.env.CONCEPTS_PER_RUN || 3;
let model = MODEL;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TRACKS = {
  g9: { who: 'a 9th-grade student who learns best through games, quests and building things (think block-building games); confidence first, tiny steps, celebrate each step',
    topics: [['Math', 'Solving two-step equations'], ['Math', 'Slope: rise over run'], ['Math', 'The Pythagorean theorem'], ['Math', 'Angles in a triangle add to 180'],
      ['Math', 'Order of operations'], ['Math', 'Graphing a straight line y = mx + b'], ['Math', 'Ratios and percentages'], ['Math', 'Area and perimeter'],
      ['Biology', 'Inside a cell'], ['Biology', 'Photosynthesis'], ['Biology', 'From DNA to protein'], ['Biology', 'Mitosis: how cells divide'],
      ['Biology', 'Food chains and energy flow'], ['Science', 'The water cycle'], ['Science', 'States of matter'], ['Science', 'How a simple circuit works']] },
  eng: { who: 'a high-school senior heading into engineering who likes manga and short 2-minute challenges; real engineering examples, numbers where they help',
    topics: [['Calculus', 'Derivative = slope at a point'], ['Calculus', 'Integral = adding up tiny pieces'], ['Calculus', 'The chain rule'], ['Physics', "Newton's three laws"],
      ['Electrical', "Ohm's law and a simple circuit"], ['Mechanics', 'Torque and levers'], ['Control', 'Feedback loops (thermostat, cruise control)'], ['Computing', 'Binary numbers and logic gates'],
      ['Materials', 'Stress and strain'], ['Physics', 'Energy conservation'], ['Computing', 'How an algorithm sorts a list'], ['Math', 'Vectors and adding forces'],
      ['Physics', 'Pressure and hydraulics'], ['Control', 'PID controller, step by step'], ['Computing', 'How the internet delivers a web page'], ['Math', 'Exponential growth and logarithms']] }
};

const DIR = 'concepts', IDX = `${DIR}/index.json`;
fs.mkdirSync(DIR, { recursive: true });
let idx = { items: [] }; try { idx = JSON.parse(fs.readFileSync(IDX, 'utf8')); } catch {}
if (!Array.isArray(idx.items)) idx.items = [];
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const have = new Set(idx.items.map(x => x.id));
/* A lesson goes live only when its own moving picture exists in scenes.js. */
let DRAWN = ''; try { DRAWN = fs.readFileSync('scenes.js', 'utf8'); } catch {}
const todo = [];
for (let k = 0; k < 16 && todo.length < PER_RUN; k++) for (const tr of Object.keys(TRACKS)) {
  const t = TRACKS[tr].topics[k]; if (!t) continue; const id = `${tr}-${slug(t[1])}`;
  if (!have.has(id) && DRAWN.includes(`S['${id}']`) && todo.length < PER_RUN) todo.push({ tr, subj: t[0], title: t[1], id });
}
if (!todo.length) { console.log('All concept maps are written.'); process.exit(0); }

const BAD = /\b(sex|porn|nude|naked|drug|weed|cannabis|cocaine|alcohol|beer|wine|vodka|drunk|vape|vaping|smok|cigar|gambl|casino|betting|gun|rifle|weapon|bomb|kill|suicide|self-harm|cutting|dating|kiss|hack|http|www\.)/i;
const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

async function aj(p) {
  const body = { contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 8000, responseMimeType: 'application/json' } };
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

const prompt = t => `Make an animated concept map that teaches "${t.title}" (${t.subj}) to ${TRACKS[t.tr].who}.
The learner taps through it step by step while a voice reads each step. The boxes light up in order, so order matters: follow how the idea actually flows (cause -> effect, input -> process -> output, or the steps you do).
Rules: every fact and number correct; plain words a 14-year-old understands; one concrete everyday example carried through all steps; teach like a great university lecturer: open with a real question, build one idea per step, and say WHY it is true, not only what to do; no game talk, no cheering, no exclamation marks; school-safe; no brands, no real people, no links.
Return ONLY JSON:
{"hook":"one curious opening line, max 120 chars",
 "nodes":[ 5 to 8 boxes: {"id":"a","label":"max 20 chars","sub":"tiny formula, number or example, max 24 chars","detail":"one or two plain sentences, max 170 chars"} ],
 "edges":[ ["a","b","max 2 words"] ... arrows between box ids, 4 to 12 ],
 "steps":[ 5 to 9 steps in teaching order: {"n":"box id","say":"what the voice says at this step, max 220 chars"} ],
 "quiz":[ exactly 3 items: ["question max 100 chars",["option","option","option"],index_of_correct_0_to_2,"one-line why, max 130 chars"] ],
 "tip":"one memory trick, max 110 chars"}`;

function check(t, e) {
  const nodes = (e.nodes || []).filter(x => x && x.id).slice(0, 8).map(x => ({ id: s(x.id, 8), label: s(x.label, 22), sub: s(x.sub, 26), detail: s(x.detail, 190) }));
  const ids = new Set(nodes.map(x => x.id));
  const edges = (e.edges || []).filter(x => Array.isArray(x) && ids.has(s(x[0], 8)) && ids.has(s(x[1], 8))).slice(0, 12).map(x => [s(x[0], 8), s(x[1], 8), s(x[2], 16)]);
  const steps = (e.steps || []).filter(x => x && ids.has(s(x.n, 8)) && s(x.say, 240)).slice(0, 9).map(x => ({ n: s(x.n, 8), say: s(x.say, 240) }));
  const quiz = (e.quiz || []).slice(0, 3).map(q => [s(q[0], 110), (q[1] || []).slice(0, 3).map(x => s(x, 70)), +q[2], s(q[3], 140)]);
  const out = { id: t.id, track: t.tr, subj: t.subj, title: t.title, hook: s(e.hook, 130), nodes, edges, steps, quiz, tip: s(e.tip, 120), date: new Date().toISOString().slice(0, 10) };
  const errs = [];
  if (nodes.length < 4 || nodes.some(n => !n.label)) errs.push('nodes');
  if (edges.length < 3) errs.push('edges');
  if (steps.length < 4) errs.push('steps');
  if (quiz.length !== 3 || quiz.some(q => !q[0] || q[1].length !== 3 || q[1].some(x => !x) || !Number.isInteger(q[2]) || q[2] < 0 || q[2] > 2)) errs.push('quiz');
  if (BAD.test(JSON.stringify(out))) errs.push('blocked words');
  return { out, errs };
}

for (const t of todo) {
  let c = null;
  for (let i = 0; i < 3 && !c; i++) {
    try { const { out, errs } = check(t, await aj(prompt(t))); if (errs.length) console.log(`${t.id} try ${i + 1} rejected: ${errs.join(', ')}`); else c = out; }
    catch (e) { console.log(`${t.id} try ${i + 1} failed: ${e.message}`); }
  }
  if (!c) continue;
  fs.writeFileSync(`${DIR}/${c.id}.json`, JSON.stringify(c, null, 1));
  idx.items.push({ id: c.id, track: c.track, subj: c.subj, title: c.title, date: c.date });
  console.log(`concept written: ${c.id}`);
}
idx.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(IDX, JSON.stringify(idx, null, 1));
