// Weekly mentor plan: the path from senior SAP Order-to-Cash SME to VP, refreshed every week from the
// latest SAP news (library/news.json, written by tools/discover.mjs) and what panels are asking now.
// Writes mentor/plan.json; the nightly recorder (tools/podcast.mjs) turns "this_week" into mentor episodes
// and the app shows the plan at the top of Study Notes. This repo is public: nothing personal goes here.
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash', FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
let model = MODEL; const LAST = 'gemini-3.1-flash-lite';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const isoWeek = d => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, '0'); };
const WEEK = isoWeek(new Date());

fs.mkdirSync('mentor', { recursive: true });
let prev = {}; try { prev = JSON.parse(fs.readFileSync('mentor/plan.json', 'utf8')); } catch {}
if (prev.week === WEEK && !process.env.FORCE) { console.log(`mentor plan already set for ${WEEK}`); process.exit(0); }
let news = []; try { news = (JSON.parse(fs.readFileSync('library/news.json', 'utf8')).items || []).slice(0, 14); } catch {}
const history = (prev.history || []).slice(-40);

async function aj(prompt) {
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 16000, responseMimeType: 'application/json' } };
  let last;
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(180000) });
      if (r.ok) { const j = await r.json(); const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
      last = new Error(`HTTP ${r.status} [${model}]`);
      if ((r.status === 429 || r.status >= 500) && model !== FALLBACK && model !== LAST) { console.log(`${model}: ${r.status}, switching to ${FALLBACK}`); model = FALLBACK; continue; }
    } catch (e) { last = e; }
    if (i === 2) model = LAST; await sleep(8000 * (i + 1));
  }
  throw last;
}

const PROFILE = `A senior SAP Order-to-Cash practitioner at a global IT services firm: principal consultant level, deep SD / OTC and Direct Store Delivery experience, leads a large onshore/offshore OTC sustainment team (around fifty people), strong in delivery, growing INSIDE his firm to VP through the SME path (recognised OTC and S/4HANA solution authority -> solution architect across several client accounts -> Director -> VP), not the pure people-management path. His firm proposes him to new client accounts and each CLIENT interviews him in several rounds at every level (their SAP architect, their business process owner, their IT director or CIO) before accepting him; at the next level he will lead several client accounts at once, so client interviews are the gate at every step. Learns by LISTENING (drive, walk, gym), never by speaking back.`;

const prompt = `You are a demanding, practical career mentor and SAP executive coach. Your mentee: ${PROFILE}
Today is ${today} (week ${WEEK}). Build this week's mentor plan.

THE PATH: three phases with realistic windows from today: (1) Director-grade SME credibility, (2) Solution Architect / practice SME leader with commercial ownership, (3) VP. For each phase: the goal, and 3-4 visible proof points a promotion panel looks for (e.g. owns the OTC reference architecture, wins or shapes deals, publishes points of view, leads architects, owns a P&L line).

TRACKS (keep these six, fill each with 8-12 concrete topics, levels 1 basic to 5 VP): otc = OTC configuration depth (pricing, ATP/aATP, credit, billing, revenue recognition, intercompany, rebates/settlement management, DSD, output, EDI/IDocs); arch = S/4HANA and clean-core architecture (RISE, Cloud ERP Private, BTP extensions, integration, migration approaches, ECC end of maintenance); ai = SAP Business AI and data (Joule and agents, Business Data Cloud, embedded AI in OTC, how to sell and govern it); commercial = deals and delivery economics (RFE, RFQ/RFP answers, estimating, fixed price vs T&M, SOWs, change requests, pricing a team, margin); lead = leadership and P&L (leading architects, offshore models, stakeholder management, budget ownership, saying no to executives); exec = executive presence and thought leadership (points of view, client CXO conversations, SAP community and conference talks, LinkedIn writing, sponsors and mentors inside the firm).

THIS WEEK: pick exactly 3 topics from different tracks, one of them driven by the latest news below and one stretching toward VP level. Do NOT repeat these recently featured topics: ${history.map(h => h.t).join(' | ') || '(none)'}. For each: why it matters NOW (cite a news item when one applies, with its date), what a VP-level answer sounds like in one sentence, and a "prove_it" action he can finish this week WITHOUT speaking practice (e.g. write a one-page point of view, draft a slide for a client, outline an RFQ response, post a short LinkedIn take, set up a coffee with a practice leader, map a pricing procedure on paper).

ALSO: 3 questions CLIENT panels are asking vendor SAP leads right now (from the news and the market), the 5 most relevant news items with a one-line "so what" for him, and one blunt one-line nudge for the week, like a mentor who wants him promoted.

LATEST NEWS (from SAP's own feed and news searches; use only these for news claims): ${JSON.stringify(news.map(n => ({ title: n.title, date: n.date, url: n.source_url, summary: n.summary })))}

Return ONLY JSON: {"north_star":"one sentence","phases":[{"name":"","window":"","goal":"","proof":[""]}],"tracks":[{"key":"otc|arch|ai|commercial|lead|exec","name":"","why":"","topics":[{"t":"","level":1}]}],"this_week":[{"t":"","track":"","why_now":"","source":{"title":"","date":"","url":""},"vp_answer":"","prove_it":""}],"asked_now":[""],"news":[{"title":"","date":"","url":"","so_what":""}],"nudge":""}`;

const d = await aj(prompt);
const slug = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const tw = (d.this_week || []).slice(0, 3).map(x => ({ ...x, id: `mentor-${WEEK.toLowerCase()}-${slug(x.t)}` }));
if (tw.length < 3 || !(d.tracks || []).length) throw new Error('mentor plan came back incomplete');
const plan = { updated: today, week: WEEK, north_star: d.north_star, phases: d.phases || [], tracks: d.tracks, this_week: tw, asked_now: (d.asked_now || []).slice(0, 4), news: (d.news || []).slice(0, 5), nudge: d.nudge || '', history: [...history, ...tw.map(x => ({ week: WEEK, t: x.t, track: x.track }))] };
fs.writeFileSync('mentor/plan.json', JSON.stringify(plan, null, 1));
console.log(`mentor plan ${WEEK}: ${tw.map(x => x.t).join(' | ')} [${model}]`);
