// Weekly internship and program hunt (Mondays). Finds open or upcoming programs with Google Search grounding,
// keeps only safe, reachable official pages, and drafts a short outreach note. It never applies to anything.
// Writes internships/index.json. Public repo: nothing personal here.
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODELS = [process.env.MODEL || 'gemini-3.8-flash', process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite'];
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
const OUT = 'internships/index.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);

const TRACKS = {
  hs: { label: 'High school', who: 'US high school students (grades 9-12)',
    want: 'free or low-cost summer STEM programs, research programs, volunteer and paid internships, coding and engineering camps, and competitions run by universities, government labs, museums and well-known companies' },
  eng: { label: 'Engineering, first year', who: 'first- and second-year US undergraduate engineering and computer science students',
    want: 'freshman/sophomore internships (for example explore-style programs), summer research (REU), co-ops, and early-career programs at universities, government labs and well-known companies' },
};

// Teen-safe: official pages only. Education, government and non-profit sites, plus large well-known employers.
const OK_TLD = /\.(edu|gov|mil|org|ac\.uk)$/i;
const OK_DOM = ['google.com', 'microsoft.com', 'apple.com', 'amazon.jobs', 'amazon.com', 'ibm.com', 'intel.com', 'nvidia.com', 'meta.com', 'metacareers.com', 'nasa.gov',
  'lockheedmartin.com', 'boeing.com', 'spacex.com', 'ti.com', 'dell.com', 'jnj.com', 'pfizer.com', 'exxonmobil.com', 'chevron.com', 'shell.com', 'ge.com', 'gehealthcare.com', 'siemens.com',
  'cisco.com', 'oracle.com', 'salesforce.com', 'adobe.com', 'qualcomm.com', 'amd.com', 'hp.com', 'jpmorganchase.com', 'goldmansachs.com', 'deloitte.com', 'accenture.com', 'sap.com',
  'workday.com', 'myworkdayjobs.com', 'greenhouse.io', 'lever.co', 'smithsonianmag.com', 'collegeboard.org', 'khanacademy.org', 'github.com', 'codepath.org', 'ieee.org'];
const BAD = /\b(sex|porn|nude|onlyfans|escort|casino|gambl|betting|crypto|forex|mlm|drugs?|cannabis|vape|alcohol|firearm|weapon|dating|pay to apply|application fee)\b/i;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
const safeHost = h => !!h && (OK_TLD.test(h) || OK_DOM.some(d => h === d || h.endsWith('.' + d)));
const t = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\s+/g, ' ').trim().slice(0, n);

async function gem(prompt) {
  for (const search of [true, false]) for (const m of MODELS) for (let k = 0; k < 2; k++) {
    try {
      const r = await fetch(`${BASE}/${m}:generateContent?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(120000),
        body: JSON.stringify(Object.assign({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 } }, search ? { tools: [{ google_search: {} }] } : {})) });
      if (!r.ok) { console.log('gemini http', r.status, m, search ? 'search' : 'plain', (await r.text()).slice(0, 200).replace(/\s+/g, ' ')); if (r.status === 429 || r.status >= 500) await sleep(8000); else break; continue; }
      const j = await r.json(); const c = j.candidates && j.candidates[0];
      const text = ((c && c.content && c.content.parts) || []).map(p => p.text || '').join('');
      const src = ((c && c.groundingMetadata && c.groundingMetadata.groundingChunks) || []).map(g => g.web && g.web.title).filter(Boolean).map(s => s.toLowerCase().replace(/^www\./, ''));
      const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text), body = (fence ? fence[1] : text).trim();
      const a0 = body.search(/[\[{]/), close = body[a0] === '[' ? ']' : '}';
      let o = JSON.parse(body.slice(a0, body.lastIndexOf(close) + 1));
      if (Array.isArray(o)) o = { items: o };
      else if (!Array.isArray(o.items)) { const k = Object.keys(o).find(k => Array.isArray(o[k])); o = { items: k ? o[k] : [] }; }
      if (!o.items.length) { console.log('empty reply', m, text.slice(0, 300).replace(/\s+/g, ' ')); continue; }
      return { o, src };
    } catch (e) { console.log('gemini', m, String(e).slice(0, 120)); await sleep(4000); }
  }
  return { o: null, src: [] };
}
async function reachable(u) {
  try { const r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (learn-hub link check)' } });
    return r.status < 400 || r.status === 403; } catch { return false; }
}

const prev = (() => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { return { tracks: {} }; } })();
const have = Object.values(prev.tracks || {}).reduce((n, x) => n + ((x && x.items) || []).length, 0);
const fresh = prev.updated && (Date.now() - Date.parse(prev.updated)) < 6 * 864e5;
if (!process.env.FORCE && new Date().getUTCDay() !== 1 && have && fresh) { console.log('Not due: list has', have, 'items from', prev.updated); process.exit(0); }
const out = { updated: today, note: 'Found by a weekly search. Check every detail on the official page before applying. Nothing is applied for you.', tracks: {} };
for (const [id, T] of Object.entries(TRACKS)) {
  const { o, src } = await gem(`Today is ${today}. Using Google Search, find 10 real, currently open or upcoming (deadline after today, or opening in the next 4 months) ${T.want} for ${T.who}. Prefer free or paid programs; skip anything that charges more than a small fee. Use only the official program page as the url (not news, blogs, aggregators or social media).
Return ONLY JSON: {"items":[{"title":"program name","org":"who runs it","url":"official page","deadline":"YYYY-MM-DD or 'rolling' or 'opens <month>'","when":"program dates","where":"city/state or Remote","cost":"Free | Paid stipend $X | Fee $X","eligibility":"one short line","why":"one sentence on why it is worth it","steps":["3 short steps to apply"],"note":"a 3-sentence polite outreach or interest email a student could adapt, with [Your name] and [School] placeholders"}]}`);
  const seen = new Set(); const items = [];
  for (const x of (o && Array.isArray(o.items) ? o.items : [])) {
    const url = t(x && x.url, 400), h = host(url), title = t(x.title, 140);
    if (!title || !/^https:\/\//.test(url) || !safeHost(h) || seen.has(url)) { console.log('drop (domain)', h); continue; }
    const blob = JSON.stringify(x); if (BAD.test(blob)) { console.log('drop (words)', title); continue; }
    if (!(await reachable(url))) { console.log('drop (dead link)', url); continue; }
    seen.add(url);
    items.push({ title, org: t(x.org, 100), url, host: h, grounded: src.some(s => h === s || h.endsWith('.' + s) || s.endsWith('.' + h)), deadline: t(x.deadline, 40), when: t(x.when, 80), where: t(x.where, 80),
      cost: t(x.cost, 60), eligibility: t(x.eligibility, 200), why: t(x.why, 260), steps: (Array.isArray(x.steps) ? x.steps : []).map(s => t(s, 200)).filter(Boolean).slice(0, 5), note: t(x.note, 700), found: today });
  }
  const old = ((prev.tracks || {})[id] || {}).items || [];
  const keep = old.filter(x => !items.some(y => y.url === x.url) && !(/^\d{4}-\d\d-\d\d$/.test(x.deadline) && x.deadline < today)).slice(0, 10);
  out.tracks[id] = { label: T.label, items: items.concat(keep).slice(0, 16) };
  console.log(id, 'new', items.length, 'kept', keep.length);
}
fs.mkdirSync('internships', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('wrote', OUT);
