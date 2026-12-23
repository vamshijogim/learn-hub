// Writes the lessons still missing for the class lists (lessons-src/todo.json), a few each night, with the free Gemini key.
// A lesson is saved only when every picture draws and moves, a second pass agrees with the facts, and no blocked word appears. Public repo: nothing personal.
import fs from 'node:fs'; import vm from 'node:vm'; import { K, checkPicture } from './kit_check.mjs';
const KEY = process.env.GEMINI_API_KEY; if (!KEY) { console.log('No Gemini key. Nothing to do.'); process.exit(0); }
const MAX = +process.env.LESSONS_MAX || 24, STOP = Date.now() + 60000 * (+process.env.LESSONS_MIN || 40), BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
let model = process.env.MODEL || 'gemini-3.8-flash'; const FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite', sleep = ms => new Promise(r => setTimeout(r, ms));
const J = p => JSON.parse(fs.readFileSync(p, 'utf8')), todo = J('lessons-src/todo.json'), map = J('concepts/map.json'), ix = J('concepts/index.json');
const BAD = new RegExp(fs.readFileSync('concepts.js', 'utf8').match(/const BAD = \/(.*)\/i;/)[1], 'i');
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44).replace(/-$/, ''), s = (v, n) => String(v == null ? '' : v).replace(/[*_`#]/g, '').replace(/\s*[\u2014\u2013]\s*(?=[a-z])/g, ', ').replace(/\s+/g, ' ').trim().slice(0, n);
async function ask(p, temp) {
  let last; for (let i = 0; i < 4; i++) { try {
    const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { temperature: temp, maxOutputTokens: 9000, responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(150000) });
    if (r.ok) { const j = await r.json(), t = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join(''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
    last = new Error('HTTP ' + r.status); if ((r.status === 429 || r.status >= 500) && model !== FALLBACK) { console.log(model, r.status, 'switching to', FALLBACK); model = FALLBACK; continue; } } catch (e) { last = e; } await sleep(6000 * (i + 1)); } throw last; }
const PICS = `Pictures you can use, each as [type, options]. Use at least 3 different types. Labels short (max 22 characters unless said).
["graph",{"f":[["x^2","y = x²"]],"x":[0,4],"y":[0,8],"go":"x^2","xl":"time","yl":"m","t":"title"}] a real curve; formulas use x, + - * / ^ ( ), sqrt sin cos exp ln
["vec",{"a":[[3,0,"3 east"],[0,4,"4 north"]],"sum":"total 5"}] arrows tip to tail
["bars",{"d":[["label",12],["label",30]],"u":"%","t":"title"}] 2 to 6 true amounts
["flow",{"n":["cause","step","result"],"t":"title"}] 3 to 5 boxes in order
["ring",{"n":["stage","stage","stage"],"t":"title"}] 3 to 6 stages of a cycle
["time",{"e":[["1789","what happened"]],"t":"title"}] 3 to 5 dates or stages in order
["eq",{"l":["line 1","line 2","result"],"t":"title"}] 2 to 4 lines, worked maths or a sentence built up; max 34 characters each; add "plain":1 when it is not maths
["two",{"a":["Title","point","point"],"b":["Title","point","point"]}] compare two things
["dots",{"n":20,"on":6,"l":"caption"}] a share of a group
["dist",{"k":"normal","m":100,"s":15,"shade":[85,115],"l":"caption"}] bell curve
["tree",{"r":"start","b":[["","branch",[["","leaf"],["","leaf"]]],["","branch"]]}] branches
["words",{"e":"🌊","w":["short point","short point","short point"]}] one emoji with 2 to 4 points, for words, letters and sounds
["layers",{"n":[["top layer",1,"note"],["next",2,"note"]]}] layers from top to bottom
["mat",{"m":[[1,2],[3,4]],"l":"caption"}] a small table of numbers or letters
["move",{"k":"line|fall|proj|circle|incline|spring|pend|push|collide|wave","t":"title"}] a moving object, physics only`;
const EX = JSON.stringify({ hook: 'One question that makes you curious.', steps: [{ label: 'Short name', say: 'What the teacher says.', v: ['flow', { n: ['a', 'b', 'c'] }] }], quiz: [{ q: 'Question?', right: 'right answer', wrong: ['wrong', 'wrong'], why: 'one line reason' }], tip: 'The one line to remember.' });
const write = (subj, t) => `Write one short spoken lesson for a bright 17-year-old, taught the way a great university lecturer teaches a first class.
Subject: ${subj}. Lesson title: "${t}".
Rules: 5 or 6 steps, one idea each, in an order that builds. Open with a real question. Say WHY, not only what. One concrete example carried through. Plain words, short sentences, 25 to 45 words per step (max 260 characters). For languages: teach real words with their meaning and how to say them. For art and books: say what to look at and what it means. Every fact, date, number, translation and quote must be right; leave out anything you are not sure of. Respectful and suitable for a school. No cheering, no emojis in the text, no links, no names of websites, no markdown, no dashes between words. Each step has one picture that shows exactly that step.
${PICS}
Then 3 quiz questions that test understanding, each with 1 right and 2 believable wrong answers (max 60 characters each).
Return ONLY JSON in this shape: ${EX}`;
const review = c => `Check this school lesson as a strict professor of the subject. Look for a wrong fact, date, number, translation, formula or worked step, a quiz answer that is wrong or where a "wrong" option is also right, a picture that says something different from its step.
${JSON.stringify(c)}
Return ONLY JSON {"ok":true} or {"ok":false,"why":"what is wrong and the correct version"}`;
function build(k, subj, t, r) {
  const e = [], c = { id: 'vc-' + k + '-' + slug(t), track: 'cls', subj, title: t, hook: s(r.hook, 170), nodes: [], edges: [], steps: [], quiz: [], tip: s(r.tip, 150), date: new Date().toISOString().slice(0, 10) };
  if (!Array.isArray(r.steps) || r.steps.length < 4 || r.steps.length > 7) e.push('needs 5 or 6 steps'); if (!c.hook || !c.tip) e.push('hook or tip missing');
  (r.steps || []).forEach((x, i) => { const say = s(x.say, 400), id = 's' + (i + 1); if (say.length < 40 || say.length > 290) e.push(`step ${i + 1}: ${say.length} characters`); let b; try { b = checkPicture(x.v); if (!b && JSON.stringify(x.v[1]).length > 700) b = 'too much text'; if (!b && x.v[0] === 'eq' && x.v[1].l.some(q => String(q).length > 44)) b = 'line too long'; if (!b && x.v[0] === 'flow' && x.v[1].n.length > 5) b = 'more than 5 boxes'; } catch (q) { b = q.message; } if (b) e.push(`step ${i + 1} picture ${JSON.stringify(x.v && x.v[0])}: ${b}`);
    c.nodes.push({ id, label: s(x.label, 34), sub: '', detail: say }); if (i) c.edges.push(['s' + i, id, '']); c.steps.push({ n: id, say, v: x.v }); });
  (r.quiz || []).slice(0, 3).forEach((q, i) => { const O = (q.wrong || []).slice(0, 2).map(z => s(z, 80)); O.splice(i % 3, 0, s(q.right, 80)); if (O.length !== 3 || new Set(O.map(z => z.toLowerCase())).size < 3 || O.some(z => !z)) e.push(`question ${i + 1}: options`); c.quiz.push([s(q.q, 150), O, i % 3, s(q.why, 180)]); }); if (c.quiz.length < 3) e.push('needs 3 questions');
  if (new Set(c.steps.map(x => x.v && x.v[0])).size < 3) e.push('use at least 3 different picture types'); const b = JSON.stringify(c).match(BAD); if (b) e.push('do not use the word "' + b[0] + '"'); return [c, e]; }
// one lesson per subject in turn, so every class grows
const Q = []; for (let i = 0; i < 40; i++) for (const k in todo) { const t = todo[k].L[i]; if (t && !(map[k] || {})[t]) Q.push([k, todo[k].subj, t]); }
let made = 0, bad = 0, tries = 0; console.log('missing', Q.length);
async function one([k, subj, t]) { let note = ''; for (let a = 0; a < 3; a++) { try { const r = await ask(write(subj, t) + (note ? '\nYour last try had these problems, fix them: ' + note : ''), .5), [c, e] = build(k, subj, t, r); if (e.length) { note = e.join('; '); continue; } const v = await ask(review({ title: c.title, hook: c.hook, steps: c.steps, quiz: c.quiz, tip: c.tip }), .1); if (v.ok !== true) { note = s(v.why, 500) || 'a fact is wrong'; continue; }
      fs.writeFileSync('concepts/' + c.id + '.json', JSON.stringify(c, null, 1)); (map[k] = map[k] || {})[t] = c.id; ix.items = ix.items.filter(x => x.id !== c.id).concat({ id: c.id, track: c.track, subj, title: t, date: c.date }); fs.writeFileSync('concepts/map.json', JSON.stringify(map, null, 1)); fs.writeFileSync('concepts/index.json', JSON.stringify(ix, null, 1)); made++; return console.log('made', c.id); } catch (e) { note = 'the answer was not valid JSON'; tries++; if (/HTTP (4|5)/.test(e.message)) return console.log('stopped:', t, e.message); } } bad++; console.log('left for next time:', t, '|', note.slice(0, 220)); }
const go = async () => { while (Q.length && made < MAX && Date.now() < STOP && tries < 12) await one(Q.shift()); }; await Promise.all([go(), go(), go()]); console.log('lessons made', made, 'not good enough', bad);
