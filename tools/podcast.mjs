// Writes podcast scripts (two people talking naturally) for career topics and for each SOP family's
// interview questions. tools/tts.py then renders them with Piper neural voices into audio/*.mp3.
// Generic content only: this repo is public, so nothing personal goes here.
import '../model_auto.js';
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

const EAR = `Write for the EAR: natural spoken English with contractions, short sentences, small reactions ("right", "exactly", "okay, so"), the occasional question back. No lists, bullets, symbols, markdown, URLs or tables. Spell out abbreviations the first time ("Available to Promise, A T P"). Write SAP codes and numbers normally (VA01, VL02N, movement type 641); the recorder says them the way consultants do. Never open two lines with the same words, and never reuse a catchphrase in one episode. Never invent salary figures, percentages or market rates; explain how to find current numbers instead. Never promise outcomes.`;

const html = fs.readFileSync('index.html', 'utf8');
const career = (() => { const m = html.match(/const CAREER=(\[[\s\S]*?\n\]);/); return m ? new Function('return ' + m[1])() : []; })();

function careerPrompt(group, topic, short) {
  return `You are writing ${short ? 'a 3 minute' : 'an 8 to 10 minute'} two-person TEACHING conversation, recorded as a podcast, for an experienced SAP Order-to-Cash consultant who wants to grow into lead, solution architect, Director and VP roles. The listener IS the learner in the conversation, so the learner's lines must sound like what the listener would ask.
Topic: "${topic}" (${group}).
Speakers: "teacher" (Priya, a senior SAP practice director from India who has hired and promoted many consultants; warm, direct, practical) and "learner" (the listener: an Indian SAP Order-to-Cash consultant, principal level, aiming for Director; curious, honest, a bit impatient, speaks natural Indian English).
HOW THEY TALK (this is the point): a real back-and-forth, not a lecture. The learner drives with questions: asks "why", "how exactly", "can you give me an example", cuts in to check understanding ("wait, so you're saying...?"), pushes back when something sounds too easy ("but in my project that won't work because..."), sometimes gets it slightly wrong and Priya corrects him kindly. Priya explains in short bursts, uses one concrete example or analogy, then checks understanding or hands a question back ("so how would you say it?"). Some turns are one line. Mark a line where someone cuts the other off: end the interrupted line with an em dash (—) and give the next line "interrupts": true.
Include: why it matters, the mistakes people make, the exact words to say, a PRACTICE ROUND where Priya plays the other side (recruiter, manager, interviewer or executive), the learner tries an answer, Priya gives honest feedback and the learner tries again better; then a quick recap and one thing to do this week.
${EAR}
Return ONLY JSON: {"title":"short episode title","lines":[{"who":"teacher|learner","text":"one turn, 1-4 sentences","interrupts":false}]}. ${short ? '16 to 22 lines, 450 to 550 words.' : '50 to 80 lines, 1300 to 1700 words in total.'}`;
}

function familyPrompt(fam, data) {
  const panel = data.panel || {}, prac = data.practice || {}, v = data.variants || {};
  const ctx = JSON.stringify({ family: v.family_title || fam, summary: v.summary, why: panel.otc_impact, panel_qa: (panel.panel_qa || []).slice(0, 5), issues: (prac.production_issues || []).slice(0, 2).map(x => ({ title: x.title, symptom: x.symptom, how_to_find: x.how_to_find, fix: x.fix || x.resolution })) }).slice(0, 12000);
  return `You are writing a 10 minute audio mock interview for an SAP Order-to-Cash lead, on the process family below. They only listen (driving, walking); they never speak, so every question is answered in the episode.
Speakers: "interviewer" (Maya, a sharp hiring manager), "candidate" (Arjun, a strong senior consultant giving model answers) and "coach" (short notes on why the answer worked).
Structure: Maya opens in one or two sentences. Then 5 or 6 questions taken from the material, mixing business, configuration and a production issue, and at least one question on how this process hands off to another module, an interface or another application (for example FI postings, EDI/IDocs, credit, EWM, CRM). For each: Maya asks; then Arjun's model answer, spoken, 4 to 7 sentences, naming the real configuration objects, transactions or Fiori apps and the business result; sometimes Maya asks one follow-up and Arjun answers it; then the coach gives one line on what made it strong. End with the coach summarising the three things to remember.
Use only facts in the material; if something is not in it, keep it general rather than inventing a transaction code.
${EAR}
MATERIAL: ${ctx}
Return ONLY JSON: {"title":"Mock interview: <family>","lines":[{"who":"interviewer|candidate|coach","text":""}]}.`;
}


// ---------- Tough panel interviews: the main format ----------
// Anonymised candidate brief (public repo: no name, employer, client or city).
const CANDIDATE = `Principal-level SAP Order-to-Cash consultant and package project lead at a large global IT services firm, running a team of about fifty people across time zones. Years of sustainment and enhancement for Direct Store Delivery at a very large beverage company: pricing, deliveries, billing, WRICEF objects, EDI and IDoc interfaces, stock transport orders, goods issue, available to promise, and Blue Yonder warehouse management integration. Recently led RFP responses for large S/4HANA plus Blue Yonder WMS implementations. Growing inside his firm toward VP on the SME path: his firm proposes him to new client accounts, and each client interviews him in several rounds (their SAP architect, their business process owner, their IT director or CIO) before accepting him; at the next level he will lead OTC across several client accounts at once. Positioning as an SAP plus AI leader.`;
const PANEL = [   // [client, role he is proposed for, situation]: CLIENT interviews of a vendor lead, never a job interview at another firm
  ['a global beverage bottler', 'OTC lead and solution architect for the account', 'moving Direct Store Delivery from ECC to S/4HANA, with route settlement and handhelds'],
  ['a consumer goods company', 'OTC solution architect', 'rebates and trade promotions leaking margin; condition contracts and settlement management'],
  ['a large retailer', 'OTC and supply chain execution lead', 'advanced ATP integrated with Blue Yonder WMS, suffering from over-promised orders'],
  ['an industrial manufacturer', 'OTC and finance integration lead', 'billing errors, EDI and IDoc failures and messy intercompany stock transport orders'],
  ['a pharmaceutical distributor', 'OTC lead taking over from another vendor', 'a transition from the incumbent vendor in 90 days with no drop in service levels'],
  ['a food and beverage company', 'SAP Business AI lead for OTC', 'wants Joule, SAP Business AI and agents to cut order handling and dispute effort'],
  ['a chemicals company', 'delivery lead for a troubled go-live', 'a failing S/4HANA OTC go-live: billing backlog, blocked deliveries, an angry business owner, hypercare'],
  ['an automotive parts maker', 'clean core and BTP architect', 'rationalising three hundred custom WRICEF objects in OTC into clean-core BTP extensions'],
  ['an oil and gas downstream business', 'OTC solution architect', 'bulk sales, dynamic pricing and exchange agreements'],
  ['an electrical distributor', 'OTC lead', 'rising bad debt: credit management, collections and dispute management in S/4HANA'],
  ['a global manufacturer', 'account-level SAP OTC leader across several programmes', 'the CIO and business owner want the business case, value realisation and the roadmap before trusting him with three programmes'],
  ['a wholesaler', 'OTC integration lead', 'moving from batch EDI to real-time integration with SAP Integration Suite and event-driven order updates'],
];
const TCODES = `VA01/VA02 sales order; VA21 quotation; VA41 contract; VL01N/VL02N outbound delivery and post goods issue; VL06O delivery monitor; VF01 billing; VF04 billing due list; VF31 output from billing; VK11 condition records; V/08 pricing procedure; V/06 condition types; V/07 access sequences; VOV8 sales document types; VOV7 item categories; VOV6 schedule line categories; VOFA billing types; VTLA copy control order to delivery; VTFA copy control order to billing; VTFL copy control delivery to billing; OVZ9 availability checking group; OPJJ scope of check; ME21N stock transport order; MIGO goods movements; WE20 partner profiles; WE02 or WE05 IDoc display; BD87 reprocess IDocs; WE19 IDoc test tool; SM58 failed RFC calls; SM37 background jobs; SLG1 application log; ST22 short dumps; SWI1 workflow log; SE37 function modules; SCU3 table change logs; UKM_BP credit master in S/4HANA; UKM_CASE credit cases; UDM_DISPUTE dispute cases; WCOCO condition contracts; VKM1 blocked SD documents; BP business partner; NACE output in ECC (S/4HANA uses BRF+ output management).`;
const FACTS = `Post goods issue for a delivery is done on the delivery (VL02N or the Fiori outbound delivery apps), never in MIGO. A stock transport order with delivery runs ME21N, then the delivery (VL10B or VL01N), then post goods issue in VL02N (movement type 641 or 643), then goods receipt in MIGO (101); MIGO with movement type 351 is the alternative route WITHOUT a delivery, never combined with it. OVZ9 and OPJJ are classic ATP settings; advanced ATP (aATP) is set up in Fiori apps such as Configure Product Allocation, Configure Custom BOP Segment, Configure BOP Variant and alternative-based confirmation. ATP checks material availability, not truck weight or volume. VKM1 releases sales documents blocked by credit management; it is not an approval step for credit memos (credit memo requests are released by removing the billing block). S/4HANA credit management is FIN-FSCM credit management (UKM_BP, UKM_CASE, documented credit decisions); FD32 is ECC only. Condition contract types are set up in Customizing; WCOCO is where condition contracts are maintained. Rebates in S/4HANA use condition contracts and settlement management, not the old SD rebate agreements (VBO1). Output in S/4HANA uses BRF+ output management; NACE is ECC. IDoc status 51 means application error, 64 means ready to be processed, 03 means passed to port.`;
const SEAMS = ["SD to FI: revenue account determination (VKOA), billing documents not posting to accounting, and month-end reconciliation of SD vs FI", "SD to FI: revenue recognition with RAR (performance obligations, contract changes, deferred revenue)", "intercompany sales: SD billing, intercompany billing, FI postings in both company codes and the IC reconciliation", "SD to MM: stock transport orders with deliveries, and third-party (TAS) orders with purchase orders and supplier invoices", "SD to LE and EWM: outbound deliveries handed to EWM, picking/packing/goods issue failures and who owns the stuck delivery", "SD to PP: make-to-order and variant configuration, requirement types and MRP reacting to sales order changes", "availability across modules: aATP, back-order processing (BOP) and product allocation vs MRP and stock", "SD to FSCM: SAP Credit Management (UKM), credit blocks, external credit agency feeds, collections and dispute management", "SD to CO-PA: billing value fields flowing to margin analysis and why the margin report does not match billing", "rebates and condition contracts in Settlement Management: accruals in FI, settlement runs, retro-billing", "SD to TM: freight orders, freight cost settlement and the delivery/shipment handshake", "returns and RMA across SD, QM inspection, MM stock and FI credit memos", "EDI with customers: inbound 850 orders (IDoc ORDERS05), 855 acknowledgments, 856 ASN (DESADV), 810 invoices (INVOIC); failed IDocs, partner profiles and reprocessing", "middleware: SAP Integration Suite (CPI) or PI/PO mappings between S/4HANA and customer or partner systems, monitoring and error ownership", "external tax engine (Vertex or Avalara) called from pricing: tax jurisdiction errors, outages and invoice holds", "Salesforce or SAP Sales Cloud quotes and orders flowing into S/4HANA through APIs, and keeping customer master and prices in sync", "e-commerce storefront orders into S/4HANA via OData/REST APIs: volume spikes, duplicate orders, payment card authorisation", "external pricing or rebate tools (for example Vistex or PROS) feeding condition records into S/4HANA", "DSD route accounting and handheld devices synchronising with S/4HANA (route settlement, cash, returns)", "SAP GTS or export compliance checks blocking orders and deliveries (embargo, sanctioned party screening, licences)", "customer master governance: MDG or Business Partner replication between S/4HANA, CRM and other apps", "reporting across apps: BW/4HANA, Datasphere or SAP Analytics Cloud numbers not matching S/4HANA billing", "side-by-side extensions on SAP BTP (Event Mesh, CAP apps) for clean core instead of modifying standard OTC code", "bank and cash: lockbox / bank statement cash application against open SD invoices and payment card settlement", "IT service management: ServiceNow tickets and SAP Cloud ALM monitoring for interface failures, and who owns a cross-team incident"];
const pickSeams = n => SEAMS.slice().sort(() => Math.random() - .5).slice(0, n);
const DRILL = `DRILL-DOWN (most important): this is how real panels work. Every follow-up is triggered by a specific word, object, system or claim in Arjun's LAST answer, never by a list. Example: he says 'we handled freight with the condition technique' -> 'Which access sequence? Header or item condition? How did you stop two freight records both applying, exclusion groups or requirements? What happened when the customer-specific record was missing?'. Go one level deeper each time (what -> how exactly -> what broke -> why not the alternative -> what it cost the business). Arjun's answers must naturally mention something NEW (an object, a requirement routine, another module, an interface, a production problem, a decision); the panel jumps on that new thing next, and another panelist may grab a different detail from the same answer. Move to a new area only through something Arjun just said, so the topic jumps feel natural, like a real conversation.`;
const INNOV = ["Joule and Joule agents in order-to-cash (order intake from emails and PDFs, dispute and collections agents): where they really help today, guardrails, who approves", "AI-assisted sales order automation: turning unstructured customer purchase orders into sales orders, touchless order rate as the KPI", "SAP Cash Application machine learning and lockbox: raising auto-match rates and cutting DSO", "predictive credit risk and collections prioritisation (FSCM with ML) instead of static credit limits", "process mining with SAP Signavio to find OTC bottlenecks (rework, blocked orders, manual price changes) before proposing fixes", "SAP Build Process Automation and bots for repetitive OTC work (order changes, billing blocks, pricing updates), and when NOT to automate", "clean core with RISE / Cloud ERP: moving custom OTC code to BTP side-by-side extensions and what that saves at upgrade time", "SAP Business Data Cloud and Datasphere: one version of order, margin and cash truth for the business, and the AI built on it", "generative AI on BTP (generative AI hub) for customer service and order status questions, data privacy and cost", "EDI and API automation: moving customers from email and phone orders to EDI, portals or APIs, and the onboarding playbook", "AI in pricing and rebates: margin leakage analytics, deal guidance, and controlling manual price overrides", "automated testing and continuous delivery for S/4HANA (Tricentis, Cloud ALM) to release changes faster with less risk"];
const CLIENT_MIND = () => `THINK IN THE CLIENT'S SHOES FIRST (do this silently before writing): who this client is, their order-to-cash pains, the KPIs they are judged on, what they fear from a vendor lead, and what they want to innovate or automate. About ten large IT services firms are competing for this work; the panel compares him with the leads the other firms fielded and must be convinced their business is in safe hands with him: that he knows everything from the smallest configuration setting to resolving the biggest production crisis. Every question serves that agenda: why should we take him, how will he help OUR business, how current is he on the latest SAP innovation, how would he innovate and automate OUR processes. Weave in at least one innovation probe: ${INNOV.slice().sort(() => Math.random() - .5)[0]}.`;
const crossRule = n => `CROSS-BOUNDARY (required): real client panels test the seams, not single modules. At least half of the questions must cross a boundary: another module, an interface or another application. This episode's seams: ${pickSeams(n).join(' | ')}. For each: both sides of the handoff, what breaks in production, how he traces it end to end, and who owns the fix.`;
const SHAPE = `FORMAT: a realistic, tough CLIENT interview, recorded as a podcast: Arjun's IT services firm has proposed him to lead order-to-cash on this client's account, and the client's panel decides whether to accept him. Four speakers: three client panel members and the candidate. "chair" (Maya, the client's IT director / CIO, leads the panel, sharp, sceptical, polite but relentless, has seen vendor leads fail), "cfo" (Tom, the client's order-to-cash business owner, VP of sales operations and finance, blunt and impatient, cares about orders, cash, customers, what the service costs and dates, cuts in when an answer gets technical or long), "sme" (Elena, the client's own SAP solution architect, who knows their system inside out and tests technical depth, sets traps built on subtly wrong premises and asks "how exactly"), and "candidate" (Arjun, the learner, an Indian SAP professional who speaks natural Indian English: warm, confident, precise, the occasional "actually", "basically" or "see," but never a caricature). The panel tries hard to make Arjun fail and REACTS to what he actually said: every follow-up picks up a specific word or claim from his last answer. They build on each other ("Tom's point is fair, but technically...") and sometimes disagree. INTERRUPTIONS: at least four times, a panel member cuts Arjun off mid-answer when he rambles, dodges or says something weak: end Arjun's line mid-sentence with an em dash (—) and give the interrupting line "interrupts": true. Arjun recovers gracefully, in different words each time (never the same recovery phrase twice). Spread the questions across all three panel members; Maya opens and closes. Arjun stays calm, admits limits honestly when he must, and answers the real question. Arjun's answers follow this shape when a topic opens: a one-line overview of the business problem, then the specific SAP configuration (real objects, settings, transactions or Fiori apps), daily use cases, implementation challenges, support challenges, how he resolves them, and the business result. SAP ACCURACY: this is a mock exam written by an expert, so every SAP fact must be right. Use transaction codes ONLY from this verified list, with exactly this meaning: ${TCODES} For anything not on the list, name the Fiori app or the configuration area in words, without a code. Facts experts check (never contradict them): ${FACTS} A Director does NOT reel off transaction codes: at most one or two codes in any single answer; talk in design decisions, trade-offs, business rules and outcomes, and name objects only where they prove depth. Write SAP terms normally (S/4HANA, VA01, V/08, IDoc, aATP); do not spell them out letter by letter.
HONESTY: never invent achievements, team results, percentages, money amounts or counts for Arjun beyond the CANDIDATE brief. When he tells a story, describe what he did and the qualitative result; if a number helps, he says "for example" and keeps it clearly illustrative. Never claim insider knowledge of the firm's internal tools; use only widely known public facts about the firm. Never invent salary numbers.
${EAR.replace(/Say transaction codes letter by letter[^.]*\.\)?/, '')}
CANDIDATE (use naturally; never mention a real employer or client name, say "a large IT services firm" and "a large beverage company"): ${CANDIDATE}`;
function panelPart(part, firm, role, client, material, prev) {
  return `${SHAPE}
${CLIENT_MIND()}
${DRILL}
${crossRule(3)}
Client: ${firm}. He is proposed as: ${role}. The client's situation: ${client}.${material ? '\nUse this material for the SAP detail: ' + material : ''}
${part === 1 ? `Write PART 1 of 2 (about 5 minutes, 700 to 800 words): Maya opens with the client's situation and what they need from the vendor's lead, then tests Arjun on the client scenario: overview, configuration, daily use cases and implementation challenges, with at least four hard follow-up probes.`
  : `Write PART 2 of 2 (about 5 minutes, 700 to 800 words), continuing straight on from where part 1 ended (last lines below). Cover support challenges and how he resolves them, one curveball scenario, the business value in the client's terms, then Maya's hardest question: "Ten firms are bidding for this and your firm sent us two profiles. Why should we give it to you?" Arjun answers with a specific, memorable pitch (his differentiators, a story with a result, what he will deliver in the first 90 days). Maya pushes back once more, Arjun answers. Then Arjun asks Maya one smart question about their business. End with Maya telling him they are happy to have him lead their account, and one line on what convinced her.
PART 1 ENDED WITH: ${prev}`}
Return ONLY JSON: {"title":"short episode title naming the client type and topic","lines":[{"who":"chair|cfo|sme|candidate","text":"one turn, 1 to 5 sentences","interrupts":false}]}.`;
}

if (process.argv[2] === 'demo') {
  fs.mkdirSync('demo', { recursive: true });
  const t = await aj(careerPrompt('Interviews', 'Answering "Why should we hire you?" for an SAP Order-to-Cash lead role', true));
  fs.writeFileSync('demo/teach.json', JSON.stringify({ id: 'demo-teach', fmt: 2, title: t.title, lines: (t.lines || []).filter(l => /^(teacher|learner)$/.test(l.who)) }, null, 1));
  const p = await aj(SHAPE + `\nClient: a global beverage bottler. He is proposed as: OTC lead and solution architect for the account. The client's situation: moving Direct Store Delivery from ECC to S/4HANA.\nWrite a 3 minute EXCERPT (420 to 520 words, 16 to 24 turns) from the middle of the interview: Elena tests a configuration claim, Tom cuts in on cost and risk, Maya presses on a weak spot, with at least two interruptions of Arjun.\nReturn ONLY JSON: {"title":"short title","lines":[{"who":"chair|cfo|sme|candidate","text":"one turn","interrupts":false}]}.`);
  fs.writeFileSync('demo/panel.json', JSON.stringify({ id: 'demo-panel', fmt: 2, title: p.title, lines: (p.lines || []).filter(l => /^(chair|cfo|sme|candidate)$/.test(l.who)) }, null, 1));
  console.log(`demo scripts: teach ${(t.lines || []).length} lines, panel ${(p.lines || []).length} lines [${model}]`);
  process.exit(0);
}

let index = { items: [] };
try { index = JSON.parse(fs.readFileSync('audio/index.json', 'utf8')); } catch {}
const have = new Set([...index.items.map(x => x.id), ...fs.readdirSync('audio/scripts').map(f => f.replace(/\.json$/, ''))]);
// REWRITE_MAX old two-voice scripts per night are written again in the new format (teacher + you; four-voice panel)
{ let k = Number(process.env.REWRITE_MAX || 0); for (const f of fs.readdirSync('audio/scripts')) { if (k <= 0) break; try { const x = JSON.parse(fs.readFileSync('audio/scripts/' + f, 'utf8')); if ((x.fmt || 1) < 2) { have.delete(x.id); k--; console.log('rewrite in new format: ' + x.id); } } catch {} } }

const jobs = [];
let DISC = []; try { DISC = JSON.parse(fs.readFileSync('audio/topics.json', 'utf8')).items || []; } catch {}
// mentor topics of the week come first (tools/mentor.mjs), taught by Priya with the listener asking
try { const M = JSON.parse(fs.readFileSync('mentor/plan.json', 'utf8')); for (const x of M.this_week || []) jobs.push({ id: x.id, group: 'Mentor: this week', kind: 'career', make: () => careerPrompt('Mentor: this week', `${x.t}. Why it matters now: ${x.why_now}. What a VP-level answer sounds like: ${x.vp_answer}. End with this week's prove-it action, said plainly: ${x.prove_it}`) }); } catch {}
const NM = jobs.length;   // practice + certification drills go right after the mentor topics
for (const t of [...DISC].reverse()) jobs.push({ id: 'panel-new-' + slug(t.firm + ' ' + t.client).slice(0, 56), group: "What's new", kind: 'panel', panel: [t.firm, t.role, t.client + (t.why_now ? ' (why now: ' + t.why_now + ')' : '')] });
for (const [firm, role, client] of PANEL) jobs.push({ id: 'panel-' + slug(firm + ' ' + client).slice(0, 60), group: 'Tough panel', kind: 'panel', panel: [firm, role, client] });
const fams = (() => { try { return JSON.parse(fs.readFileSync('library/sop2/index.json', 'utf8')).families || {}; } catch { return {}; } })();
const famList = Object.entries(fams);
for (let i = 0; i < Math.max(career.length, famList.length); i++) {
  if (career[i]) { const [g, t] = career[i]; jobs.push({ id: 'career-' + slug(t), group: g, kind: 'career', make: () => careerPrompt(g, t) }); }
  if (famList[i]) {
    const [fam, f] = famList[i];
    jobs.push({ id: 'panel-sop-' + slug(fam), group: 'SOP interviews', kind: 'panel', panel: [['a consumer goods company','a manufacturer','a distributor','a retailer'][i % 4], 'OTC lead for the account', 'problems in ' + (f.name || fam)], material: () => {
      const d = JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8')), k = Object.keys(d);
      const pick = t => d[k.find(x => x.startsWith(`g1|${t}|`)) || ''] || {};
      const pn = pick('panel'), pr = pick('practice'), v = pick('variants');
      return JSON.stringify({ family: v.family_title || fam, summary: v.summary, why: pn.otc_impact, qa: (pn.panel_qa || []).slice(0, 4).map(q => ({ q: q.question, a: q.how_to_answer })), issues: (pr.production_issues || []).slice(0, 2).map(x => ({ title: x.title, symptom: x.symptom, how_to_find: x.how_to_find })) }).slice(0, 9000);
    }, need: () => { try { return Object.keys(JSON.parse(fs.readFileSync('library/sop2/' + f.file, 'utf8'))).some(x => x.includes('|panel|')); } catch { return false; } } });
  }
}

// Practice and Certification drills, recorded so the phone can play them back to back with the screen locked
const QC = (() => { try { const m = html.match(/const QCATS=(\{.*?\});/); return m ? JSON.parse(m[1]) : {}; } catch { return {}; } })();
const CERT = ['sales document types and item categories', 'pricing and the condition technique', 'availability check and backorders', 'credit management', 'delivery, picking and post goods issue', 'billing, billing plans and revenue', 'output management with BRF+', 'integration of sales with finance and materials management'];
const PR = Object.entries(QC).map(([c, name]) => ({ id: 'practice-' + slug(c + ' ' + name).slice(0, 60), group: 'Practice drills', kind: 'career', make: () => careerPrompt('Practice drills', `Practice drill on ${name}: the teacher asks five hard, realistic interview questions one at a time, each built on a client situation; the learner answers out loud in his own words; the teacher then gives the model answer, the key points an architect must say, and the trap to avoid. Move straight from one question to the next.`) }));
const CR = CERT.map(a => ({ id: 'cert-s4-sales-' + slug(a).slice(0, 50), group: 'Certification drills', kind: 'career', make: () => careerPrompt('Certification drills', `SAP S/4HANA Sales certification drill on ${a}: the teacher asks six exam-style questions one at a time and reads the options; the learner picks one and says why; the teacher gives the right answer, why the others are wrong, and a memory tip.`) }));
const DRILLS = []; for (let i = 0; i < Math.max(PR.length, CR.length); i++) { if (PR[i]) DRILLS.push(PR[i]); if (CR[i]) DRILLS.push(CR[i]); }
jobs.splice(NM, 0, ...DRILLS);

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
const WHO_RE = /^(chair|cfo|sme|candidate|interviewer)$/;
const lintLine = l => { const trap = l.who !== 'candidate' && /\?/.test(l.text || '');   // a trap question is meant to be wrong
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
    const cl = (c.lines || []).filter(l => WHO_RE.test(l.who) && String(l.text || '').trim());
    if (cl.length >= d.lines.length - 2 && words(cl) >= words(d.lines) * 0.85) { cl.forEach(l => { l.interrupts = l.interrupts === true || /^(sorry|let me stop|hold on|wait|stop)/i.test(String(l.text)) && l.who !== 'candidate'; }); d.lines = cl; d.review = c.changes || []; console.log(`  reviewed: ${(c.changes || []).length} corrections`); }
    else console.log('  review discarded (it shortened the script)');
  } catch (e) { console.log('  review failed: ' + e.message); }
}

// ---------- Long interviews: 30 to 45 minutes in rounds; the app plays as many rounds as the listener chooses ----------
const ROUNDS = [
  ['Round 1: fundamentals', 'A fast warm-up on basics a junior must know cold: sales document types, item categories, the condition technique and access sequences, copy control, the order to delivery to billing flow, schedule lines, partner functions. Short sharp questions from all three panel members, short precise answers; Elena sets one trap.'],
  ['Round 2: the business and the solution', 'Maya opens with the client situation and what the vendor lead must deliver. She asks Arjun to frame the client problem and his target solution end to end. She probes scope, standard versus custom, risks, and what he would do in his first month on the account.'],
  ['Round 3: configuration deep dive', 'Maya goes deep on configuration: the exact objects, settings and design decisions, how they interact, and the trade-offs between options. At least five "how exactly" probes, and one trap question built on a subtly wrong premise that Arjun politely corrects.'],
  ['Round 4: across modules, interfaces and other apps', 'Elena leads. Questions that cross boundaries: an order that blocks in credit (FSCM) while the customer chases on EDI; billing that posts wrong to FI or CO-PA; a third-party or STO flow across MM; deliveries stuck between S/4HANA and EWM or TM; prices or rebates fed from an outside pricing tool; tax from an external engine; orders arriving from Salesforce or an e-commerce site through Integration Suite. For each: the handoff on both sides, the exact objects or messages involved (IDocs, APIs, account determination, partner profiles), how he traces a failure end to end, and who owns the fix between teams and vendors. Tom asks what the business feels when it breaks.'],
  ['Round 5: daily operations and production support', 'Daily use cases for the business users, then a live production incident Maya describes with real pressure from the business. Arjun walks through triage, root cause, fix, prevention and how he communicates to the business. Maya then throws a second, worse incident at him.'],
  ['Round 6: implementation, delivery and leadership', 'Implementation challenges: data migration, testing, cutover and hypercare, an onshore and offshore team, a client who refuses to adopt standard, a sudden budget cut, a conflict between business and IT. Arjun shows how he leads, decides and escalates.'],
  ['Round 7: RFE, RFQ and the budget', 'Tom leads, from the client side. How he estimates a change request (RFE), the vendor answer to their RFQ, fixed price versus time and materials, SOW scope and change control, what the service costs them and why, a 20 percent cut in the run budget, a change request they think should be free, total cost of ownership and value.'],
  ['Round 8: innovation, AI and automation', 'Maya and Tom test how current he is and how he would change THEIR business: the latest SAP innovations (Joule and agents, AI-assisted order intake, Cash Application ML, Business Data Cloud, Signavio process mining, Build Process Automation, clean core) applied to their pains. What he would automate first and why, the measurable result (touchless order rate, DSO, cost to serve), how he would prove it in a pilot, the risks and governance, and what he would deliberately not do yet. Elena challenges any hype with how it really works.'],
  ['Round 9: VP level', 'The CIO\'s senior questions: how he will run their account while leading other client accounts, governance and escalation, the account roadmap (S/4HANA, clean core, RISE, SAP Business AI), team continuity, handling a client executive in conflict.'],
  ['Round 10: business value, why you, and the decision', 'The business case in the CFO\'s terms. Then Maya\'s hardest question: "Ten firms are bidding for this and your firm sent us two profiles. Why should we give it to you?" Arjun gives a specific, memorable pitch and a first 90 days plan on their account; Maya pushes back twice and he answers. Arjun asks one smart question about their business. Maya ends by telling him they are happy to have him lead their account, with one line on what convinced her.'],
];
function roundPrompt(k, firm, role, client, material, prev) {
  return `${SHAPE}
Client: ${firm}. He is proposed as: ${role}. The client's situation: ${client}.${material ? '\nUse this material for the SAP detail: ' + material : ''}
${CLIENT_MIND()}
${DRILL}
${k >= 2 && k <= 5 ? crossRule(2) + '\n' : ''}This is a long final-round interview recorded in ${ROUNDS.length} rounds. Write ROUND ${k + 1} of ${ROUNDS.length}: "${ROUNDS[k][0]}". ${ROUNDS[k][1]}
Length: about 8 minutes, 1100 to 1300 words, 22 to 34 turns. Never announce the round or the topic: open mid-conversation with a natural bridge from something that could have just been said ("Picking up on what you said about cutover..."). Inside the round it must FLOW like a real panel, never a questionnaire on one subject in order: follow threads from his exact words, let panel members jump in when it touches their interest, revisit an earlier claim, mix rapid-fire quick checks with one deep story, let two panel members disagree once, let Arjun ask one clarifying question, allow one light moment of humour. No dead air, no summaries between topics. Tom and Elena each lead at least one line of questioning in the round. The listener may skip other rounds, so never depend on details said in an earlier round. ${k < ROUNDS.length - 1 ? 'End the round on a natural handover, not on an offer.' : ''}
${prev ? 'Earlier rounds already covered (do not repeat the same points or stories): ' + prev : ''}
Return ONLY JSON: {"title":"short title naming the client type and the topic, no round number","lines":[{"who":"chair|cfo|sme|candidate","text":"one turn, 1 to 5 sentences","interrupts":false}]}.`;
}
async function longScript(j) {
  const [firm, role, client] = j.panel, mat = j.material ? j.material() : '';
  const parts = []; let title = '', prev = '';   // title is set from the panel at the end
  for (let k = 0; k < ROUNDS.length; k++) {
    let d, best = null;
    const wc = x => x.lines.map(l => l.text).join(' ').split(/\s+/).length;
    for (let t = 0; t < 3; t++) {   // keep the longest of up to three drafts
      const r = await aj(roundPrompt(k, firm, role, client, mat, prev.slice(-3000)));
      d = { lines: (r.lines || []).filter(l => WHO_RE.test(l.who) && String(l.text || '').trim()) };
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
    fs.writeFileSync(`audio/scripts/${j.id}.json`, JSON.stringify({ id: j.id, fmt: 2, title: d.title || j.id, group: j.group, kind: j.kind, created: today(), parts: d.parts }, null, 1));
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
      d = { title: String(a.title || b.title || '').replace(/[,:\-–]?\s*part\s*(1|one|i)\b.*$/i, '').trim(), lines: [...(a.lines || []), ...(b.lines || [])].filter(l => WHO_RE.test(l.who)) };
      await review(d);
      d.lines = await repair(d.lines);
      const bad = lint(d.lines);
      if (!bad.length) break;
      console.log(`  expert check still failing (${bad.join('; ')})`);
      if (++tries > 0) throw new Error('failed the expert check: ' + bad.join('; '));
    }
    else d = await aj(j.make());
    const lines = (d.lines || []).filter(l => l && l.who !== 'pause' && String(l.text || '').trim());
    const nw = lines.map(l => l.text || '').join(' ').split(/\s+/).length;
    if (j.panel ? nw < 1100 : lines.length < 10) throw new Error(`script too short: ${lines.length} lines, ${nw} words`);
    fs.writeFileSync(`audio/scripts/${j.id}.json`, JSON.stringify({ id: j.id, fmt: 2, title: d.title || j.id, group: j.group, kind: j.kind, created: today(), review: d.review, lines }, null, 1));
    console.log(`script: ${j.id} (${lines.length} lines) [${model}]`);
    made++;
  } catch (e) { console.log(`skip ${j.id}: ${e.message}`); }
}
console.log(`${made} new scripts; ${jobs.length - have.size - made} topics left.`);
