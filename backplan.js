/* backplan.js: "Plan back from a date". Say what is due and when; it works back to today and gives one step at a time.
   Fall behind and the steps left are spread again by themselves. No AI, no internet, nothing leaves the device. Shared by Study Notes and both girls' Study rooms.
   Idea: work backwards from the goal (Mansel Scheffel). API: BACK.html(scope, 'work'|'school') draws it; BACK.spread() is the date maths. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = {
    essay: ['Essay or written answer', ['Read the question twice. Write down every part it asks for', 'Write 3 rough lines for each part', 'Write the whole first draft. Do not fix it yet', 'Read it again. Move the best moment to the top', 'Cut it to the word limit and read it aloud', 'Ask one person you trust to read it', 'Fix it, then check the form and the papers']],
    apply: ['Application', ['List everything it asks for: papers, answers, people', 'Ask the people who must write or sign something', 'Collect the papers in one folder', 'Write the first draft of every answer', 'Fill in the form and stop before the last button', 'Ask one person to check it with you', 'Remind the people who have not answered yet']],
    project: ['Project', ['Write one line: what does finished look like?', 'List the parts and what you still need', 'Do the hardest part first, roughly', 'Finish the other parts', 'Put it together and try it once', 'Fix the two worst things', 'Practise showing it out loud']],
    talk: ['Interview or talk', ['Write down who will be there and what they want to know', 'List five questions you expect', 'Write a short, true story for each question', 'Say the answers aloud, standing up', 'Do one practice run with another person', 'Fix the answer that felt weakest', 'Get clothes, papers and the way there ready']],
    exam: ['Exam', ['List every topic in the exam', 'Mark each topic green, yellow or red', 'Study the red topics', 'Do practice questions on red and yellow', 'Take one full practice test with a clock', 'Go over every mistake', 'Light review and early to bed']],
    work: ['Work delivery', ['Write one line: what must be true on that day?', 'List who must decide, build or sign, with a name for each', 'Agree the scope and say what is out', 'Finish the riskiest part first', 'Show it to the client while it can still change', 'Test it with real data and real people', 'Get the written yes and send the plan for the day']],
    other: ['Something else', ['Write one line: what does finished look like?', 'List the steps and who can help', 'Do the hardest step first', 'Do half of what is left', 'Do the other half', 'Check it against your first line']]
  };
  const KIND = { work: ['work', 'talk', 'exam', 'apply', 'essay', 'project', 'other'], school: ['essay', 'apply', 'project', 'talk', 'exam', 'other'] };
  const LAST = 'Hand it in, then save the proof';
  /* dates: plain calendar days, safe across clock changes */
  const iso = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  const day = s => { const p = String(s).split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); }, plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5), good = s => /^\d{4}-\d\d-\d\d$/.test(s) && iso(day(s)) === s;
  const nice = s => day(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  /* n steps left, from today to due. The last step lands early when there is room; a tick today moves the next step to tomorrow. */
  function spread(n, today, due, tickedToday) {
    const left = gap(today, due); if (n < 1 || left < 0) return []; const end = left - (left >= 10 ? 2 : left >= 4 ? 1 : 0), from = tickedToday && n > 1 && end > 0 ? 1 : 0, span = Math.max(0, end - from);
    if (n === 1) return [plus(today, end)]; const o = []; for (let i = 0; i < n; i++) o.push(plus(today, from + Math.round(i * span / (n - 1)))); return o; }
  function plan(p, today) {
    const L = p.s.map((s, i) => ({ i, t: s.t, done: s.d || '' })), R = L.filter(s => !s.done), D = spread(R.length, today, p.due, L.some(s => s.done === today)); R.forEach((s, i) => { s.on = D[i] || ''; });
    const left = gap(today, p.due), now = R.filter(s => s.on && s.on <= today).length;
    return { L, left, next: R[0] || null, n: L.length - R.length, say: !R.length ? 'Finished. Well done.' : left < 0 ? 'The date has passed. Pick a new date, or delete the plan.' : (left === 0 ? 'Due today.' : left === 1 ? 'Due tomorrow.' : left + ' days left.') + (now > 1 ? ' Tight: ' + now + ' steps today.' : R[0].on > today ? ' Nothing to do today.' : ' One step today.') }; }
  if (typeof module !== 'undefined') module.exports = { spread, plan, plus, gap, T };
  if (typeof document === 'undefined') return;

  const key = sc => 'bk.v1.' + sc, U = {}; // U: what is open, per scope
  function get(sc) { try { const a = JSON.parse(localStorage.getItem(key(sc)) || '[]'); return Array.isArray(a) ? a.filter(p => p && p.id && good(p.due) && Array.isArray(p.s) && p.s.every(s => s && typeof s.t === 'string')) : []; } catch (e) { return []; } }
  function put(sc, a) { try { localStorage.setItem(key(sc), JSON.stringify(a.slice(0, 12))); return true; } catch (e) { return false; } }
  function inner(sc, k) {
    const u = U[sc] = U[sc] || {}, A = get(sc).sort((a, b) => a.due < b.due ? -1 : 1), t = iso(new Date()), add = !A.length || u.add; let h = '';
    if (add) h += `<label>What is due?<input data-bk-t maxlength="70" autocomplete="off" value="${esc(u.t || '')}" placeholder="${k === 'school' ? 'e.g. Scholarship essay' : 'e.g. Go-live of the order project'}"></label><label>When is it due?<input type="date" data-bk-d min="${t}" value="${esc(u.d || '')}"></label><p class="bk-l">What kind is it?</p><div class="bk-c">${KIND[k].map(x => `<button type="button" data-bk="kind" data-v="${x}" aria-pressed="${(u.k || KIND[k][0]) === x}">${T[x][0]}</button>`).join('')}</div><div class="bk-c"><button type="button" class="go" data-bk="make">Make my plan</button>${A.length ? '<button type="button" data-bk="noadd">Cancel</button>' : ''}</div>`;
    h += `<p role="status" class="bk-m">${esc(u.say || '')}</p>`;
    if (u.gone) h += `<div class="bk-c"><button type="button" data-bk="undo">Undo delete</button></div>`;
    A.forEach(p => { const P = plan(p, t), open = u.open === p.id || A.length === 1;
      h += `<div class="bk-p"><b class="bk-h">${esc(p.t)}</b><span class="bk-s">Due ${esc(nice(p.due))}. ${esc(P.say)}</span><i class="bk-b"><u style="width:${Math.round(100 * P.n / P.L.length)}%"></u></i>`;
      if (P.next && P.left >= 0) h += `<div class="bk-n"><small>${P.next.on <= t ? 'Do this today' : 'Next, ' + esc(nice(P.next.on))}</small><b>${esc(P.next.t)}</b><button type="button" class="go" data-bk="tick" data-p="${esc(p.id)}" data-i="${P.next.i}">Done</button></div>`;
      if (open) h += `<ol>${P.L.map(s => `<li class="${s.done ? 'ok' : ''}"><button type="button" data-bk="tick" data-p="${esc(p.id)}" data-i="${s.i}" aria-pressed="${!!s.done}"><i aria-hidden="true">${s.done ? '✓' : ''}</i><span>${esc(s.t)}</span><em>${s.done ? 'Done' : s.on ? esc(nice(s.on)) : ''}</em></button></li>`).join('')}</ol><label>Add your own step<input data-bk-a="${esc(p.id)}" maxlength="120" autocomplete="off" placeholder="It goes in before the last step"></label><div class="bk-c"><button type="button" data-bk="step" data-p="${esc(p.id)}">Add step</button></div><label>Move the date<input type="date" data-bk-m="${esc(p.id)}" min="${t}" value="${esc(p.due)}"></label><div class="bk-c">${A.length > 1 ? '<button type="button" data-bk="shut">Hide steps</button>' : ''}<button type="button" data-bk="del" data-p="${esc(p.id)}">Delete plan</button></div>`;
      else h += `<div class="bk-c"><button type="button" data-bk="open" data-p="${esc(p.id)}">Show all ${P.L.length} steps</button></div>`;
      h += '</div>'; });
    if (!add) h += '<div class="bk-c"><button type="button" class="go" data-bk="add">Plan another date</button></div>';
    return h + '<p class="bk-s">Saved on this device only. If you miss a day, the steps left are spread again by themselves.</p>'; }
  function html(sc, k) { css(); k = k === 'school' ? 'school' : 'work'; return `<div class="bk" data-back="${esc(sc)}" data-k="${k}">${inner(sc, k)}</div>`; }
  function paint(b) { b.innerHTML = inner(b.dataset.back, b.dataset.k); }
  const said = (b, t) => { U[b.dataset.back].say = t; paint(b); };
  document.addEventListener('input', e => { const b = e.target.closest && e.target.closest('[data-back]'); if (!b) return; const u = U[b.dataset.back]; if (!u) return; if (e.target.matches('[data-bk-t]')) u.t = e.target.value; if (e.target.matches('[data-bk-d]')) u.d = e.target.value; });
  document.addEventListener('change', e => { const m = e.target.closest && e.target.closest('[data-bk-m]'); if (!m) return; const b = m.closest('[data-back]'), sc = b.dataset.back, A = get(sc), p = A.find(x => x.id === m.dataset.bkM); if (!p || !good(m.value)) return; if (gap(iso(new Date()), m.value) < 0) return said(b, 'Pick today or a later day.'); p.due = m.value; put(sc, A); said(b, 'Date moved. The steps are spread again.'); });
  document.addEventListener('click', e => {
    const x = e.target.closest && e.target.closest('[data-bk]'); if (!x) return; const b = x.closest('[data-back]'); if (!b) return; const sc = b.dataset.back, u = U[sc] = U[sc] || {}, A = get(sc), p = A.find(q => q.id === x.dataset.p), t = iso(new Date()), a = x.dataset.bk; u.say = ''; if (a !== 'undo' && a !== 'del') u.gone = null;
    if (a === 'kind') u.k = x.dataset.v;
    else if (a === 'add') u.add = 1; else if (a === 'noadd') u.add = 0; else if (a === 'open') u.open = p.id; else if (a === 'shut') u.open = '';
    else if (a === 'make') { const n = String(u.t || '').trim(), d = u.d || ''; if (!n) u.say = 'Type what is due first.'; else if (!good(d)) u.say = 'Pick the date it is due.'; else if (gap(t, d) < 0) u.say = 'That date has passed. Pick today or a later day.'; else if (A.length >= 12) u.say = 'You have 12 plans. Delete one you finished first.';
      else { const id = 'b' + Date.now().toString(36); A.push({ id, t: n.slice(0, 70), due: d, k: u.k || KIND[b.dataset.k][0], s: T[u.k || KIND[b.dataset.k][0]][1].concat(LAST).map(s => ({ t: s })) }); if (put(sc, A)) { u.t = u.d = ''; u.add = 0; u.open = id; u.say = 'Plan made. Start with the first step.'; } else u.say = 'This device has no room to save it.'; } }
    else if (a === 'tick' && p) { const s = p.s[+x.dataset.i]; if (s) { s.d = s.d ? '' : t; put(sc, A); } }
    else if (a === 'step' && p) { const v = b.querySelector(`[data-bk-a="${CSS.escape(p.id)}"]`).value.trim(); if (!v) u.say = 'Type the step first.'; else if (p.s.length >= 30) u.say = 'That is enough steps for one plan.'; else { p.s.splice(p.s.length - 1, 0, { t: v.slice(0, 120) }); put(sc, A); u.say = 'Step added.'; } }
    else if (a === 'del' && p) { u.gone = p; put(sc, A.filter(q => q !== p)); u.say = 'Plan deleted.'; }
    else if (a === 'undo' && u.gone) { put(sc, A.concat(u.gone)); u.gone = null; u.say = 'Plan is back.'; }
    paint(b); const m = b.querySelector('.bk-m'); if (u.say && m && m.scrollIntoView) m.scrollIntoView({ block: 'nearest' }); });
  function css() { if (document.getElementById('bk-css')) return; const s = document.createElement('style'); s.id = 'bk-css'; s.textContent = `.bk{line-height:1.45}.bk label,.bk-l{display:block;font-weight:600;margin:12px 0 0}.bk input{display:block;width:100%;max-width:100%;box-sizing:border-box;min-height:46px;margin:6px 0 0;padding:10px 12px;font:inherit;font-size:16px;font-weight:400;border:1px solid rgba(128,128,128,.5);border-radius:12px;background:transparent;color:inherit;-webkit-appearance:none;appearance:none}
.bk-c{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.bk .bk-c button,.bk .bk-n button{min-height:44px;padding:9px 16px;border:0;border-radius:12px;font:inherit;font-size:16px;font-weight:600;background:rgba(128,128,128,.2);color:inherit;cursor:pointer}.bk .bk-c button[aria-pressed=true]{outline:3px solid #0a66d6;outline-offset:1px}.bk .bk-c button.go,.bk .bk-n button.go{background:#0a66d6;color:#fff}
.bk-m:empty{display:none}.bk-m{font-weight:600;margin:10px 0}.bk-p{border:1px solid rgba(128,128,128,.35);border-radius:16px;padding:16px;margin:14px 0}.bk-h{display:block;font-size:19px;overflow-wrap:anywhere}.bk-s{display:block;font-size:15px;opacity:.85}.bk-b{display:block;height:8px;border-radius:9px;background:rgba(128,128,128,.28);margin:10px 0;overflow:hidden}.bk-b u{display:block;height:100%;background:#1a8f4a;border-radius:9px}
.bk-n{border-radius:14px;padding:14px;background:rgba(10,102,214,.12);margin:12px 0}.bk-n small{display:block;font-size:14px;font-weight:600;opacity:.85}.bk-n b{display:block;font-size:18px;margin:2px 0 10px}.bk ol{list-style:none;margin:8px 0;padding:0}.bk li{margin:0;padding:0;border-top:1px solid rgba(128,128,128,.25)}.bk li button{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:48px;padding:8px 0;border:0;background:none;color:inherit;font:inherit;font-size:16px;text-align:left;cursor:pointer}
.bk li i{width:24px;height:24px;box-sizing:border-box;border:2px solid rgba(128,128,128,.7);border-radius:50%;font:700 14px/20px system-ui,sans-serif;text-align:center}.bk li.ok i{background:#1a8f4a;border-color:#1a8f4a;color:#fff}.bk li.ok span{text-decoration:line-through;opacity:.7}.bk li em{font-style:normal;font-size:14px;opacity:.85;white-space:nowrap}.bk button:focus-visible,.bk input:focus-visible{outline:3px solid #0a66d6;outline-offset:2px}@media(min-width:760px){.bk{max-width:720px}}`; document.head.append(s); }
  window.BACK = { html, spread, plan };
})();
