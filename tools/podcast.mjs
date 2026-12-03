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
        const s = t.indexOf('{');
        try { return JSON.parse(t.slice(s, t.lastIndexOf('}') + 1)); } catch (err) {
          let dep = 0, q = false, esc = false;
          for (let k = s; k < t.length; k++) { const ch = t[k];
            if (q) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') q = false; continue; }
            if (ch === '"') q = true; else if (ch === '{') dep++; else if (ch === '}' && --dep === 0) return JSON.parse(t.slice(s, k + 1)); }
          throw err; }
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
Speakers: "host" (Maya, curious, asks what the listener would ask, pushes back) and "coach" (Arjun, an Indian former SAP practice director who has hired and promoted many consultants). They talk like real people, not a lecture. Include: why it matters, the mistakes people make, the exact words to say (Arjun says them as he would in the room), a short role-play where Maya plays the other side (recruiter, manager, interviewer or executive) and Arjun answers, then a recap and one thing to do this week.
${EAR}
Return ONLY JSON: {"title":"short episode title","lines":[{"who":"host|coach","text":"one turn, 1-5 sentences"}]}. 45 to 70 lines, 1300 to 1700 words in total.`;
}

function familyPrompt(fam, data) {
  const panel = data.panel || {}, prac = data.practice || {}, v = data.variants || {};
  const ctx = JSON.stringify({ family: v.family_title || fam, summary: v.summary, why: panel.otc_impact, panel_qa: (panel.panel_qa || []).slice(0, 5), issues: (prac.production_issues || []).slice(0, 2).map(x => ({ title: x.title, symptom: x.symptom, how_to_find: x.how_to_find, fix: x.fix || x.resolution })) }).slice(0, 12000);
  return `You are writing a 10 minute audio mock interview for an SAP Order-to-Cash lead, on the process family below. They listen while driving and answer out loud.
Speakers: "interviewer" (Maya, a sharp hiring manager), "candidate" (Arjun, a strong senior consultant giving model answers) and "coach" (short notes on why the answer worked).
Structure: Maya opens in one or two sentences. Then 5 or 6 questions taken from the material, mixing business, configuration and a production issue. For each: Maya asks; then a line {"who":"pause","text":""} so the listener answers out loud; then Arjun's model answer, spoken, 4 to 7 sentences, naming the real configuration objects, transactions or Fiori apps and the business result; sometimes Maya asks one follow-up and Arjun answers it; then the coach gives one line on what made it strong. End with the coach summarising the three things to remember.
Use only facts in the material; if something is not in it, keep it general rather than inventing a transaction code.
${EAR}
MATERIAL: ${ctx}
Return ONLY JSON: {"title":"Mock interview: <family>","lines":[{"who":"interviewer|candidate|coach|pause","text":""}]}.`;
}


// ---------- Tough panel interviews: the main format ----------
// Anonymised candidate brief (public repo: no name, employer, client or city).
const CANDIDATE = `Principal-level SAP Order-to-Cash consultant and package project lead at a large global IT services firm, running a team of about fifty people across time zones. Years of sustainment and enhancement for Direct Store Delivery at a very large beverage company: pricing, deliveries, billing, WRICEF objects, EDI and IDoc interfaces, stock transport orders, goods issue, available to promise, and Blue Yonder warehouse management integration. Recently led RFP responses for large S/4HANA plus Blue Yonder WMS implementations. Aiming for Senior Director and Big 4 partner track, and positioning as an SAP plus AI leader (working towards the SAP generative AI developer certification, C_AIG).`;
const PANEL = [
  ['Deloitte', 'Director, SAP Order-to-Cash, consumer products practice', 'a beverage bottler moving Direct Store Delivery from ECC to S/4HANA, with route settlement and handhelds'],
  ['PwC', 'Director, SAP Sales and Distribution transformation', 'a consumer goods company whose rebates and trade promotions leak margin; condition contracts and settlement management'],
  ['EY', 'Senior Manager to Director, SAP supply chain execution', 'a retailer integrating advanced ATP with Blue Yonder WMS and suffering from over-promised orders'],
  ['KPMG', 'Director, SAP finance and order-to-cash integration', 'a manufacturer with billing errors, EDI and IDoc failures and messy intercompany stock transport orders'],
  ['Deloitte', 'Senior Director, partner track, SAP enterprise applications', 'growing an account: winning RFPs, pricing a fixed-bid S/4HANA programme, building a team of fifty'],
  ['PwC', 'Director, SAP Business AI', 'an order-to-cash function that wants Joule, SAP Business AI and agents to cut order handling and dispute effort'],
  ['EY', 'Director, SAP delivery', 'a failing S/4HANA order-to-cash go-live: billing backlog, blocked deliveries, angry CFO, hypercare'],
  ['KPMG', 'Director, SAP clean core and BTP', 'rationalising three hundred custom WRICEF objects in order-to-cash into clean-core BTP extensions'],
  ['Deloitte', 'Director, SAP energy and resources', 'an oil and gas downstream business with bulk sales, dynamic pricing and exchange agreements'],
  ['PwC', 'Director, SAP order-to-cash', 'a distributor with rising bad debt: credit management, collections and dispute management in S/4HANA'],
  ['KPMG', 'Senior Director, client executive panel', 'a CIO and CFO asking for the business case, value realisation and the roadmap for an S/4HANA order-to-cash programme'],
  ['EY', 'Director, SAP order-to-cash, retail and wholesale', 'a wholesaler moving from batch EDI to real-time integration with SAP Integration Suite and event-driven order updates'],
];
const TCODES = `VA01/VA02 sales order; VA21 quotation; VA41 contract; VL01N/VL02N outbound delivery and post goods issue; VL06O delivery monitor; VF01 billing; VF04 billing due list; VF31 output from billing; VK11 condition records; V/08 pricing procedure; V/06 condition types; V/07 access sequences; VOV8 sales document types; VOV7 item categories; VOV6 schedule line categories; VOFA billing types; VTLA copy control order to delivery; VTFA copy control order to billing; VTFL copy control delivery to billing; OVZ9 availability checking group; OPJJ scope of check; ME21N stock transport order; MIGO goods movements; WE20 partner profiles; WE02 or WE05 IDoc display; BD87 reprocess IDocs; WE19 IDoc test tool; SM58 failed RFC calls; SM37 background jobs; SLG1 application log; ST22 short dumps; SWI1 workflow log; SE37 function modules; SCU3 table change logs; UKM_BP credit master in S/4HANA; UKM_CASE credit cases; UDM_DISPUTE dispute cases; WCOCO condition contracts; VKM1 blocked SD documents; BP business partner; NACE output in ECC (S/4HANA uses BRF+ output management).`;
const FACTS = `Post goods issue for a delivery is done on the delivery (VL02N or the Fiori outbound delivery apps), never in MIGO. A stock transport order with delivery runs ME21N, then the delivery (VL10B or VL01N), then post goods issue in VL02N (movement type 641 or 643), then goods receipt in MIGO (101); MIGO with movement type 351 is the alternative route WITHOUT a delivery, never combined with it. OVZ9 and OPJJ are classic ATP settings; advanced ATP (aATP) is set up in Fiori apps such as Configure Product Allocation, Configure Custom BOP Segment, Configure BOP Variant and alternative-based confirmation. ATP checks material availability, not truck weight or volume. VKM1 releases sales documents blocked by credit management; it is not an approval step for credit memos (credit memo requests are released by removing the billing block). S/4HANA credit management is FIN-FSCM credit management (UKM_BP, UKM_CASE, documented credit decisions); FD32 is ECC only. Condition contract types are set up in Customizing; WCOCO is where condition contracts are maintained. Rebates in S/4HANA use condition contracts and settlement management, not the old SD rebate agreements (VBO1). Output in S/4HANA uses BRF+ output management; NACE is ECC. IDoc status 51 means application error, 64 means ready to be processed, 03 means passed to port.`;
const SHAPE = `FORMAT: a realistic, tough final-round interview, recorded as a podcast. Two speakers only: "interviewer" (Maya, senior partner at the firm, sharp, sceptical, polite but relentless) and "candidate" (Arjun, the learner, an Indian SAP professional who speaks natural Indian English: warm, confident, precise, the occasional "actually", "basically" or "see," but never a caricature). Maya tries hard to make Arjun fail: she probes every claim, asks "how exactly", "what would you do differently", "that's textbook, what really happened", "what if the client refuses", "why should I believe you", challenges numbers, interrupts with a curveball. Arjun stays calm, admits limits honestly when cornered, and answers back strongly with real detail.
Arjun's answers follow this shape when a topic opens: a one-line overview of the business problem, then the specific SAP configuration (real objects, settings, transactions or Fiori apps), daily use cases, implementation challenges, support challenges, how he resolves them, and the business result. SAP ACCURACY: this is a mock exam written by an expert, so every SAP fact must be right. Use transaction codes ONLY from this verified list, with exactly this meaning: ${TCODES} For anything not on the list, name the Fiori app or the configuration area in words, without a code. Facts experts check (never contradict them): ${FACTS} A Director does NOT reel off transaction codes: at most one or two codes in any single answer; talk in design decisions, trade-offs, business rules and outcomes, and name objects only where they prove depth. Write SAP terms normally (S/4HANA, VA01, V/08, IDoc, aATP); do not spell them out letter by letter.
HONESTY: never invent achievements, team results, percentages, money amounts or counts for Arjun beyond the CANDIDATE brief. When he tells a story, describe what he did and the qualitative result; if a number helps, he says "for example" and keeps it clearly illustrative. Never claim insider knowledge of the firm's internal tools; use only widely known public facts about the firm. Never invent salary numbers.
${EAR.replace(/Say transaction codes letter by letter[^.]*\.\)?/, '')}
CANDIDATE (use naturally; never mention a real employer or client name, say "a large IT services firm" and "a large beverage company"): ${CANDIDATE}`;
function panelPart(part, firm, role, client, material, prev) {
  return `${SHAPE}
Firm: ${firm}. Role: ${role}. Client scenario used in the interview: ${client}.${material ? '\nUse this material for the SAP detail: ' + material : ''}
${part === 1 ? `Write PART 1 of 2 (about 5 minutes, 700 to 800 words): Maya opens with the firm's context and what they need from this hire, then tests Arjun on the client scenario: overview, configuration, daily use cases and implementation challenges, with at least four hard follow-up probes.`
  : `Write PART 2 of 2 (about 5 minutes, 700 to 800 words), continuing straight on from where part 1 ended (last lines below). Cover support challenges and how he resolves them, one curveball scenario, the business value in the client's terms, then Maya's hardest question: "There are hundreds of people applying for this. Why you?" Arjun answers with a specific, memorable pitch (his differentiators, a story with a result, what he will deliver in the first 90 days). Maya pushes back once more, Arjun answers. Then Arjun asks Maya one smart question about the firm. End with Maya telling him he is through and they want to make him an offer, and one line on what convinced her.
PART 1 ENDED WITH: ${prev}`}
Return ONLY JSON: {"title":"short episode title naming the firm and topic","lines":[{"who":"interviewer|candidate","text":"one turn, 1 to 6 sentences"}]}.`;
}

let index = { items: [] };
try { index = JSON.parse(fs.readFileSync('audio/index.json', 'utf8')); } catch {}
const have = new Set([...index.items.map(x => x.id), ...fs.readdirSync('audio/scripts').map(f => f.replace(/\.json$/, ''))]);

const jobs = [];
let DISC = []; try { DISC = JSON.parse(fs.readFileSync('audio/topics.json', 'utf8')).items || []; } catch {}
for (const t of [...DISC].reverse()) jobs.push({ id: 'panel-new-' + slug(t.firm + ' ' + t.client).slice(0, 56), group: "What's new", kind: 'panel', panel: [t.firm, t.role, t.client + (t.why_now ? ' (why now: ' + t.why_now + ')' : '')] });
for (const [firm, role, client] of PANEL) jobs.push({ id: 'panel-' + slug(firm + ' ' + client).slice(0, 60), group: 'Tough panel', kind: 'panel', panel: [firm, role, client] });
const fams = (() => { try { return JSON.parse(fs.readFileSync('library/sop2/index.json', 'utf8')).families || {}; } catch { return {}; } })();
const famList = Object.entries(fams);
for (let i = 0; i < Math.max(career.length, famList.length); i++) {
  if (career[i]) { const [g, t] = career[i]; jobs.push({ id: 'career-' + slug(t), group: g, kind: 'career', make: () => careerPrompt(g, t) }); }
  if (famList[i]) {
    const [fam, f] = famList[i];
    jobs.push({ id: 'panel-sop-' + slug(fam), group: 'SOP interviews', kind: 'panel', panel: [['Deloitte','PwC','EY','KPMG'][i % 4], 'Director, SAP Order-to-Cash', 'a client with problems in ' + (f.name || fam)], material: () => {
      const d = JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8')), k = Object.keys(d);
      const pick = t => d[k.find(x => x.startsWith(`g1|${t}|`)) || ''] || {};
      const pn = pick('panel'), pr = pick('practice'), v = pick('variants');
      return JSON.stringify({ family: v.family_title || fam, summary: v.summary, why: pn.otc_impact, qa: (pn.panel_qa || []).slice(0, 4).map(q => ({ q: q.question, a: q.how_to_answer })), issues: (pr.production_issues || []).slice(0, 2).map(x => ({ title: x.title, symptom: x.symptom, how_to_find: x.how_to_find })) }).slice(0, 9000);
    }, need: () => { try { return Object.keys(JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8'))).some(x => x.includes('|panel|')); } catch { return false; } } });
  }
}

const LINT = [
  [/MIGO[^.]{0,80}(post(ing)? goods issue|goods issue)[^.]{0,40}deliver|deliver[^.]{0,80}goods issue[^.]{0,30}MIGO/i, 'post goods issue for deliveries in MIGO'],
  [/351[^.]{0,200}VL0[12]N|VL0[12]N[^.]{0,200}351/i, 'mixes MIGO 351 with a delivery'],
  [/(aATP|advanced A?TP|advanced available)[^.]{0,120}(OVZ9|OPJJ)|(OVZ9|OPJJ)[^.]{0,120}(aATP|advanced available)/i, 'aATP set up in OVZ9/OPJJ'],
  [/VKM1[^.]{0,80}(approv|credit memo)|(approv|credit memo)[^.]{0,80}VKM1/i, 'VKM1 as approval step'],
  [/(ATP|availability check|OVZ9|OPJJ|checking group)[^.]{0,140}(truck|weight|volume capacity)/i, 'ATP checks truck capacity'],
  [/^(?![^.]*for example)[^.]*\b(\d+|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -]?(percent|%)|^(?![^.]*for example)[^.]*\b(cut|cuts|reduced|slashed)[^.]{0,60}\b(in half|from [\w ]{1,20} (down )?to)\b/im, 'invented result numbers (say "for example" or keep it qualitative)'],
  [/FD32[^.]{0,60}S\/4HANA/i, 'FD32 in S/4HANA'],
  [/NACE[^.]{0,40}S\/4HANA(?! uses BRF)/i, 'NACE in S/4HANA'],
];
const CODE_RE = /\b(?:[A-Z]{1,5}\/\d{2}|[A-Z]{2,5}\d{1,3}[A-Z]?|VOFA|VTLA|VTFA|VTFL|OPJJ|WCOCO|UKM_\w+|UDM_\w+)\b/g;
const lintLine = l => { const trap = l.who === 'interviewer' && /\?/.test(l.text || '');   // a trap question is meant to be wrong
  const p = trap ? [] : LINT.filter(([r]) => r.test(l.text || '')).map(([, m]) => m); if (l.who === 'candidate' && ((l.text || '').match(CODE_RE) || []).length > 3) p.push('more than two transaction codes in one answer'); return p; };
const lint = lines => [...new Set(lines.flatMap(lintLine))];
async function repair(lines) {
  for (let round = 0; round < 3; round++) {
    const bad = lines.map((l, i) => ({ i, who: l.who, text: l.text, problems: lintLine(l) })).filter(x => x.problems.length);
    if (!bad.length) return lines;
    console.log(`  repair round ${round + 1}: ${bad.length} lines (${[...new Set(bad.flatMap(x => x.problems))].join('; ')})`);
    try {
      const r = await aj(`You are a senior SAP S/4HANA Order-to-Cash architect fixing lines in a mock-interview script. These facts are authoritative: ${FACTS} Rewrite each line below to fix the listed problem. Keep the speaker, tone, meaning and roughly the same length. Use at most two transaction codes per line, from this list only: ${TCODES}; otherwise describe the step in words. Return ONLY JSON {"fixes":[{"i":0,"text":""}]}.\nLINES: ${JSON.stringify(bad)}`);
      for (const f of r.fixes || []) if (lines[f.i] && String(f.text || '').trim().length > 20) lines[f.i] = { ...lines[f.i], text: String(f.text) };
    } catch (e) { console.log('  repair failed: ' + e.message); }
  }
  // last resort: drop only the sentences that still break a rule
  return lines.map(l => { if (!lintLine(l).length) return l;
    let sents = String(l.text).split(/(?<=[.!?])\s+/).filter(x => !LINT.some(([r]) => r.test(x)));
    while (l.who === 'candidate' && (sents.join(' ').match(CODE_RE) || []).length > 3 && sents.length > 1) { const k = sents.findLastIndex(x => CODE_RE.test(x)); CODE_RE.lastIndex = 0; if (k < 0) break; sents.splice(k, 1); }
    return { ...l, text: sents.join(' ') || l.text }; });
}
async function review(d) {
  try {   // expert review: fix wrong SAP facts and invented achievements, keep everything else
    const c = await aj(`You are a senior SAP S/4HANA Order-to-Cash solution architect reviewing a mock-interview script before it is published as exam preparation. Correct every wrong SAP statement (these facts are authoritative: ${FACTS}; transaction codes must match this verified list exactly: ${TCODES}; anything else must be named in words without a code), remove invented achievements or numbers for the candidate that are not in this brief (${CANDIDATE}) unless clearly marked "for example", and remove claims about the firm's internal tools. Keep the wording, tone, speakers and length otherwise unchanged. Return ONLY JSON {"changes":["what you corrected"],"lines":[{"who":"","text":""}]}.\nSCRIPT: ${JSON.stringify(d.lines)}`);
    const words = x => x.map(l => l.text || '').join(' ').split(/\s+/).length;
    const cl = (c.lines || []).filter(l => /interviewer|candidate/.test(l.who) && String(l.text || '').trim());
    if (cl.length >= d.lines.length - 2 && words(cl) >= words(d.lines) * 0.85) { d.lines = cl; d.review = c.changes || []; console.log(`  reviewed: ${(c.changes || []).length} corrections`); }
    else console.log('  review discarded (it shortened the script)');
  } catch (e) { console.log('  review failed: ' + e.message); }
}

// ---------- Long interviews: 30 to 45 minutes in rounds; the app plays as many rounds as the listener chooses ----------
const ROUNDS = [
  ['Round 1: the business and the solution', 'Maya opens with the firm, the client situation and what this hire must deliver. She asks Arjun to frame the client problem and his target solution end to end. She probes scope, standard versus custom, risks, and what he would do in his first month on the account.'],
  ['Round 2: configuration deep dive', 'Maya goes deep on configuration: the exact objects, settings and design decisions, how they interact, and the trade-offs between options. At least five "how exactly" probes, and one trap question built on a subtly wrong premise that Arjun politely corrects.'],
  ['Round 3: daily operations and production support', 'Daily use cases for the business users, then a live production incident Maya describes with real pressure from the business. Arjun walks through triage, root cause, fix, prevention and how he communicates to the business. Maya then throws a second, worse incident at him.'],
  ['Round 4: implementation, delivery and leadership', 'Implementation challenges: data migration, testing, cutover and hypercare, an onshore and offshore team, a client who refuses to adopt standard, a sudden budget cut, a conflict between business and IT. Arjun shows how he leads, decides and escalates.'],
  ['Round 5: business value, why you, and the decision', 'The business case in the CFO\'s terms. Then Maya\'s hardest question: "There are hundreds of people applying for this. Why you?" Arjun gives a specific, memorable pitch and a first 90 days plan; Maya pushes back twice and he answers. Arjun asks one smart question about the firm. Maya ends by telling him he is through and they want to make him an offer, with one line on what convinced her.'],
];
function roundPrompt(k, firm, role, client, material, prev) {
  return `${SHAPE}
Firm: ${firm}. Role: ${role}. Client scenario used in the interview: ${client}.${material ? '\nUse this material for the SAP detail: ' + material : ''}
This is a long final-round interview recorded in ${ROUNDS.length} rounds. Write ROUND ${k + 1} of ${ROUNDS.length}: "${ROUNDS[k][0]}". ${ROUNDS[k][1]}
Length: about 8 minutes, 1100 to 1300 words, 22 to 34 turns. Open with Maya naming the round in one short sentence. The listener may skip other rounds, so never depend on details said in an earlier round. ${k < ROUNDS.length - 1 ? 'End the round on a natural handover, not on an offer.' : ''}
${prev ? 'Earlier rounds already covered (do not repeat the same points or stories): ' + prev : ''}
Return ONLY JSON: {"title":"short title naming the firm and the topic, no round number","lines":[{"who":"interviewer|candidate","text":"one turn, 1 to 6 sentences"}]}.`;
}
async function longScript(j) {
  const [firm, role, client] = j.panel, mat = j.material ? j.material() : '';
  const parts = []; let title = '', prev = '';   // title is set from the panel at the end
  for (let k = 0; k < ROUNDS.length; k++) {
    let d, best = null;
    const wc = x => x.lines.map(l => l.text).join(' ').split(/\s+/).length;
    for (let t = 0; t < 3; t++) {   // keep the longest of up to three drafts
      const r = await aj(roundPrompt(k, firm, role, client, mat, prev.slice(-3000)));
      d = { lines: (r.lines || []).filter(l => /interviewer|candidate/.test(l.who) && String(l.text || '').trim()) };
      if (!best || wc(d) > wc(best)) best = d;
      if (wc(d) >= 850) break;
      console.log(`  round ${k + 1} draft ${t + 1} short (${wc(d)} words)`);
    }
    d = best;
    await review(d);
    d.lines = await repair(d.lines);
    const bad = lint(d.lines);
    if (bad.length) throw new Error(`round ${k + 1} failed the expert check: ${bad.join('; ')}`);
    const nw = d.lines.map(l => l.text).join(' ').split(/\s+/).length;
    if (nw < 600) throw new Error(`round ${k + 1} too short: ${nw} words`);
    parts.push({ title: ROUNDS[k][0], lines: d.lines, review: d.review });
    prev += ` ${ROUNDS[k][0]}: ` + d.lines.filter(l => l.who === 'candidate').map(l => l.text.split(/(?<=[.!?])\s/)[0]).join(' ').slice(0, 700);
    console.log(`  ${ROUNDS[k][0]}: ${d.lines.length} turns, ${nw} words`);
  }
  const total = parts.reduce((n, p) => n + p.lines.map(l => l.text).join(' ').split(/\s+/).length, 0);
  if (total < 4200) throw new Error(`only ${total} words, under 30 minutes`);
  title = `${firm} ${role} interview: ${client.split(/[,;(]/)[0].trim()}`.slice(0, 110);
  return { title, parts };
}
const MAX_LONG = Number(process.env.MAX_LONG || 0);
let madeLong = 0;
const longJobs = jobs.filter(j => j.panel).map(j => ({ ...j, id: j.id.replace(/^panel-/, 'long-'), group: 'Long interviews (30-45 min)', kind: 'long' }));
for (const j of longJobs) {
  if (madeLong >= MAX_LONG) break;
  if (have.has(j.id) || (j.need && !j.need())) continue;
  try {
    const d = await longScript(j);
    fs.writeFileSync(`audio/scripts/${j.id}.json`, JSON.stringify({ id: j.id, title: d.title || j.id, group: j.group, kind: j.kind, created: today(), parts: d.parts }, null, 1));
    console.log(`long script: ${j.id} (${d.parts.length} rounds) [${model}]`);
    madeLong++;
  } catch (e) { console.log(`skip ${j.id}: ${e.message}`); }
}

let made = 0;
for (const j of jobs) {
  if (made >= MAX_EP) break;
  if (have.has(j.id) || (j.need && !j.need())) continue;
  try {
    let d, tries = 0;
    if (j.panel) for (;;) {
      const [firm, role, client] = j.panel, mat = j.material ? j.material() : '';
      const a = await aj(panelPart(1, firm, role, client, mat));
      const last = (a.lines || []).slice(-4).map(l => `${l.who}: ${l.text}`).join(' | ');
      const b = await aj(panelPart(2, firm, role, client, mat, last));
      d = { title: String(a.title || b.title || '').replace(/[,:\-–]?\s*part\s*(1|one|i)\b.*$/i, '').trim(), lines: [...(a.lines || []), ...(b.lines || [])].filter(l => /interviewer|candidate/.test(l.who)) };
      await review(d);
      d.lines = await repair(d.lines);
      const bad = lint(d.lines);
      if (!bad.length) break;
      console.log(`  expert check still failing (${bad.join('; ')})`);
      if (++tries > 0) throw new Error('failed the expert check: ' + bad.join('; '));
    }
    else d = await aj(j.make());
    const lines = (d.lines || []).filter(l => l && (l.who === 'pause' || String(l.text || '').trim()));
    const nw = lines.map(l => l.text || '').join(' ').split(/\s+/).length;
    if (j.panel ? nw < 1100 : lines.length < 10) throw new Error(`script too short: ${lines.length} lines, ${nw} words`);
    fs.writeFileSync(`audio/scripts/${j.id}.json`, JSON.stringify({ id: j.id, title: d.title || j.id, group: j.group, kind: j.kind, created: today(), review: d.review, lines }, null, 1));
    console.log(`script: ${j.id} (${lines.length} lines) [${model}]`);
    made++;
  } catch (e) { console.log(`skip ${j.id}: ${e.message}`); }
}
console.log(`${made} new scripts; ${jobs.length - have.size - made} topics left.`);
