/* plaincheck.js: "Check my writing". Plain rules, no AI, nothing is saved or sent. Study Notes: a work message. Girls' Study room: an essay.
   Idea from a video the owner shared (Brooke Wright, 12/24/2026: a list of worn phrases plus a checker). It marks and explains; it never rewrites her words. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WORN = ['delve', 'leverage', 'synergy', 'synergies', 'game.?changer', 'cutting.?edge', 'seamless(?:ly)?', 'robust', 'holistic', 'circle back', 'touch base', 'deep dive', 'move the needle', 'low.hanging fruit', 'at the end of the day', "in today's (?:fast.paced |digital |modern )?world", 'fast.paced world', 'hope this (?:email|message|note)? ?finds you well', 'please do not hesitate', 'kindly do the needful', 'do the needful', 'tapestry', 'testament to', 'unlock(?:ing)? (?:the|your) (?:power|potential)', 'elevate', "it is important to note(?: that)?", "it's worth noting(?: that)?", 'in order to', 'going forward', 'needless to say'];
  const ESSAY = ['ever since i was (?:a child|a kid|little|young)', 'from a young age', 'i have always (?:been passionate|loved|dreamed|wanted)', 'my passion for', 'passionate about', 'make a difference', 'change the world', 'make the world a better place', 'out of my comfort zone', 'hard work and dedication', 'never give up', 'since the dawn of time', 'webster.?s dictionary', 'the dictionary defines', 'taught me many (?:things|lessons)', 'valuable lessons?', 'follow my dreams', 'dream come true', 'blessing in disguise', 'in conclusion'];
  const VAGUE = ['asap', 'as soon as possible', 'soon', 'sometime', 'when you (?:can|get a chance|have time)', 'at your earliest convenience', 'later', 'shortly'];
  const DAY = /\b(today|tonight|tomorrow|noon|monday|tuesday|wednesday|thursday|friday|saturday|sunday|end of (?:day|week|month)|by \d|\d{1,2} ?(?:am|pm)|\d{1,2}[/-]\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2})\b/i;
  const ASK = /\?|\b(please|could you|can you|i need|we need|kindly|let me know|send|confirm|approve|review|decide)\b/i;
  const rx = L => new RegExp('\\b(' + L.join('|') + ')\\b', 'gi');
  const words = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []), sents = t => t.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || [];
  function check(t, kind) {
    t = String(t || '').slice(0, 12000); const E = kind === 'essay', out = [], mark = [], n = words(t).length, S = sents(t).map(s => s.trim()).filter(Boolean);
    if (n < 5) return { n, S: S.length, out: [['Write a little more first', 'Paste at least one full sentence.']], mark: [] };
    const find = L => { const M = [...t.matchAll(rx(L))].map(m => { mark.push([m.index, m[0].length]); return m[0].toLowerCase(); }); return [...new Set(M)]; };
    const w = find(E ? WORN.concat(ESSAY) : WORN); if (w.length) out.push([`Worn phrase${w.length > 1 ? 's' : ''}: ${w.slice(0, 6).join(', ')}`, E ? 'Thousands of essays say this. Put one thing only you saw, did or said in its place.' : 'Say it the way you would say it out loud, or delete it.']);
    const long = S.filter(s => words(s).length > (E ? 32 : 25)); if (long.length) { out.push([`${long.length} long sentence${long.length > 1 ? 's' : ''}`, `This one has ${words(long[0]).length} words: “${long[0].slice(0, 90)}…” Cut it in two.`]); }
    if (E) {
      const I = S.filter(s => /^I\b/.test(s)).length; if (S.length > 4 && I / S.length > .5) out.push([`${I} of ${S.length} sentences start with “I”`, 'Start some with a place, a time or what you saw.']);
      if (!/\d|\b(two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|morning|evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday|summer|winter)\b/i.test(t)) out.push(['No number, day or time', 'One exact detail makes it real: how many, which day, how long.']);
      const v = [...t.matchAll(/\b(very|really|things?|stuff|a lot|amazing|incredible|great|nice)\b/gi)]; if (v.length > 2) { v.forEach(m => mark.push([m.index, m[0].length])); out.push([`${v.length} weak words (very, things, amazing...)`, 'Delete each one, or name the exact thing.']); }
    } else {
      const g = find(VAGUE); if (g.length && !DAY.test(t)) out.push([`No clear date: “${g[0]}”`, 'Name a day and a time. People plan around a date, not around “soon”.']);
      if (!ASK.test(t)) out.push(['No clear ask', 'Say in one line what you need from the reader, or write “No action needed”.']);
      else if (!g.length && !DAY.test(t) && n > 25) out.push(['An ask, but no date', 'Add by when you need it.']);
      if (n > 170) out.push([`${n} words`, 'Most people stop after about 150. Put the ask first and move the background below it.']);
      const p = S.findIndex(s => ASK.test(s)); if (p > 3 && n > 60) out.push([`The ask comes in sentence ${p + 1}`, 'Move it to the first or second sentence.']);
    }
    return { n, S: S.length, out, mark };
  }
  function show(t, M) { const L = M.slice().sort((a, b) => a[0] - b[0]); let i = 0, h = ''; for (const [a, k] of L) { if (a < i) continue; h += esc(t.slice(i, a)) + '<mark>' + esc(t.slice(a, a + k)) + '</mark>'; i = a + k; } return h + esc(t.slice(i)); }
  function html(kind) { css(); const E = kind === 'essay';
    return `<div class="pc" data-pc="${E ? 'essay' : 'work'}"><label>${E ? 'Paste your essay or answer' : 'Paste the message before you send it'}<textarea rows="7" maxlength="12000" placeholder="${E ? 'It marks worn phrases, long sentences and missing details. It never rewrites your words.' : 'It marks worn phrases, long sentences, a missing ask and a missing date.'}"></textarea></label><button type="button" data-pc-go>Check my writing</button><p class="pc-m">Works without internet. Nothing is saved or sent.</p><div data-pc-o aria-live="polite"></div></div>`; }
  function run(b) { const t = b.querySelector('textarea').value, r = check(t, b.dataset.pc), o = b.querySelector('[data-pc-o]');
    o.innerHTML = `<p class="pc-n"><b>${r.n} words, ${r.S} sentence${r.S === 1 ? '' : 's'}.</b> ${r.out.length ? '' : b.dataset.pc === 'essay' ? 'Nothing worn or vague found. Now read it aloud once: does it sound like you?' : 'Clear and short. Read it once, then send.'}</p>${r.out.length ? `<ul>${r.out.map(x => `<li><b>${esc(x[0])}</b><br>${esc(x[1])}</li>`).join('')}</ul>` : ''}${r.mark.length ? `<div class="pc-t">${show(t.slice(0, 12000), r.mark)}</div>` : ''}`; o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  function css() { if (document.getElementById('pc-css')) return; const s = document.createElement('style'); s.id = 'pc-css'; s.textContent = '.pc label{display:block;font-weight:600}.pc textarea{display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:12px;font:inherit;font-weight:400;font-size:16px;line-height:1.45;border-radius:12px;border:1px solid rgba(128,128,128,.45);background:transparent;color:inherit;resize:vertical}.pc button{min-height:44px;padding:10px 18px;border:0;border-radius:12px;background:#0066cc;color:#fff;font:inherit;font-weight:600;cursor:pointer}.pc-m{font-size:14px;opacity:.75;margin:8px 0}.pc ul{padding-left:20px;margin:8px 0}.pc li{margin:8px 0;line-height:1.45}.pc-t{white-space:pre-wrap;overflow-wrap:anywhere;border-left:3px solid #0066cc;padding:4px 0 4px 12px;line-height:1.5;margin:10px 0}.pc mark{background:#ffd84d;color:#1d1d1f;border-radius:4px;padding:0 2px}'; document.head.appendChild(s); }
  if (typeof document !== 'undefined') document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-pc-go]'); if (g) run(g.closest('[data-pc]')); });
  const API = { check, html }; if (typeof window !== 'undefined') window.PLAIN = API; if (typeof module !== 'undefined') module.exports = API;
})();
