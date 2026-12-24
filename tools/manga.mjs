// Weekly manga lesson: "Hana's Engineering Files", one new episode each Sunday night.
// Writes manga/episodes.json; a family learning app on the same site reads it and checks it again.
// This repo is public: nothing personal goes here. Teen-safe content only (checked below).
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash', FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
let model = MODEL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isoWeek = d => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, '0')}`; };
const WEEK = isoWeek(new Date());
const FILE = 'manga/episodes.json';
fs.mkdirSync('manga', { recursive: true });
let db = { items: [] }; try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
if (!Array.isArray(db.items)) db.items = [];
if (db.items.some(e => e.week === WEEK) && !process.env.FORCE) { console.log(`manga episode already written for ${WEEK}`); process.exit(0); }

// Episode 1 (derivatives, a robot arm) lives in the app itself. The syllabus walks a first-year engineering path.
const TOPICS = ['limits: getting closer without arriving', 'integrals as adding up tiny pieces (area under a curve)', 'the chain rule', 'vectors and adding forces',
  'torque and levers', "Newton's second law (F = ma)", "Ohm's law (V = IR) and a simple circuit", 'energy conservation (a roller coaster)',
  'exponential growth and logarithms', 'probability with dice and testing', 'mean vs median (why averages mislead)', 'binary numbers and logic gates',
  'sorting algorithms (how a computer puts things in order)', 'the integral term in a controller (fixing steady error)', 'friction and why tires grip',
  'center of mass and balance', 'sine waves, frequency and resonance', 'matrices as moves (rotate and scale a picture)', 'units and unit conversion (the lost Mars probe)',
  'heat flow and insulation', 'pressure and hydraulics', 'stress and strain (why bridges bend before they break)', 'feedback loops in nature and machines', 'Big-O: why some programs get slow'];
const HABITS = ['start with a 2-minute first step', 'ask for help early, not the night before', 'plan backward from the deadline', 'sleep before the test beats cramming',
  'track progress so it feels real', 'email the professor or counselor with one clear question', 'recover from a bad grade with one fix, not a spiral', 'one focused 25-minute block, phone in another room',
  'small daily steps beat one giant push', 'finish an ugly first draft, then improve it', 'make the next step obvious (put it on the calendar)', 'teach it to someone to really learn it'];
const n = Math.max(1, ...db.items.map(e => +e.n || 0)) + 1;
const topic = TOPICS[(n - 2) % TOPICS.length], habit = HABITS[(n - 2) % HABITS.length];
const recent = db.items.slice(-8).map(e => `${e.title} (${e.topic})`).join('; ') || 'none yet';

const BAD = /\b(sex|porn|nude|naked|drug|weed|cannabis|cocaine|alcohol|beer|wine|vodka|drunk|vape|vaping|smok|cigar|gambl|casino|betting|gun|rifle|weapon|bomb|kill|suicide|self-harm|cutting|dating|kiss|hack|http|www\.)/i;
const CH = ['hana', 'kenji', 'mori'], EX = ['normal', 'happy', 'shock', 'think', 'determined'], BG = ['dots', 'speed', 'lab', 'plain'], POS = ['left', 'center', 'right'];

const prompt = `You write a short, fun, school-safe educational manga episode for a high-school senior who plans to study engineering. Series: "Hana's Engineering Files".
Cast: hana (curious engineering student, the hero), kenji (her teammate, funny, makes mistakes), mori (Professor Mori, calm robotics club mentor).
Episode ${n}. Topic to teach: ${topic}. Life habit to weave in at the end (not preachy, one line): ${habit}.
Earlier episodes (do not repeat their plots): ${recent}.
Story shape: a real engineering problem goes wrong in a funny or dramatic way, the concept explains why, the reader makes the key choice, the fix works, then a 3-question check.
Keep the math correct and concrete (real numbers where it helps). Plain words. No romance, no violence, no brands, no real people, no links. Teen-safe for school.
Return ONLY JSON in exactly this shape:
{"title":"3-6 words","topic":"2-5 words naming the concept",
 "panels":[ 5 to 7 panels before the choice. Each: {"bg":"lab|dots|plain|speed","chars":[["hana|kenji|mori","normal|happy|shock|think|determined","left|center|right"]] (0-2 chars, different positions),"say":[["hana|kenji|mori","speech, max 120 characters"]] (1-2 lines),"think":"optional inner thought, max 120 chars","sfx":"optional sound effect, max 14 chars","cap":"optional caption, max 50 chars","board":["optional whiteboard lines, max 3 lines of 26 chars, e.g. a formula"]} ],
 "choice":{"q":"the key decision, max 110 chars","opts":[ 2 or 3 options, EXACTLY ONE with ok true: {"t":"option, max 85 chars","ok":true|false,"res":{one panel showing what happens}} ]},
 "after":[ 2 to 3 panels: the fix works, Mori names the concept and a real-world use, then the habit line ],
 "quiz":[ exactly 3 items: ["question max 100 chars",["option","option","option"],index_of_correct_0_to_2,"one-line why, max 130 chars"] ],
 "rule":"Hana's rule tying the concept to the habit, max 100 chars",
 "teach":"one sentence the reader could send to a parent explaining the concept, max 200 chars"}`;

async function aj(p) {
  const body = { contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { temperature: 0.8, maxOutputTokens: 12000, responseMimeType: 'application/json' } };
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

const s = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
function panel(p) {
  if (!p || typeof p !== 'object') return null;
  const used = new Set();
  const chars = (Array.isArray(p.chars) ? p.chars : []).filter(c => Array.isArray(c) && CH.includes(c[0])).slice(0, 2)
    .map(c => [c[0], EX.includes(c[1]) ? c[1] : 'normal', POS.includes(c[2]) ? c[2] : 'center']).filter(c => !used.has(c[2]) && used.add(c[2]));
  const say = (Array.isArray(p.say) ? p.say : []).filter(x => Array.isArray(x) && CH.includes(x[0]) && s(x[1], 140)).slice(0, 2).map(x => [x[0], s(x[1], 140)]);
  const o = { bg: BG.includes(p.bg) ? p.bg : 'plain', chars, say };
  if (p.think) o.think = s(p.think, 140); if (p.sfx) o.sfx = s(p.sfx, 18); if (p.cap) o.cap = s(p.cap, 60);
  if (Array.isArray(p.board) && p.board.length) o.board = p.board.slice(0, 3).map(l => s(l, 30)).filter(Boolean);
  return say.length || o.think || o.board ? o : null;
}
function check(e) {
  const out = { n, week: WEEK, date: new Date().toISOString().slice(0, 10), title: s(e.title, 60), topic: s(e.topic, 40) };
  out.panels = (e.panels || []).map(panel).filter(Boolean).slice(0, 8);
  out.after = (e.after || []).map(panel).filter(Boolean).slice(0, 4);
  const opts = (e.choice?.opts || []).slice(0, 3).map(o => ({ t: s(o.t, 90), ok: o.ok === true, res: panel(o.res) }));
  out.choice = { q: s(e.choice?.q, 120), opts };
  out.quiz = (e.quiz || []).slice(0, 3).map(q => [s(q[0], 110), (q[1] || []).slice(0, 3).map(x => s(x, 70)), +q[2], s(q[3], 140)]);
  out.rule = s(e.rule, 110); out.teach = s(e.teach, 220);
  const errs = [];
  if (!out.title || !out.topic) errs.push('title/topic');
  if (out.panels.length < 4) errs.push('panels');
  if (out.after.length < 1) errs.push('after');
  if (!out.choice.q || opts.length < 2 || opts.filter(o => o.ok).length !== 1 || opts.some(o => !o.t || !o.res)) errs.push('choice');
  if (out.quiz.length !== 3 || out.quiz.some(q => !q[0] || q[1].length !== 3 || q[1].some(x => !x) || !(q[2] >= 0 && q[2] < 3) || !Number.isInteger(q[2]))) errs.push('quiz');
  if (!out.rule) errs.push('rule');
  if (BAD.test(JSON.stringify(out))) errs.push('blocked words');
  return { out, errs };
}

let ep = null;
for (let i = 0; i < 3 && !ep; i++) {
  try { const { out, errs } = check(await aj(prompt)); if (errs.length) console.log(`try ${i + 1} rejected: ${errs.join(', ')}`); else ep = out; }
  catch (e) { console.log(`try ${i + 1} failed: ${e.message}`); }
}
if (!ep) { console.log('No safe episode this week; the app keeps the earlier ones.'); process.exit(0); }
db.items.push(ep); db.items = db.items.slice(-60); db.updated = ep.date;
fs.writeFileSync(FILE, JSON.stringify(db, null, 1));
console.log(`Episode ${n} written: ${ep.title} (${ep.topic})`);
