// Weekly innovation scout. Reads SAP's own news feed and news searches on SAP, AI and supply chain,
// then picks what matters for an SAP Order-to-Cash leader heading for Director / Big 4 partner, and feeds it to:
//   library/news.json        "This week for you" digest shown in the app (What's New)
//   library/sop2/added.json  new SOP families for the hourly library builder + SOPs SAP has changed
//   audio/topics.json        new tough-panel episode topics for the nightly recorder
// Works with the free Gemini key (no Google Search tool needed): the sources are the feeds themselves.
import '../model_auto.js';
import fs from 'node:fs';

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.log('GEMINI_API_KEY secret is not set. Nothing to do.'); process.exit(0); }
const MODEL = process.env.MODEL || 'gemini-3.8-flash', FALLBACK = process.env.FALLBACK_MODEL || 'gemini-3.5-flash-lite';
const BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com/v1beta/models';
let model = MODEL;
const NEXT = { [MODEL]: FALLBACK, [FALLBACK]: 'gemini-3.1-flash-lite', 'gemini-3.1-flash-lite': MODEL };   // a busy model hands over to the next one
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
const lc = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

const GN = q => `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:30d')}&hl=en-US&gl=US&ceid=US:en`;
const FEEDS = (process.env.FEEDS ? process.env.FEEDS.split(',') : [
  'https://news.sap.com/feed/',
  GN('SAP S/4HANA sales order to cash'), GN('SAP Joule agents'), GN('SAP Business AI'), GN('SAP BTP clean core'),
  GN('SAP Business Data Cloud'), GN('SAP S/4HANA release new features'), GN('SAP supply chain Blue Yonder'),
  GN('Deloitte OR PwC OR EY OR KPMG SAP practice'), GN('SAP consulting jobs demand skills'), GN('SAP RISE migration 2027 ECC end of maintenance'),
]);

const dec = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, "'").replace(/&#82(20|21);/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function readFeed(u) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'learn-hub-scout/1.0' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) { console.log(`feed ${r.status}: ${u.slice(0, 90)}`); return []; }
    const x = await r.text();
    return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
      const g = t => (m[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || '';
      return { title: dec(g('title')), link: dec(g('link')), date: new Date(dec(g('pubDate')) || Date.now()).toISOString().slice(0, 10), text: dec(g('description')).slice(0, 400) };
    }).filter(i => i.title && /^https?:\/\//.test(i.link));
  } catch (e) { console.log(`feed failed: ${u.slice(0, 90)} (${e.message})`); return []; }
}

async function aj(prompt) {
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 12000, responseMimeType: 'application/json' } };
  let last;
  for (let i = 0; i < 7; i++) {
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
      if (r.ok) { const j = await r.json(); const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
      last = new Error(`HTTP ${r.status} [${model}]`);
      console.log(`  ${last.message}, trying again`);
    } catch (e) { last = e; console.log(`  ${e.message}, trying again`); }
    model = NEXT[model] || FALLBACK;
    if (i < 6) await sleep(i % 3 === 2 ? 60000 : 5000);
  }
  throw last;
}

const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const html = fs.readFileSync('index.html', 'utf8');
const a = html.indexOf('/*ENGINE-START*/'), b = html.indexOf('/*ENGINE-END*/');
const SOPE = new Function(html.slice(a, b) + ';return SOPE')();
const AREAS = SOPE.STAGES.map(s => s[1]);
const disc = Object.assign({ added: [], changed: {} }, read('library/sop2/added.json', {}));
const existing = SOPE.order([], disc.added.map(x => x.scenario));
const topics = Object.assign({ items: [] }, read('audio/topics.json', {}));
const news = Object.assign({ items: [] }, read('library/news.json', {}));

const seen = new Set(), items = [];
for (const u of FEEDS) for (const it of await readFeed(u)) {
  const k = lc(it.title).slice(0, 70); if (seen.has(k)) continue; seen.add(k);
  if ((Date.now() - new Date(it.date)) / 864e5 <= 35) items.push(it);
}
console.log(`${items.length} fresh items from ${FEEDS.length} feeds`);
if (items.length < 5) { console.log('Too few news items this week; nothing changed.'); process.exit(0); }
const links = new Set(items.map(i => i.link));
const list = items.slice(0, 160).map((i, n) => `[${n}] ${i.date} | ${i.title} | ${i.text.slice(0, 220)} | ${i.link}`).join('\n');

const LEARNER = 'Principal-level SAP Order-to-Cash consultant and project lead (team of about fifty), deep in SD pricing, delivery, billing, Direct Store Delivery, EDI and IDocs, stock transport orders, ATP and Blue Yonder WMS integration, leading S/4HANA RFPs; aiming for Senior Director and Big 4 partner, and for SAP plus AI leadership (studying for SAP C_AIG).';
const d = await aj(`You are the research scout for this learner: ${LEARNER}
Today is ${today()}. Below are this month's news items (from SAP's own news feed and news searches). Using ONLY these items (never invent facts or links), decide what this learner must know and learn.
Return ONLY JSON:
{"news":[{"title":"short headline","summary":"2 sentences: what happened","why_for_you":"1-2 sentences: why it matters for this learner's work, interviews or career, and what to do about it","source_url":"the item's link, copied exactly","date":"YYYY-MM-DD"}],
 "new_families":[{"scenario":"2-6 word SAP process name","area":"one of the areas below, or 'OTC integration: <name>'","why_now":"one sentence","source_url":"item link"}],
 "changed_families":[{"scenario":"an EXISTING family name, exactly","what_changed":"what SAP changed and what the SOP must now say","source_url":"item link"}],
 "episodes":[{"firm":"the client type, e.g. a global beverage company","role":"the role his IT services firm proposes him for on that client account","client":"the client situation built on this news, one line","why_now":"one sentence","source_url":"item link"}]}
Rules: news 6 to 10 items, most important first, only items relevant to SAP, enterprise AI, supply chain, consulting careers or this learner's targets. new_families 0 to 3, only real SAP Order-to-Cash processes or OTC integrations NOT already covered by the existing families. changed_families 0 to 3, only when an item clearly changes how an existing process works in S/4HANA. episodes 2 to 4 interview scenarios a Big 4 panel would plausibly use THIS quarter because of this news.
AREAS: ${AREAS.join('; ')}
EXISTING FAMILIES: ${existing.join('; ')}
EXISTING EPISODE TOPICS: ${topics.items.map(t => t.client).join('; ').slice(0, 3000)}
NEWS ITEMS:
${list}`);

const ok = u => links.has(String(u || ''));
// Second opinion from a strict SAP architect before anything changes the library.
async function verify(q) { try { const v = await aj(`You are a strict SAP S/4HANA solution architect guarding a published SOP library. ${q}\nReturn ONLY JSON {"ok":true,"reason":"one sentence"}.`); console.log(`  check: ${v.ok ? 'accepted' : 'rejected'} - ${String(v.reason || '').slice(0, 160)}`); return v.ok === true; } catch { return false; } }
const famIdx = read('library/sop2/index.json', { families: {} }).families || {};
const covered = existing.map(f => { const e = famIdx[lc(f)]; if (!e) return f; const j = read('library/sop2/' + e.file, {}); const v = Object.entries(j).find(([k]) => k.startsWith('g1|variants|'))?.[1]; const vs = (v?.variants || []).map(x => x.name).filter(Boolean); return vs.length ? `${f} (variants: ${vs.join(', ')})` : f; });
const famCheck = sc => verify(`Is "${sc}" a real, documented SAP standard process, configuration area or SAP product capability (named the way SAP documentation names it, NOT a marketing phrase or a vague trend), AND not already covered by any of these existing families, including as one of their variants: ${covered.join('; ').slice(0, 20000)}? Answer ok=true only if both are clearly true.`);
const N = (d.news || []).filter(n => n && n.title && ok(n.source_url)).slice(0, 10).map(n => ({ title: String(n.title).slice(0, 160), summary: String(n.summary || '').slice(0, 500), why_for_you: String(n.why_for_you || '').slice(0, 400), source_url: n.source_url, date: String(n.date || today()).slice(0, 10), found: today() }));
const nk = new Set(news.items.map(x => lc(x.title)));
news.items = N.filter(x => !nk.has(lc(x.title))).concat(news.items).slice(0, 80); news.updated = today();

const names = new Set(existing.map(lc));
let addedN = 0;
for (const f of d.new_families || []) {
  const sc = String(f?.scenario || '').replace(/\s+/g, ' ').trim().slice(0, 80), area = String(f?.area || '').trim();
  if (sc.length < 3 || sc.split(' ').length > 8 || !ok(f.source_url) || names.has(lc(sc))) continue;
  if (existing.some(n => lc(n).includes(lc(sc)) || lc(sc).includes(lc(n)))) continue;
  if (!AREAS.includes(area) && !/^OTC integration: [^<>{}\[\]\n]{2,50}$/.test(area)) continue;
  if (!(await famCheck(sc))) continue;
  disc.added.push({ scenario: sc, area, why_now: String(f.why_now || '').slice(0, 300), source_url: f.source_url, date: today() }); names.add(lc(sc)); addedN++;
}
// Coverage growth: even in a quiet news week, add the most valuable SAP processes still missing for this learner.
if (addedN < 2) {
  try {
    const g = await aj(`You plan an SAP S/4HANA SOP library for this learner: ${LEARNER}
EXISTING FAMILIES (already covered): ${[...names].join('; ')}
Name the 6 most valuable SAP processes or integrations that are NOT yet covered, that this learner will be asked about in Director and Big 4 interviews or will meet on projects (Order-to-Cash, its finance, logistics, integration and industry variants, and S/4HANA innovations around them). Real SAP process names only.
Return ONLY JSON {"families":[{"scenario":"2-6 word SAP process name","area":"one of: ${AREAS.join('; ')}; or 'OTC integration: <name>'","why_now":"one sentence: why it matters for this learner"}]}`);
    for (const f of g.families || []) {
      if (addedN >= 3) break;
      const sc = String(f?.scenario || '').replace(/\s+/g, ' ').trim().slice(0, 80), area = String(f?.area || '').trim();
      if (sc.length < 3 || sc.split(' ').length > 8 || names.has(lc(sc)) || existing.some(n => lc(n).includes(lc(sc)) || lc(sc).includes(lc(n)))) continue;
      if (!AREAS.includes(area) && !/^OTC integration: [^<>{}\[\]\n]{2,50}$/.test(area)) continue;
      if (!(await famCheck(sc))) continue;
      disc.added.push({ scenario: sc, area, why_now: String(f.why_now || '').slice(0, 300), source_url: '', date: today(), via: 'coverage' }); names.add(lc(sc)); addedN++;
    }
  } catch (e) { console.log('coverage step failed: ' + e.message); }
}
let changedN = 0;
for (const c of d.changed_families || []) {
  const nm = existing.find(n => lc(n) === lc(c?.scenario)); if (!nm || !ok(c.source_url) || !c.what_changed) continue;
  const item = items.find(i => i.link === c.source_url);
  if (!(await verify(`A news item says: "${item ? item.title + ' - ' + item.text : ''}". Proposed SOP change for "${nm}": "${c.what_changed}". Does the news item describe a CONCRETE, documented change to how "${nm}" works in SAP S/4HANA (a named new release feature, app, or changed configuration) that a step-by-step SOP must now reflect? Vague AI, agent or platform announcements are NOT enough. Answer ok=true only if clearly yes.`))) continue;
  disc.changed[lc(nm)] = { scenario: nm, what_changed: String(c.what_changed).slice(0, 400), source_url: c.source_url, date: today() }; changedN++;
}
const tk = new Set(topics.items.map(t => lc(t.client)));
let epN = 0;
for (const e of d.episodes || []) {
  if (!e || !String(e.firm||'').trim() || !e.client || !ok(e.source_url) || tk.has(lc(e.client))) continue;
  topics.items.push({ firm: e.firm, role: String(e.role || 'OTC lead for the account').slice(0, 100), client: String(e.client).slice(0, 220), why_now: String(e.why_now || '').slice(0, 300), source_url: e.source_url, date: today() }); epN++;
}
fs.mkdirSync('audio', { recursive: true });
fs.writeFileSync('library/news.json', JSON.stringify(news, null, 1));
fs.writeFileSync('library/sop2/added.json', JSON.stringify(disc, null, 1));
fs.writeFileSync('audio/topics.json', JSON.stringify(topics, null, 1));
console.log(`news +${N.length}, new SOP families +${addedN}, changed SOPs ${changedN}, new episode topics +${epN} [${model}]`);
for (const x of N) console.log(`  news: ${x.date} ${x.title}`);
for (const x of disc.added.filter(x => x.date === today())) console.log(`  new family: ${x.scenario} (${x.area})`);
for (const x of Object.values(disc.changed).filter(x => x.date === today())) console.log(`  changed: ${x.scenario}: ${x.what_changed.slice(0, 100)}`);
for (const x of topics.items.filter(x => x.date === today())) console.log(`  episode: ${x.firm}: ${x.client}`);
