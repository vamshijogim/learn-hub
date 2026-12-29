/* wordmap.js: a map of words that belong together, a word list, and cards that come back when you are about to forget them (12/26).
   No AI, no network. WORDMAP.mount(box, { set: 'otc'|'eng'|'bio', speak }). What you know and the words you add stay on this device. */
(function () {
  'use strict';
  // key | word | picture | meaning in plain words | linked keys
  const D = { otc: ['Order to cash', 'cust', `cust|Customer|🏬|The company that buys. SAP keeps its address, prices and payment terms in one record, the business partner.|so,price,credit,ar
quote|Quotation|📄|A written offer: these goods, this price, until this day.|cust,so,price
so|Sales order|📝|The customer said yes. It says what, how many, what price and when.|quote,price,atp,credit,dlv,otype,edi
otype|Order type|🏷️|A setting that decides how an order behaves: a normal order, a rush order or a return.|so,ret
price|Pricing|💲|SAP builds the price in steps: list price, then discounts, freight and tax.|so,cond,bill
cond|Condition record|🗂️|One saved price or discount, with the dates it is good for. Pricing looks it up.|price,cust
atp|Availability check|🔍|Can we promise it for that day? SAP counts stock and what is on the way.|so,plant,sched
sched|Schedule line|📅|The day and quantity SAP can confirm for one order line.|atp,dlv
credit|Credit check|🚦|Does this customer already owe too much? If yes, the order waits.|so,cust,ar
plant|Plant|🏭|A place where stock is kept or goods are made: a factory, a warehouse or a store.|atp,ship,pick
ship|Shipping point|🚚|The place that prepares and sends a delivery.|dlv,plant
dlv|Delivery|📦|The paper for the warehouse: pick this, pack it, send it there.|so,pick,ship,gi
pick|Picking and packing|🧺|Taking the goods from the shelf and putting them in a box.|dlv,gi,plant
gi|Goods issue|✅|The goods leave. Stock goes down and the cost is booked at the same moment.|pick,bill,cogs
cogs|Cost of goods sold|⚖️|What the sold goods cost the company.|gi,rev
bill|Billing document|🧾|The invoice. It takes quantities from the delivery and prices from the order.|gi,price,rev,ar,out
rev|Revenue account|📈|The account where the sale is counted as income. SAP finds it by a rule, called account determination.|bill,cogs
ar|Accounts receivable|📒|The list of who owes us money, and since when.|bill,pay,dun,credit
pay|Incoming payment|💵|The customer pays. The open invoice is closed.|ar
dun|Dunning|✉️|Polite, then firmer reminders for a late invoice.|ar,cust
ret|Return and credit memo|↩️|Goods come back, or we charged too much. A credit memo gives the money back.|otype,bill,ar
out|Output|🖨️|How a document reaches the customer: print, email or an electronic message.|bill,edi
edi|EDI and IDoc|🔌|Computers sending orders and invoices to each other. In SAP the message is called an IDoc.|so,out`],
    eng: ['Engineering', 'force', `force|Force|👉|A push or a pull. Measured in newtons.|mass,acc,torque,press,work,fric,stress
mass|Mass|🧱|How much stuff is in a thing. It is the same on the Moon.|force,acc,dens
acc|Acceleration|🏎️|How fast the speed changes. Force divided by mass.|force,mass,vel
vel|Velocity|🧭|Speed with a direction.|acc,vec,energy
vec|Vector|↗️|A number with a direction, drawn as an arrow. Force and velocity are vectors.|vel,force
torque|Torque|🔧|A turning push: force times the distance from the center. A longer wrench gives more.|force,gear,lever,power
lever|Lever|⚖️|A bar on a pivot. It trades distance for force.|torque,work
gear|Gear|⚙️|A toothed wheel. A big one driven by a small one turns slower, with more torque.|torque,fric,cad
fric|Friction|🧤|The force that fights sliding. It stops cars, and it wastes energy in machines.|force,heat,gear
work|Work|🏋️|Force times the distance moved. Holding a box still is zero work.|force,energy,lever
energy|Energy|🔋|The ability to do work. It changes form, but it is never lost.|work,power,heat,vel
power|Power|⚡|How fast work is done. Measured in watts.|energy,torque,eff
eff|Efficiency|📊|Useful energy out, divided by energy in. It is always below 100 percent.|power,heat,energy
heat|Heat|🔥|Energy that moves from a hot thing to a cold thing.|energy,fric,eff
press|Pressure|🎈|Force spread over an area. A sharp knife has a small area, so high pressure.|force,stress
stress|Stress|🌉|Force inside a material, for each bit of its area.|force,strain,mat,press
strain|Strain|📏|How much something stretches, compared to its length.|stress,mat
mat|Material strength|🔩|How much stress a material takes before it bends for good or breaks.|stress,strain,dens,tol
dens|Density|🧊|Mass in a given space. Ice floats because it is less dense than water.|mass,mat
cad|CAD model|🖥️|A 3D drawing on the computer, exact enough to build from.|tol,proto,gear
tol|Tolerance|🎯|How far a part may be off and still fit.|cad,mat,proto
proto|Prototype|🛠️|A first version made to learn what is wrong with the idea.|cad,tol`],
    bio: ['Biology and medicine', 'cell', `cell|Cell|🔵|The smallest living unit. Your body has trillions of them.|nuc,memb,mito,tissue,prot
nuc|Nucleus|🧿|The part of the cell that holds the DNA.|cell,dna
dna|DNA|🧬|The long molecule that carries the instructions for building you.|nuc,gene
gene|Gene|📜|One piece of DNA. Many genes are the instructions for one protein.|dna,prot
prot|Protein|🧩|A folded chain that does the jobs in a cell: builds, moves, carries.|gene,enz,anti,cell
enz|Enzyme|✂️|A protein that makes a chemical change happen faster.|prot,glu
memb|Cell membrane|🚪|The thin wall that decides what gets in and out.|cell,glu
mito|Mitochondria|🔋|Where the cell turns sugar and oxygen into usable energy.|cell,atp,oxy
atp|ATP|⚡|The small molecule cells spend as energy.|mito,glu
glu|Glucose|🍞|A simple sugar. The main fuel for cells.|atp,ins,memb,enz
ins|Insulin|🔑|A hormone that lets cells take in glucose.|glu,horm
horm|Hormone|📨|A chemical message that travels in the blood.|ins,blood,homeo
tissue|Tissue|🧵|Many similar cells working together, like muscle.|cell,organ
organ|Organ|🫁|Tissues joined for one job, like the heart or a lung.|tissue,heart,lung
heart|Heart|❤️|A muscle that pumps blood to the lungs and the body.|organ,blood
lung|Lungs|🌬️|Where oxygen enters the blood and carbon dioxide leaves.|organ,oxy
oxy|Oxygen|💨|The gas cells need to release energy from food.|lung,rbc,mito
blood|Blood|🩸|The liquid that carries oxygen, food, waste and defenders.|heart,rbc,wbc,horm
rbc|Red blood cell|🔴|Carries oxygen, using a protein called hemoglobin.|blood,oxy
wbc|White blood cell|🛡️|Finds and fights germs.|blood,anti,bact,virus
anti|Antibody|🎣|A protein that sticks to one kind of germ, so it can be caught.|wbc,prot,vac
vac|Vaccine|💉|Shows the body a safe piece of a germ, so it is ready later.|anti,virus,bact
virus|Virus|👾|Not a cell. It needs your cells to make copies. Antibiotics do not work on it.|wbc,vac,cell
bact|Bacteria|🦠|Tiny living cells. Most are harmless or helpful; some cause disease.|wbc,vac
neu|Neuron|🧠|A nerve cell that sends fast electric messages.|cell,homeo
homeo|Homeostasis|🌡️|Keeping the inside of the body steady: heat, water, sugar.|horm,neu,ins`] };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), WAIT = [0, 1, 3, 7, 21];
  function load(set) { const [name, first, t] = D[set], W = t.split('\n').map(l => { const p = l.split('|'); return { k: p[0], w: p[1], i: p[2], m: p[3], l: p[4].split(',') }; }), by = {}; W.forEach(x => by[x.k] = x); W.forEach(x => x.l.forEach(y => { if (by[y] && !by[y].l.includes(x.k)) by[y].l.push(x.k); })); return { name, first, W, by }; }
  function css() { if (document.getElementById('wm-css')) return; const s = document.createElement('style'); s.id = 'wm-css'; s.textContent = `
.wm{font-size:16px;line-height:1.5;color:inherit;text-align:left}.wm *{box-sizing:border-box}.wm p{margin:0 0 10px;color:inherit}.wm h3{margin:0 0 6px;font-size:21px;line-height:1.25;color:inherit;letter-spacing:0;text-transform:none}.wm .m{font-size:15px;opacity:.82}
.wm button{font:600 15px/1.25 inherit;font-family:inherit;min-height:46px;padding:9px 16px;border-radius:14px;border:0!important;background:rgba(120,120,128,.18)!important;color:inherit!important;cursor:pointer;margin:0;width:auto;box-shadow:none!important;text-transform:none;letter-spacing:0}.wm button.g,.wm button[aria-selected=true]{background:#0a5fc2!important;color:#fff!important}.wm button:focus-visible,.wm input:focus-visible{outline:3px solid #3f8ef0;outline-offset:2px}
.wm .r{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.wm label{display:grid;gap:4px;font-weight:600;font-size:15px;margin:0 0 12px;color:inherit}.wm input{font:400 16px/1.4 inherit;font-family:inherit;min-height:46px;width:100%;padding:8px 12px;border-radius:12px;border:1px solid rgba(120,120,128,.6)!important;background:transparent!important;color:inherit!important;margin:0}
.wm .mp{position:relative;height:430px;max-width:720px;margin:6px auto 12px}.wm .mp svg{position:absolute;inset:0;width:100%;height:100%}.wm .mp line{stroke:currentColor;opacity:.45;stroke-width:2;stroke-dasharray:6 6;animation:wmf 1.2s linear infinite}@keyframes wmf{to{stroke-dashoffset:-12}}
.wm .mp button{position:absolute;transform:translate(-50%,-50%);width:104px;min-height:66px;padding:6px 4px;font-size:13px;display:grid;gap:2px;place-items:center;align-content:center;border-radius:18px;background:#e8eefc!important;color:#14213d!important;animation:wmp .35s ease-out}.wm .mp button i{font-style:normal;font-size:22px;line-height:1}.wm .mp button.c{width:128px;min-height:88px;font-size:15px;background:#0a5fc2!important;color:#fff!important;z-index:1}.wm .mp button.c i{font-size:30px}@keyframes wmp{from{opacity:0;transform:translate(-50%,-50%) scale(.6)}}
.wm .w1{display:grid;grid-template-columns:36px minmax(0,1fr);gap:0 10px;padding:12px 0;border-top:1px solid rgba(120,120,128,.35)}.wm .w1>i{font-style:normal;font-size:24px}.wm .cd{border:2px solid #0a5fc2;border-radius:22px;padding:24px 18px;text-align:center;min-height:230px;display:grid;place-content:center;gap:8px}.wm .cd i{font-style:normal;font-size:54px;line-height:1.1}.wm .cd h3{font-size:25px}.wm [role=status]{min-height:1.5em}
@media(max-width:480px){.wm .mp{height:470px}.wm .mp.many{height:600px}.wm .mp button{width:98px}.wm .mp button.c{width:112px}}@media(prefers-reduced-motion:reduce){.wm .mp line,.wm .mp button{animation:none}}`; document.head.append(s); }
  function mount(box, o) {
    css(); const S = load(o.set), K = 'wm.v1.' + o.set, E = document.createElement('div'); E.className = 'wm'; box.replaceChildren(E); let tab = 'map', at = S.first, find = '', Q = null, show = false, msg = '', gone = null, add = false;
    const get = () => { try { const v = JSON.parse(localStorage.getItem(K) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }, put = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch (e) {} };
    const mine = () => (Array.isArray(get().own) ? get().own : []).filter(x => x && x.w && x.m), all = () => S.W.concat(mine().map(x => ({ ...x, i: '✏️', l: [], own: 1 }))), due = () => { const s = get().s || {}, t = day(); return all().filter(x => { const y = s[x.k]; return y && y[1] <= t || !y; }); }, known = () => Object.values(get().s || {}).filter(x => x[0] >= 3).length;
    const speak = t => { if (o.speak) return o.speak(t); if (/^\/(vibha|jeevika)\//.test(location.pathname)) return; try { speechSynthesis.cancel(); const v = speechSynthesis.getVoices().find(v => /^en/i.test(v.lang) && /natural|neural|premium|enhanced/i.test(v.name)); if (!v) return; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; speechSynthesis.speak(u); } catch (e) {} }, b = (a, t, c, x) => `<button type="button" data-a="${a}"${c ? ` class="${c}"` : ''}${x || ''}>${t}</button>`;
    const V = {
      map() { const c = S.by[at], N = c.l.map(k => S.by[k]).filter(Boolean).slice(0, 8), n = N.length, P = N.map((x, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [50 + 34.5 * Math.cos(a), 50 + 40 * Math.sin(a)]; });
        return `<p class="m">Tap a word near the middle one. It moves to the center and shows what belongs to it.</p><div class="mp${n > 6 ? ' many' : ''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${P.map(p => `<line x1="50" y1="50" x2="${p[0]}" y2="${p[1]}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>${b('say', `<i aria-hidden="true">${c.i}</i>${esc(c.w)}`, 'c', ` style="left:50%;top:50%" data-k="${c.k}" aria-label="${esc(c.w)}, read aloud"`)}${N.map((x, i) => b('go', `<i aria-hidden="true">${x.i}</i>${esc(x.w)}`, '', ` style="left:${P[i][0]}%;top:${P[i][1]}%" data-k="${x.k}"`)).join('')}</div><div aria-live="polite"><h3>${esc(c.w)}</h3><p>${esc(c.m)}</p></div><div class="r">${b('say', '🔊 Read it', '', ` data-k="${c.k}"`)}${at !== S.first ? b('go', 'Back to the start', '', ` data-k="${S.first}"`) : ''}</div>`; },
      list() { const f = find.toLowerCase(), L = all().filter(x => !f || (x.w + ' ' + x.m).toLowerCase().includes(f)).sort((p, q) => p.w.localeCompare(q.w)); return `<label>Find a word<input name="f" type="search" value="${esc(find)}" placeholder="e.g. ${esc(S.W[4].w.toLowerCase())}" enterkeyhint="search"></label><div class="r"><button type="button" data-a="find">Search</button><span class="fs" role="status"></span></div>${add ? `<label>Word<input name="w" maxlength="40"></label><label>What it means, in your own words<input name="d" maxlength="200"></label><div class="r">${b('save', 'Save the word', 'g')}${b('noadd', 'Cancel')}</div>` : `<div class="r">${b('add', 'Add my own word')}</div>`}<div class="wl">${rows(L)}</div>`; },
      card() { if (!Q) Q = due().slice(0, 10); const x = Q[0], n = due().length; if (!x) return `<div class="cd"><i aria-hidden="true">🎉</i><h3>Done for now</h3><p>${known()} of ${all().length} words are safe in your head. ${n ? n + ' more are ready.' : 'The next ones come back on their day.'}</p></div><div class="r">${n ? b('more', 'Ten more', 'g') : b('again', 'Practise anyway', 'g')}</div>`;
        return `<p class="m">${Q.length} left in this round. ${known()} of ${all().length} words known well.</p><div class="cd" aria-live="polite">${show ? `<i aria-hidden="true">${x.i}</i><h3>${esc(x.w)}</h3><p>${esc(x.m)}</p>` : `<i aria-hidden="true">${x.i}</i><h3>${esc(x.w)}</h3><p class="m">Say what it means, out loud. Then turn the card.</p>`}</div><div class="r">${show ? b('yes', 'I knew it', 'g') + b('no', 'Not yet') + b('say', '🔊 Read it', '', ` data-k="${x.k}"`) : b('turn', 'Turn the card', 'g')}</div>`; } };
    const rows = L => L.length ? L.map(x => `<div class="w1"><i aria-hidden="true">${x.i}</i><div><b>${esc(x.w)}</b><p style="margin:0">${esc(x.m)}</p>${x.own ? `<div class="r">${b('del', 'Remove', '', ` data-k="${esc(x.k)}" aria-label="Remove ${esc(x.w)}"`)}</div>` : `<div class="r">${b('onmap', 'Show on the map', '', ` data-k="${x.k}" aria-label="Show ${esc(x.w)} on the map"`)}</div>`}</div></div>`).join('') : '<p>No such word yet. You can add it.</p>';
    function draw() { E.innerHTML = `<div class="r" role="tablist" aria-label="Word map">${[['map', '🕸️ Map'], ['list', '📖 Words'], ['card', '🃏 Cards']].map(t => `<button type="button" role="tab" data-t="${t[0]}" aria-selected="${tab === t[0]}">${t[1]}</button>`).join('')}</div>${V[tab]()}${gone ? `<div class="r">${b('undo', 'Undo: put it back')}</div>` : ''}<p class="m" role="status">${esc(msg)}</p>`; msg = ''; const f = E.querySelector('[name=f]'); if (f) f.oninput = () => { find = f.value; E.querySelector('.fs').textContent = ''; const l = all().filter(x => (x.w + ' ' + x.m).toLowerCase().includes(find.toLowerCase())).sort((p, q) => p.w.localeCompare(q.w)); E.querySelector('.wl').innerHTML = rows(l); }; }
    const mark = ok => { const x = Q.shift(), g = get(), s = g.s || {}, c = s[x.k] ? s[x.k][0] : 0, n = ok ? Math.min(4, c + 1) : 0; s[x.k] = [n, day() + WAIT[n]]; g.s = s; put(g); if (!ok) Q.push(x); show = false; draw(); };
    const A = { find() { const f = E.querySelector('[name=f]'), n = all().filter(x => (x.w + ' ' + x.m).toLowerCase().includes(f.value.trim().toLowerCase())).length; f.oninput(); E.querySelector('.fs').textContent = !f.value.trim() ? 'Type a word first.' : n ? `✅ ${n} ${n === 1 ? 'word' : 'words'} found` : 'Nothing found. Try a shorter word.'; f.blur(); }, go(e) { at = e.k; gone = null; draw(); }, onmap(e) { tab = 'map'; at = e.k; draw(); E.scrollIntoView({ block: 'start' }); }, say(e) { const x = all().find(y => y.k === e.k); if (x) speak(x.w + '. ' + x.m); }, turn() { show = true; draw(); }, yes() { mark(true); }, no() { mark(false); }, more() { Q = null; draw(); }, again() { Q = all().slice().sort(() => Math.random() - .5).slice(0, 10); draw(); },
      add() { add = true; gone = null; draw(); E.querySelector('[name=w]').focus(); }, noadd() { add = false; draw(); }, save() { const w = E.querySelector('[name=w]').value.trim(), m = E.querySelector('[name=d]').value.trim(), st = t => { E.querySelector('[role=status]').textContent = t; }; if (!w || !m) return st('Type the word and what it means.'); if (all().some(x => x.w.toLowerCase() === w.toLowerCase())) return st('That word is already here.'); const g = get(); g.own = mine().concat({ k: 'o' + Date.now().toString(36), w, m }).slice(-300); put(g); add = false; Q = null; msg = 'Saved. It is in the cards too.'; draw(); },
      del(e) { const g = get(); gone = mine().find(x => x.k === e.k); g.own = mine().filter(x => x.k !== e.k); put(g); Q = null; msg = 'Removed.'; draw(); }, undo() { const g = get(); g.own = mine().concat(gone); put(g); gone = null; draw(); } };
    E.addEventListener('click', e => { const x = e.target.closest('button'); if (!x || !E.contains(x)) return; if (x.dataset.t) { tab = x.dataset.t; show = false; gone = null; add = false; draw(); E.querySelector(`[data-t=${tab}]`).focus({ preventScroll: true }); return; } const k = x.dataset, f = A[k.a]; if (!f) return; f(k); if (!E.contains(document.activeElement)) { const n = E.querySelector('.mp .c') || E.querySelector('button.g') || E.querySelector('[aria-selected=true]'); if (n) n.focus({ preventScroll: true }); } });
    E.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'd') { e.preventDefault(); A.save(); } if (e.key === 'Enter' && e.target.name === 'f') { e.preventDefault(); A.find(); } }); draw(); return { tab: t => { tab = t; draw(); } }; }
  const API = { mount, load, D }; if (typeof module !== 'undefined') module.exports = API; if (typeof window !== 'undefined') window.WORDMAP = API;
})();
