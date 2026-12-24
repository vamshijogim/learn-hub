// Writes the lessons still missing for the class lists (lessons-src/todo.json), a few each night, with the free Gemini key.
// A lesson is saved only when every picture draws and moves, a second pass agrees with the facts, and no blocked word appears. Public repo: nothing personal.
import '../model_auto.js';
import fs from 'node:fs'; import vm from 'node:vm'; import { K, checkPicture } from './kit_check.mjs';
const KEY = process.env.GEMINI_API_KEY; if (!KEY) { console.log('No Gemini key. Nothing to do.'); process.exit(0); }
const MAX = +process.env.LESSONS_MAX || 24, STOP = Date.now() + 60000 * (+process.env.LESSONS_MIN || 40), BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS = (process.env.MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(','), GAP = +(process.env.GAP_MS ?? 7000), free = {}, N = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
const J = p => JSON.parse(fs.readFileSync(p, 'utf8')), todo = J('lessons-src/todo.json'), map = J('concepts/map.json'), ix = J('concepts/index.json');
const BAD = new RegExp(fs.readFileSync('concepts.js', 'utf8').match(/const BAD = \/(.*)\/i;/)[1], 'i');
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44).replace(/-$/, ''), s = (v, n) => String(v == null ? '' : v).replace(/[*_`#]/g, '').replace(/\s*[\u2014\u2013]\s*(?=[a-z])/g, ', ').replace(/\s+/g, ' ').trim().slice(0, n);
// Every model has its own free allowance. A busy one rests while the next answers; one whose day is used up is left alone until tomorrow.
class Spent extends Error {}
const REST = GAP ? 1000 : 1;
async function ask(p, temp) {
  let last = new Error('no answer');
  for (let i = 0; i < 9; i++) {
    const at = m => Math.max(free[m] || 0, Date.now()), left = MODELS.filter(m => free[m] !== Infinity); if (!left.length) throw new Spent('every free model is used up for today');
    const m = left.sort((a, b) => at(a) - at(b) || MODELS.indexOf(a) - MODELS.indexOf(b))[0]; if (at(m) > STOP) throw new Spent('time is up');
    await sleep(at(m) - Date.now() + GAP); const note = x => { const k = m + ' ' + x; N[k] = (N[k] || 0) + 1; };
    try {
      const r = await fetch(`${BASE}/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: p }] }], generationConfig: { temperature: temp, maxOutputTokens: 16000, responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(120000) });
      if (r.ok) { const j = await r.json(), t = (j.candidates?.[0]?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join(''); try { const o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); note('ok'); return o; } catch (e) { note('cut ' + (j.candidates?.[0]?.finishReason || '')); last = new Error('answer was cut'); continue; } }
      const b = await r.text(); note(r.status); last = new Error('HTTP ' + r.status);
      if (r.status === 429) free[m] = /PerDay/i.test(b) ? Infinity : Date.now() + Math.min(120, +((b.match(/retryDelay"\s*:\s*"(\d+)/) || [])[1] || 40) + 3) * REST;
      else free[m] = r.status >= 500 ? Date.now() + 45 * REST : Infinity;   // a retired or refused name is not tried again tonight
    } catch (e) { note('no answer'); last = e; free[m] = Date.now() + 30 * REST; }
  }
  throw last; }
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
const CLEAN = 'Write the way a good teacher talks. Never use: delve, leverage, seamless, robust, unlock, elevate, game-changer, tapestry, dive in, in conclusion. ';
const write = (subj, t, sap) => `${CLEAN}${sap ? 'Write one short spoken lesson for an experienced SAP consultant who now leads programs. Explain the business reason first, then how SAP S/4HANA handles it, then what goes wrong in real projects. Name a transaction code, app, table or customizing step only when you are certain of it.' : 'Write one short spoken lesson for a bright 17-year-old, taught the way a great university lecturer teaches a first class.'}
Subject: ${subj}. Lesson title: "${t}".
Rules: 5 or 6 steps, one idea each, in an order that builds. Open with a real question. Say WHY, not only what. One concrete example carried through. Plain words, short sentences, 25 to 45 words per step (max 260 characters). For languages: teach real words with their meaning and how to say them. For art and books: say what to look at and what it means. Every fact, date, number, translation and quote must be right; leave out anything you are not sure of. Respectful and suitable for a school. No cheering, no emojis in the text, no links, no names of websites, no markdown, no dashes between words. Each step has one picture that shows exactly that step.
${PICS}
Then 3 quiz questions that test understanding, each with 1 right and 2 believable wrong answers (max 60 characters each).
Return ONLY JSON in this shape: ${EX}`;
const review = c => `Check this school lesson as a strict professor of the subject. Look for a wrong fact, date, number, translation, formula or worked step, a quiz answer that is wrong or where a "wrong" option is also right, a picture that says something different from its step.
${JSON.stringify(c)}
Judge only what is really wrong. Style, missing detail and simplifying for a first class are fine and count as ok.
Return ONLY JSON {"ok":true} or {"ok":false,"why":"what is wrong and the correct version"}`;
// A lesson with a fault goes back to the AI together with its own text, so it repairs that fault and keeps the rest.
const mend = (subj, t, r, note) => `This is a short spoken lesson. Subject: ${subj}. Title: "${t}". It has these problems: ${note}
Correct exactly these problems and keep everything else word for word. When a fact is in doubt, replace that sentence with one you are certain of. Each step: 25 to 45 words, max 260 characters. 5 or 6 steps, 3 questions with 1 right and 2 clearly wrong answers.
${PICS}
The lesson: ${JSON.stringify(r)}
Return ONLY the whole corrected JSON in the same shape.`;
const WHY = [];
function build(k, subj, t, r) {
  const e = [], c = { id: (k === 'sap' ? 'sap-' : 'vc-' + k + '-') + slug(t), track: k === 'sap' ? 'sap' : 'cls', subj, title: t, hook: s(r.hook, 170), nodes: [], edges: [], steps: [], quiz: [], tip: s(r.tip, 150), date: new Date().toISOString().slice(0, 10) };
  if (!Array.isArray(r.steps) || r.steps.length < 4 || r.steps.length > 7) e.push('needs 5 or 6 steps'); if (!c.hook || !c.tip) e.push('hook or tip missing');
  (r.steps || []).forEach((x, i) => { const say = s(x.say, 400), id = 's' + (i + 1); if (say.length < 40 || say.length > 290) e.push(`step ${i + 1}: ${say.length} characters`); let b; try { b = checkPicture(x.v); if (!b && JSON.stringify(x.v[1]).length > 700) b = 'too much text'; if (!b && x.v[0] === 'eq' && x.v[1].l.some(q => String(q).length > 44)) b = 'line too long'; if (!b && x.v[0] === 'flow' && x.v[1].n.length > 5) b = 'more than 5 boxes'; } catch (q) { b = q.message; } if (b) e.push(`step ${i + 1} picture ${JSON.stringify(x.v && x.v[0])}: ${b}`);
    c.nodes.push({ id, label: s(x.label, 34), sub: '', detail: say }); if (i) c.edges.push(['s' + i, id, '']); c.steps.push({ n: id, say, v: x.v }); });
  (r.quiz || []).slice(0, 3).forEach((q, i) => { const O = (q.wrong || []).slice(0, 2).map(z => s(z, 80)); O.splice(i % 3, 0, s(q.right, 80)); if (O.length !== 3 || new Set(O.map(z => z.toLowerCase())).size < 3 || O.some(z => !z)) e.push(`question ${i + 1}: options`); c.quiz.push([s(q.q, 150), O, i % 3, s(q.why, 180)]); }); if (c.quiz.length < 3) e.push('needs 3 questions');
  if (new Set(c.steps.map(x => x.v && x.v[0])).size < 3) e.push('use at least 3 different picture types'); const b = JSON.stringify(c).match(BAD); if (b) e.push('do not use the word "' + b[0] + '"'); return [c, e]; }
// one lesson per subject in turn, so every class grows
const Q = []; for (let i = 0; i < 40; i++) for (const k in todo) { const t = todo[k].L[i]; if (t && !(map[k] || {})[t]) Q.push([k, todo[k].subj, t]); }
// every fourth lesson is one for Study Notes (SAP topics). They live in their own list, so the school apps never show them.
const SAP = J('lessons-src/sap.json'), sx0 = fs.existsSync('concepts/sap.json') ? J('concepts/sap.json') : { items: [] }, sx = { items: fs.readdirSync('concepts').filter(f => /^sap-.*\.json$/.test(f)).map(f => J('concepts/' + f)).map(c => ({ id: c.id, subj: c.subj, title: c.title, date: (sx0.items.find(x => x.id === c.id) || c).date })).sort((a, b) => a.date < b.date ? -1 : 1) }, have = new Set(sx.items.map(x => x.title)), SQ = []; for (let i = 0; i < 40; i++) for (const g of SAP.groups) if (g.L[i] && !have.has(g.L[i])) SQ.push(['sap', g.subj, g.L[i]]);
const MISS = Q.length, SMISS = SQ.length; { const A = Q.splice(0); while (A.length || SQ.length) { if (SQ.length) Q.push(SQ.shift()); Q.push(...A.splice(0, 3)); } }
let spent = '', smade = 0, made = 0, bad = 0, tries = 0; console.log('missing', Q.length);
async function one([k, subj, t]) { let note = '', r = null; for (let a = 0; a < 4; a++) { try { r = await ask(note && r ? mend(subj, t, r, note) : write(subj, t, k === 'sap'), note ? .2 : .5); const [c, e] = build(k, subj, t, r); if (e.length) { note = e.join('; '); continue; } const v = await ask(review({ title: c.title, hook: c.hook, steps: c.steps, quiz: c.quiz, tip: c.tip }), .1); if (v.ok !== true) { note = s(v.why, 500) || 'a fact is wrong'; continue; }
      fs.writeFileSync('concepts/' + c.id + '.json', JSON.stringify(c, null, 1)); if (k === 'sap') { sx.items.push({ id: c.id, subj, title: t, date: c.date }); fs.writeFileSync('concepts/sap.json', JSON.stringify(sx, null, 1)); smade++; made++; return console.log('made', c.id); } (map[k] = map[k] || {})[t] = c.id; ix.items = ix.items.filter(x => x.id !== c.id).concat({ id: c.id, track: c.track, subj, title: t, date: c.date }); fs.writeFileSync('concepts/map.json', JSON.stringify(map, null, 1)); fs.writeFileSync('concepts/index.json', JSON.stringify(ix, null, 1)); made++; return console.log('made', c.id); } catch (e) { if (e instanceof Spent) { spent = e.message; return; } tries++; return console.log('try again later:', t, e.message); } } bad++; WHY.push(t + ': ' + note.slice(0, 160)); console.log('left for next time:', t, '|', note.slice(0, 220)); }
while (Q.length && made < MAX && Date.now() < STOP && !spent && tries < 15) await one(Q.shift());
// A small public note (counts only), so anyone can see whether the last run really made something.
fs.writeFileSync('lessons-src/status.json', JSON.stringify({ day: new Date().toISOString().slice(0, 16) + 'Z', made, missing: MISS - (made - smade), sapMissing: SMISS - smade, rejected: bad, stopped: spent, answers: N, why: WHY.slice(0, 12) }, null, 1));
console.log('lessons made', made, 'not good enough', bad, spent, JSON.stringify(N));
