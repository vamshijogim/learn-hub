// Writes podcast scripts (two people talking naturally) for career topics and for each SOP family's
// interview questions. tools/tts.py then renders them with Piper neural voices into audio/*.mp3.
// Generic content only: this repo is public, so nothing personal goes here.
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash';
const FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX_EP = Number(process.env.MAX_EPISODES || 3);
let model = MODEL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
const today = () => new Date().toISOString().slice(0, 10);
fs.mkdirSync('audio/scripts', { recursive: true });

async function aj(prompt) {
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 16000, responseMimeType: 'application/json' } };
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(180000) });
      if (r.ok) {
        const j = await r.json();
        const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
        const s = t.indexOf('{'), e = t.lastIndexOf('}');
        return JSON.parse(t.slice(s, e + 1));
      }
      last = new Error(`HTTP ${r.status} [${model}]: ${(await r.text()).slice(0, 200)}`);
      if ((r.status === 429 || r.status >= 500) && model !== FALLBACK) { console.log(`${model}: ${r.status}, switching to ${FALLBACK}`); model = FALLBACK; continue; }
    } catch (e) { last = e; if (model !== FALLBACK && i >= 1) model = FALLBACK; }
    await sleep(4000 * (i + 1));
  }
  throw last;
}

const EAR = `Write for the EAR: natural spoken English with contractions, short sentences, small reactions ("right", "exactly", "okay, so"), the occasional question back. No lists, bullets, symbols, markdown, URLs or tables. Spell out abbreviations the first time ("Available to Promise, A T P"). Say transaction codes letter by letter with spaces ("V A zero one"). Never invent salary figures, percentages or market rates; explain how to find current numbers instead. Never promise outcomes.`;

const html = fs.readFileSync('index.html', 'utf8');
const career = (() => { const m = html.match(/const CAREER=(\[[\s\S]*?\n\]);/); return m ? new Function('return ' + m[1])() : []; })();

function careerPrompt(group, topic) {
  return `You are writing an 8 to 10 minute two-person audio podcast for an experienced SAP Order-to-Cash consultant who wants to grow into lead, solution architect, Director and VP roles. They listen while driving or at the gym.
Topic: "${topic}" (${group}).
Speakers: "host" (Maya, curious, asks what the listener would ask, pushes back) and "coach" (Daniel, a former SAP practice director who has hired and promoted many consultants). They talk like real people, not a lecture. Include: why it matters, the mistakes people make, the exact words to say (Daniel says them as he would in the room), a short role-play where Maya plays the other side (recruiter, manager, interviewer or executive) and Daniel answers, then a recap and one thing to do this week.
${EAR}
Return ONLY JSON: {"title":"short episode title","lines":[{"who":"host|coach","text":"one turn, 1-5 sentences"}]}. 45 to 70 lines, 1300 to 1700 words in total.`;
}

function familyPrompt(fam, data) {
  const panel = data.panel || {}, prac = data.practice || {}, v = data.variants || {};
  const ctx = JSON.stringify({ family: v.family_title || fam, summary: v.summary, why: panel.otc_impact, panel_qa: (panel.panel_qa || []).slice(0, 5), issues: (prac.production_issues || []).slice(0, 2).map(x => ({ title: x.title, symptom: x.symptom, how_to_find: x.how_to_find, fix: x.fix || x.resolution })) }).slice(0, 12000);
  return `You are writing a 10 minute audio mock interview for an SAP Order-to-Cash lead, on the process family below. They listen while driving and answer out loud.
Speakers: "interviewer" (Maya, a sharp hiring manager), "candidate" (Daniel, a strong senior consultant giving model answers) and "coach" (short notes on why the answer worked).
Structure: Maya opens in one or two sentences. Then 5 or 6 questions taken from the material, mixing business, configuration and a production issue. For each: Maya asks; then a line {"who":"pause","text":""} so the listener answers out loud; then Daniel's model answer, spoken, 4 to 7 sentences, naming the real configuration objects, transactions or Fiori apps and the business result; sometimes Maya asks one follow-up and Daniel answers it; then the coach gives one line on what made it strong. End with the coach summarising the three things to remember.
Use only facts in the material; if something is not in it, keep it general rather than inventing a transaction code.
${EAR}
MATERIAL: ${ctx}
Return ONLY JSON: {"title":"Mock interview: <family>","lines":[{"who":"interviewer|candidate|coach|pause","text":""}]}.`;
}

let index = { items: [] };
try { index = JSON.parse(fs.readFileSync('audio/index.json', 'utf8')); } catch {}
const have = new Set([...index.items.map(x => x.id), ...fs.readdirSync('audio/scripts').map(f => f.replace(/\.json$/, ''))]);

const jobs = [];
const fams = (() => { try { return JSON.parse(fs.readFileSync('library/sop2/index.json', 'utf8')).families || {}; } catch { return {}; } })();
const famList = Object.entries(fams);
for (let i = 0; i < Math.max(career.length, famList.length); i++) {
  if (career[i]) { const [g, t] = career[i]; jobs.push({ id: 'career-' + slug(t), group: g, kind: 'career', make: () => careerPrompt(g, t) }); }
  if (famList[i]) {
    const [fam, f] = famList[i];
    jobs.push({ id: 'interview-' + slug(fam), group: 'Interview', kind: 'interview', make: () => {
      const d = JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8')), k = Object.keys(d);
      const pick = t => d[k.find(x => x.startsWith(`g1|${t}|`)) || ''];
      return familyPrompt(f.name || fam, { panel: pick('panel'), practice: pick('practice'), variants: pick('variants') });
    }, need: () => { try { return Object.keys(JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8'))).some(x => x.includes('|panel|')); } catch { return false; } } });
  }
}

let made = 0;
for (const j of jobs) {
  if (made >= MAX_EP) break;
  if (have.has(j.id) || (j.need && !j.need())) continue;
  try {
    const d = await aj(j.make());
    const lines = (d.lines || []).filter(l => l && (l.who === 'pause' || String(l.text || '').trim()));
    if (lines.length < 10) throw new Error('script too short: ' + lines.length);
    fs.writeFileSync(`audio/scripts/${j.id}.json`, JSON.stringify({ id: j.id, title: d.title || j.id, group: j.group, kind: j.kind, created: today(), lines }, null, 1));
    console.log(`script: ${j.id} (${lines.length} lines) [${model}]`);
    made++;
  } catch (e) { console.log(`skip ${j.id}: ${e.message}`); }
}
console.log(`${made} new scripts; ${jobs.length - have.size - made} topics left.`);
