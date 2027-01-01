// Raasi phalalu from the South Indian astrologers Vamshi follows (12/16). Free: Gemini watches each host's newest daily,
// weekly, monthly and yearly videos and writes short notes, in our own words, for all 12 raashis. Mana Illu > Horoscope
// shows them beside the panchangam, which the app works out by itself. Public video content only: nothing about the family is sent.
// Runs as one step of the nightly podcast job. Writes horoscope/horoscope.json.
import '../model_auto.js';
import fs from 'node:fs';
import path from 'node:path';
const KEY = process.env.GEMINI_API_KEY, MODEL = process.env.MODEL || 'gemini-3.5-flash-lite', FALLBACK = 'gemini-3.1-flash-lite', MAX = Number(process.env.HORO_MAX || 8);
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models', P = 'horoscope/horoscope.json', C = 'horoscope/channels.json';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'SOCS=CAI' };
const s = (v, n) => String(v == null ? '' : v).replace(/<[^>]*>/g, ' ').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- which raashi and which period a title is about ----
const RA = [/మేష|ಮೇಷ|\bmesha|\baries/i, /వృషభ|వృషభ|ವೃಷಭ|vr[iu]shabha|\btaurus/i, /మిథున|మిధున|ಮಿಥುನ|\bmithuna|\bgemini/i, /కర్కాటక|ಕರ್ಕಾಟಕ|ಕಟಕ|karkataka|\bkataka|\bcancer/i, /సింహ|ಸಿಂಹ|\bsimha|\bleo\b/i, /కన్య|కన్యా|ಕನ್ಯಾ|\bkanya|\bvirgo/i, /తులా?\b|తుల|ತುಲಾ|\bt[hu]+la\b|\blibra/i, /వృశ్చిక|వృచ్చిక|ವೃಶ್ಚಿಕ|vr[iu]s(h)?chika|vruchika|vrushchika|\bscorpio/i, /ధనుస్సు|ధనస్సు|ధనూ|ಧನು|\bdhanu(s|r)?(su)?\b(?!rmas)|\bsagittarius/i, /మకర(?!\s*సంక్రాంతి)|ಮಕರ(?!\s*ಸಂಕ್ರಾಂತಿ)|\bmakara\b|\bcapricorn/i, /కుంభ|ಕುಂಭ|\bkumbha|\baquarius/i, /మీన|ಮೀನ|\bmeena|\bpisces/i];
const TOPIC = /రాశి|రాశుల|రాశ్|ఫలం|ఫలాలు|ಫಲ|ರಾಶಿ|ಭವಿಷ್ಯ|r[aā]+s[h]?i|horoscope|phal[ai]|bhavishya|panchang/i;
const MON = ['jan(uary)?|జనవరి|ಜನವರಿ', 'feb(ruary)?|ఫిబ్రవరి|ಫೆಬ್ರವರಿ', 'mar(ch)?|మార్చి|ಮಾರ್ಚ್', 'apr(il)?|ఏప్రిల్|ಏಪ್ರಿಲ್', 'may|మే|ಮೇ', 'june?|జూన్|ಜೂನ್', 'july?|జూలై|జులై|ಜುಲೈ', 'aug(ust)?|ఆగస్టు|ఆగష్టు|ಆಗಸ್ಟ್', 'sep(t|tember)?|సెప్టెంబర్|ಸೆಪ್ಟೆಂಬರ್', 'oct(ober)?|అక్టోబర్|ಅಕ್ಟೋಬರ್', 'nov(ember)?|నవంబర్|ನವೆಂಬರ್', 'dec(ember)?|డిసెంబర్|ಡಿಸೆಂಬರ್'].map(x => new RegExp('(^|[^\\p{L}])(' + x + ')($|[^\\p{L}])', 'iu'));
export const raasis = t => RA.map((re, i) => re.test(t) ? i : -1).filter(i => i >= 0);
export function classify(title, now = new Date()) {
  const t = String(title || ''), R = raasis(t), all = /12\s*(రాశుల|రాశుల|r[aā]+s|zodiac|ರಾಶಿ)|ద్వాదశ|ದ್ವಾದಶ|all (zodiac|rashi)/i.test(t);
  if (!TOPIC.test(t) && !R.length) return null;
  const yr = (/(?:^|\D)(20\d\d)(?:\D|$)/.exec(t) || [])[1], mo = MON.findIndex(re => re.test(t));
  let per = '';
  if (/దినఫల|దిన ఫల|రోజు వారీ|నేటి రాశి|today|daily|dina\s*(bhavishya|phal)|nitya\s*bhavishya|ದಿನ\s*ಭವಿಷ್ಯ|ನಿತ್ಯ\s*ಭವಿಷ್ಯ|ಇಂದಿನ|ఈ రోజు|నేడు/i.test(t)) per = 'daily';
  else if (/ఈ వారం|వారఫల|వార ఫల|వార రాశి|weekly|this week|ವಾರ ಭವಿಷ್ಯ|ಈ ವಾರ/i.test(t)) per = 'weekly';
  else if (yr && +yr >= now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0) && mo < 0) per = 'yearly'; // from November, only next year's forecasts are worth reading
  else if (yr && mo >= 0 && /వార్షిక|సంవత్సర|yearly|year|ವರ್ಷ|ugadi|ఉగాది|ಯುಗಾದಿ/i.test(t)) per = 'yearly';
  else if (mo >= 0 || /మాస ఫల|నెల|monthly|ತಿಂಗಳ/i.test(t)) per = 'monthly';
  else if (/గోచార|మార్పు|transit|గురు|శని|రాహు|కేతు|ಶನಿ|ಗುರು|ರಾಹು|ಕೇತು/i.test(t) && R.length) per = 'yearly';
  if (!per || (per === 'yearly' && yr && +yr < now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0))) return null;
  return { per, r: all || R.length > 3 ? [] : R, year: yr ? +yr : per === 'yearly' ? now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0) : 0, month: mo };
}
// Kept out whatever a host says: fear, death, illness claims and cures, surgery, gems and paid rituals, gambling, market tips.
export const UNSAFE = /\b(death|die[sd]?|dying|fatal|suicid|widow|curse[ds]?|black magic|evil eye|surger|operation|caesarean|cesarean|pregnan|conceiv|birth of|cancer (?!raasi|rashi)|tumou?r|heart attack|stroke|cure[sd]?|miracle|medicine|medication|gemstone|\bgem\b|ruby|sapphire|coral ring|rudraksha|talisman|yantra|pay (for|a)|consultation|whats ?app|call us|lottery|gambl|bett?ing|stock|share market|shares|trading|crypto|invest\w*|loan shark|divorce|affair|enemy will|lucky number|144 years|guaranteed|100 ?%)\b/i;
const clean = (v, n) => { const t = s(v, n); return t && !UNSAFE.test(t) ? t : ''; };
const list = (v, k, n) => (Array.isArray(v) ? v : []).map(x => clean(x, n)).filter(x => x.length > 5).slice(0, k);
export function row(x) { if (!x || typeof x !== 'object') return null; const o = { say: clean(x.say, 420), good: list(x.good, 4, 130), care: list(x.care, 4, 130), practice: clean(x.practice, 160) }; if (/^[gna]$/.test(x.tone || '')) o.tone = x.tone; return o.say || o.good.length || o.care.length ? o : null; }

// ---- every {id, title} on a YouTube page, whatever layout it uses ----
export function ageDate(x, now = Date.now()) { const m = /(\d+)\s*(minute|hour|day|week|month|year)s?\s+ago/i.exec(x || ''); return m ? new Date(now - m[1] * { minute: 6e4, hour: 36e5, day: 864e5, week: 7 * 864e5, month: 30 * 864e5, year: 365 * 864e5 }[m[2].toLowerCase()]).toISOString().slice(0, 10) : ''; }
export function walk(o, out = new Map(), depth = 0) {
  if (!o || typeof o !== 'object' || depth > 60) return out;
  const put = (id, t, age) => { if (/^[\w-]{11}$/.test(id || '') && t && !out.has(id)) out.set(id, { title: s(t, 160), date: ageDate(age) }); };
  if (o.contentId && o.metadata?.lockupMetadataViewModel) put(o.contentId, o.metadata.lockupMetadataViewModel.title?.content, JSON.stringify(o.metadata.lockupMetadataViewModel.metadata || ''));
  if (o.videoId && o.title) put(o.videoId, o.title.simpleText || (o.title.runs || []).map(r => r.text).join(''), o.publishedTimeText?.simpleText);
  if (o.overlayMetadata?.primaryText) put(o.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId, o.overlayMetadata.primaryText.content);
  for (const k of Object.keys(o)) walk(o[k], out, depth + 1);
  return out;
}
export function initial(h) { const i = h.indexOf('ytInitialData = '); if (i < 0) return null; const t = h.slice(i + 16); let d = 0, q = false, e = false; for (let j = 0; j < t.length; j++) { const c = t[j]; if (e) { e = false; continue; } if (c === '\\') { e = true; continue; } if (c === '"') q = !q; if (q) continue; if (c === '{') d++; if (c === '}' && !--d) { try { return JSON.parse(t.slice(0, j + 1)); } catch (x) { return null; } } } return null; }
async function page(u) { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) }); return await r.text(); } catch (e) { return ''; } }
async function videos(ch) {
  const M = new Map(), add = m => m.forEach((v, id) => { if (!M.has(id)) M.set(id, { id, ...v }); });
  const x = await page(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`);
  for (const e of x.split('<entry>').slice(1)) { const id = (/<yt:videoId>([^<]+)/.exec(e) || [])[1]; if (id) M.set(id, { id, title: s((/<title>([^<]*)/.exec(e) || [])[1], 160), date: (/<published>([\d-]{10})/.exec(e) || [])[1] || '' }); }
  const y = new Date().getFullYear(), tabs = ['videos', 'shorts'].map(t => `https://www.youtube.com/channel/${ch.id}/${t}`).concat((ch.find || []).map(q => `https://www.youtube.com/channel/${ch.id}/search?query=${encodeURIComponent(q.replace('{Y}', y).replace('{Y1}', y + 1))}`));
  for (const u of tabs) { const j = initial(await page(u)); if (j) add(walk(j)); await sleep(400); }
  return [...M.values()];
}

async function gem(parts) {
  let model = MODEL, last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, signal: AbortSignal.timeout(300000), body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 9000, responseMimeType: 'application/json' } }) });
      if (r.ok) { const j = await r.json(), t = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join(''); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); }
      last = new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 140)}`);
      if (r.status === 429 && model !== FALLBACK) { model = FALLBACK; continue; }
      if (r.status === 400 || r.status === 403) throw last;
    } catch (e) { last = e; if (/HTTP 40[03]/.test(e.message)) throw e; }
    await sleep(8000 * (i + 1));
  }
  throw last;
}
const NAME = ['Mesha', 'Vrishabha', 'Mithuna', 'Karkataka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanussu', 'Makara', 'Kumbha', 'Meena'];
const prompt = (v, c) => `This is a Telugu or Kannada astrology video ("${v.title}"): a ${c.per} forecast by moon sign (raashi). Listen to all of it.
Write what the host says in plain, short English, in your own words (never a word-for-word translation).
Return ONLY JSON: {"host":"name of the astrologer if said or shown, else empty","for":"${c.per === 'daily' ? 'the date it is for as YYYY-MM-DD if said or in the title' : 'the period it is for, in words'}","raasi":{"Mesha":{"say":"1 to 3 sentences: the main message","tone":"g if the host calls it a good time overall, a if the host calls it a hard or careful time, n if mixed","good":["what it favours, short"],"care":["what to avoid or be careful about, as short advice such as Do not argue at work"],"practice":"a simple free prayer, temple visit or kind act the host suggests"}}}
Use only these raashi names as keys: ${NAME.join(', ')}. Include only raashis the host really covers${c.r.length ? ` (the title says ${c.r.map(i => NAME[i]).join(', ')})` : ''}. Never invent. Daily raashis often come in order (Mesha first): use that order when a name is not heard clearly.
Leave out: death, illness predictions, pregnancy, cures, medicines, gemstones, paid rituals, phone numbers, betting, share-market tips, and anything meant to frighten.`;

async function main() {
  if (!KEY) { console.log('GEMINI_API_KEY is not set. Nothing to do.'); return; }
  const db = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P, 'utf8')) : {}; for (const k of ['daily', 'weekly', 'monthly', 'yearly']) db[k] = Array.isArray(db[k]) ? db[k] : []; db.seen = db.seen || {};
  const CF = JSON.parse(fs.readFileSync(C, 'utf8')), today = new Date(), iso = d => d.toISOString().slice(0, 10), ago = n => iso(new Date(today - n * 864e5));
  try { for (const c of JSON.parse(fs.readFileSync('follow/list.json', 'utf8')).L) if (c.kind === 'horoscope' && !CF.channels.some(o => o.id === c.id)) CF.channels.push({ id: c.id, name: c.name, find: ['రాశి', 'రాశి ఫలాలు {Y}'] }); } catch (e) { console.log('follow list not read'); }
  const KEEP = { daily: 2, weekly: 8, monthly: 25, yearly: 200 }, pool = [];
  // an old forecast must never look current: the date comes from the feed, the page ("3 days ago"), the title or the video's own page
  const old = v => { const e = v.c.per === 'daily' ? titleDay(v.title) : ''; return (e && e < ago(1)) || (v.date && v.date < ago(KEEP[v.c.per])); };
  for (const ch of CF.channels) { const V = await videos(ch); let n = 0; for (const v of V) { const c = classify(v.title, today); if (!c || db.seen[v.id] || old({ ...v, c })) continue; if (c.per === 'daily' && c.r.length) continue; n++; pool.push({ ...v, c, ch }); } console.log(`${ch.name}: ${V.length} videos found, ${n} forecasts not read yet`); }
  for (const v of CF.videos || []) if (!db.seen[v.id]) pool.push({ id: v.id, title: v.title, date: '', c: classify(v.title, today) || { per: 'yearly', r: [], year: today.getFullYear() + 1 }, ch: { name: v.host || '' }, sent: 1 });
  // newest daily first, then videos that cover all 12, then the raashi with the fewest notes so every raashi fills up
  const count = (per, r) => db[per].filter(e => e.r[r]).length, dayN = {};
  const rank = x => (x.sent ? 0 : 100) + ({ daily: 0, weekly: 20, monthly: 40, yearly: 30 }[x.c.per]) + (x.c.r.length ? 5 + 3 * Math.min(...x.c.r.map(i => count(x.c.per, i))) : 0);
  let done = 0;
  while (done < MAX && pool.length) {
    pool.sort((a, b) => rank(a) - rank(b) || (b.date > a.date ? 1 : -1)); const v = pool.shift();
    if (v.c.per === 'daily' && dayN[v.ch.name]) continue;
    if (!v.date && !v.sent) { v.date = s((/"publishDate":"([\d-]{10})/.exec(await page(`https://www.youtube.com/watch?v=${v.id}`)) || [])[1], 10); if (old(v)) { db.seen[v.id] = iso(today); continue; } if (!v.date && v.c.per !== 'yearly' && !(v.c.per === 'daily' && titleDay(v.title))) { console.log(`  no date for ${v.id}, left out`); continue; } }
    if (v.c.per === 'daily') dayN[v.ch.name] = 1;
    let g; try { g = await gem([{ fileData: { fileUri: `https://www.youtube.com/watch?v=${v.id}` } }, { text: prompt(v, v.c) }]); } catch (e) { console.log(`  could not read ${v.id}: ${e.message.slice(0, 90)}`); done++; db.seen['!' + v.id] = (db.seen['!' + v.id] || 0) + 1; if (db.seen['!' + v.id] >= 3) { db.seen[v.id] = iso(today); delete db.seen['!' + v.id]; } continue; }
    done++; db.seen[v.id] = iso(today); delete db.seen['!' + v.id];
    const r = {}; for (const k of Object.keys(g?.raasi || {})) { const i = NAME.findIndex(n => n.toLowerCase() === k.toLowerCase()), x = i >= 0 && (!v.c.r.length || v.c.r.includes(i)) ? row(g.raasi[k]) : null; if (x) r[i] = x; }
    if (!Object.keys(r).length) { console.log(`  nothing usable in ${v.id}`); continue; }
    const f = v.c.per === 'daily' ? dayOf(v.title, g.for, v.date ? new Date(v.date + 'T23:00:00Z') : today) : s(g.for, 60);
    db[v.c.per].unshift({ id: v.id, host: s(g.host, 60).split(/[\s.,]+/).some(w => w.length > 4 && v.title.toLowerCase().includes(w.toLowerCase())) ? s(g.host, 60) : v.ch.name, ch: s(v.ch.name, 50), for: f, year: v.c.per === 'yearly' ? v.c.year || today.getFullYear() : undefined, month: v.c.per === 'monthly' ? v.c.month : undefined, at: v.date || iso(today), r });
    console.log(`  read ${v.id} (${v.c.per}): ${Object.keys(r).map(i => NAME[i]).join(', ')} — ${v.title.slice(0, 70)}`);
  }
  db.daily = db.daily.filter(e => e.for >= ago(2)).slice(0, 12); db.weekly = db.weekly.filter(e => e.at >= ago(8)).slice(0, 60); db.monthly = db.monthly.filter(e => e.at >= ago(45)).slice(0, 60); db.yearly = db.yearly.filter(e => (e.year || 0) >= today.getFullYear()).slice(0, 120);
  for (const k of Object.keys(db.seen)) if (typeof db.seen[k] === 'string' && db.seen[k] < ago(420)) delete db.seen[k];
  // two or more hosts on the same raashi and year: one combined note, and where they differ
  db.merge = db.merge && typeof db.merge === 'object' ? db.merge : {}; let mg = 0;
  for (const y of Object.keys(db.merge)) if (+y < today.getFullYear()) delete db.merge[y];
  for (const y of [...new Set(db.yearly.map(e => e.year))]) for (let i = 0; i < 12; i++) {
    const E = db.yearly.filter(e => e.year === y && e.r[i]).slice(0, 8), ids = E.map(e => e.id).sort().join(','); if (E.length < 2 || mg >= 12 || db.merge[y]?.[i]?.ids === ids) continue;
    try { mg++; const g = await gem([{ text: `These are short notes from ${E.length} South Indian astrologers on ${NAME[i]} raashi for ${y}. Combine them into one clear yearly guide in plain English. Keep only what the notes say; where hosts disagree, say so in "differ".\nReturn ONLY JSON {"say":"2 to 4 sentences, with months when given","good":["4 to 6 short lines: what to go for"],"care":["4 to 6 short lines: what to avoid"],"differ":"one or two sentences, or empty"}\n${JSON.stringify(E.map(e => ({ host: e.host, period: e.for, ...e.r[i] })))}` }]);
      const o = { say: clean(g.say, 600), good: list(g.good, 6, 130), care: list(g.care, 6, 130), differ: clean(g.differ, 320), ids }; if (o.say && o.good.length && o.care.length) (db.merge[y] = db.merge[y] || {})[i] = o; } catch (e) { console.log('  combine failed', NAME[i], e.message.slice(0, 80)); }
  }
  db.updated = new Date().toISOString(); fs.writeFileSync(P, JSON.stringify(db)); console.log(`${done} videos read; daily ${db.daily.length}, weekly ${db.weekly.length}, monthly ${db.monthly.length}, yearly ${db.yearly.length}`);
}
// the day a daily video is for: "17th December 2026" in the title, or what the host said, else the next day in India
export function dayOf(title, said, now) {
  const d = titleDay(title); if (d) return d;
  if (/^20\d\d-\d\d-\d\d$/.test(said || '') && Math.abs(Date.parse(said) - now) < 3 * 864e5) return said;
  return new Date(+now + 5.5 * 36e5).toISOString().slice(0, 10);
}
export function titleDay(title) {
  const m = /(\d{1,2})(?:st|nd|rd|th)?[\s,.-]+(\p{L}+)[\s,.-]+(20\d\d)/u.exec(title) || [], k = m[2] ? MON.findIndex(re => re.test(' ' + m[2] + ' ')) : -1;
  if (k >= 0) return `${m[3]}-${String(k + 1).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  const n = /(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)/.exec(title); if (n && +n[2] <= 12) return `${n[3]}-${n[2].padStart(2, '0')}-${n[1].padStart(2, '0')}`;
  return '';
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) await main();
