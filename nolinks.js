/* No outside websites in the kids' apps: every outside link opens an in-app lesson instead (made by us, with See it move),
   or, when no lesson exists yet, offers the Coach and "Send to Dad". Shared by Jeevika's and Vibha's apps. */
(function () {
  if (window.NOLINKS) return;
  const T = [[/linear|two.?step|solve|equation/i, 'g9-solving-two-step-equations'], [/both sides/i, 'g9-variables-on-both-sides'], [/inequal/i, 'g9-inequalities-on-a-number-line'],
    [/slope.?intercept|graph(ing)? lines?|y\s*=\s*mx/i, 'g9-slope-intercept-form'], [/slope/i, 'g9-slope-rise-over-run'], [/pythag|right.?triangle/i, 'g9-the-pythagorean-theorem'],
    [/similar/i, 'g9-similar-triangles'], [/triangle|angle|parallel|transversal|congruen/i, 'g9-angles-in-a-triangle-add-to-180'], [/exponent/i, 'g9-exponent-rules'],
    [/punnett|genetic|heredit|allele/i, 'g9-punnett-squares'], [/system/i, 'g9-systems-two-lines-cross'], [/polynomial/i, 'g9-multiplying-polynomials'],
    [/quadratic formula|discriminant/i, 'g9-quadratic-formula'], [/parabola|quadratic (graph|function)/i, 'g9-graphing-parabolas'], [/factor/i, 'g9-factoring-quadratics'],
    [/chain rule/i, 'eng-the-chain-rule'], [/integral|area under/i, 'eng-integral-adding-up-tiny-pieces'], [/derivative|calc|limit/i, 'eng-derivative-slope-at-a-point'],
    [/newton|force|physics|motion/i, 'eng-newton-s-three-laws']];
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ext = a => { const u = a.getAttribute('href') || ''; return /^https?:\/\//i.test(u) && !/^https:\/\/vamshijogim\.github\.io\//i.test(u); };
  const ctx = a => ((a.closest('label,li,.mw-row,.mw-note,.card,.item') || a.parentNode || a).textContent || '').replace(/\s+/g, ' ').trim();
  const pick = t => { const hit = T.find(([r]) => r.test(t)); return hit ? hit[1] : null; };
  function sheet(text) {
    const o = document.createElement('div'); o.className = 'nl-ov';
    o.innerHTML = `<div class="nl-in"><b>We'll learn this right here 💡</b><p>${esc(text.slice(0, 140))}</p><p class="nl-mu">This lesson isn't in the app yet. Your coach can walk you through it now, or send it to Dad and he'll add a lesson for it.</p><div class="nl-row">${window.NL_COACH ? '<button data-k="c">✨ Coach me</button>' : ''}<button data-k="d">📤 Send to Dad</button><button data-k="x" class="alt">Close</button></div></div>`;
    o.addEventListener('click', async e => { const b = e.target.closest('[data-k]'); if (e.target === o || (b && b.dataset.k === 'x')) return o.remove(); if (!b) return;
      if (b.dataset.k === 'c') { o.remove(); window.NL_COACH(text); }
      if (b.dataset.k === 'd') { const msg = 'Please add a lesson for: ' + text.slice(0, 160); try { if (navigator.share) { await navigator.share({ text: msg }); return o.remove(); } } catch (x) { return; } try { await navigator.clipboard.writeText(msg); b.textContent = 'Copied ✓ paste to Dad'; } catch (x) {} } });
    document.body.append(o); }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || !ext(a)) return; e.preventDefault(); e.stopImmediatePropagation();
    const t = ctx(a), id = pick(t); if (id && window.CX) CX.open(id); else sheet(t); }, true);
  const relabel = () => document.querySelectorAll('a[href]').forEach(a => { if (a.dataset.nl || !ext(a)) return; a.dataset.nl = 1; a.removeAttribute('target'); const t = a.textContent.trim(); if (/^(open|watch|start|go)$/i.test(t)) a.textContent = '▶ Learn it here'; a.classList.add('nl-a'); if (/^▶ Learn it here$/.test(a.textContent)) { a.style.display = 'inline-flex'; a.style.alignItems = 'center'; a.style.minHeight = '44px'; } });
  relabel(); new MutationObserver(relabel).observe(document.documentElement, { childList: true, subtree: true });
  const st = document.createElement('style'); st.textContent = '.nl-a{font-weight:700}.nl-ov{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px}.nl-in{max-width:420px;width:100%;background:#1f1230;color:#fff;border-radius:20px;padding:18px;border:1px solid rgba(255,170,220,.3);font:15px/1.45 system-ui,sans-serif}.nl-in b{font-size:18px}.nl-mu{opacity:.8;font-size:14px}.nl-row{display:flex;gap:8px;flex-wrap:wrap}.nl-row button{border:0;border-radius:12px;min-height:44px;padding:0 14px;font:700 15px system-ui,sans-serif;background:linear-gradient(135deg,#ff5fa2,#b98cff);color:#fff;cursor:pointer}.nl-row button.alt{background:rgba(255,255,255,.12)}';
  document.head.append(st);
  window.NOLINKS = { pick };
})();
