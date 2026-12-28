/* kkplus.js: extra power-ups on top of kidkit.js (load after it).
   🎯 Practice: endless questions; every wrong option is a REAL mistake, so a wrong pick says exactly what went wrong.
   ✍️ Essay & video check: feedback against the scholarship prompt (never rewrites her work).
   🤖 AI × Mechanical Engineering: 5 real stories, new every week, tied to her own subjects.
   🚀 Engineering head start: a new 7-quest theme every week (calculus + physics for her first year).
   No outside links. Feeds and essay checks use Mana Illu's capped free-Gemini functions; Practice works fully offline. */
(function () {
  if (!window.KK || !KK._) return;
  const { sheet, esc, LS, today, lesson, call } = KK._, O = KK._.O;
  const key = k => 'kk.' + k + '.' + O().app;
  /* ---------- helpers ---------- */
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pk = a => a[Math.floor(Math.random() * a.length)];
  const nz = (a, b) => { let v = 0; while (!v) v = R(a, b); return v; };
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; };
  const r2 = x => String(Math.round(x * 100) / 100);
  const mi = v => String(v).replace(/-/g, '−');                                   /* show minus signs nicely */
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
  const pw = (b, n) => n === 1 ? b : n === 0 ? '1' : b + String(n).split('').map(c => SUP[c] || c).join('');
  const sg = v => (v < 0 ? ' − ' : ' + ') + Math.abs(v);                           /* " + 5" or " − 5" */
  const cx = (a, v) => (a === 1 ? '' : a === -1 ? '−' : mi(a)) + v;               /* coefficient in front of a variable */
  const term = (a, n) => !a ? '' : n === 0 ? String(a) : cx(a, pw('x', n));
  const poly = ts => ts.filter(([a]) => a).map(([a, n], i) => { const t = term(Math.abs(a), n) || String(Math.abs(a)); return i ? (a < 0 ? ' − ' : ' + ') + t : (a < 0 ? '−' : '') + t; }).join('') || '0';
  /* a question: the right answer + wrong answers that each come from one real mistake */
  function Q(q, right, rightWhy, steps, wrongs, fill) {
    const seen = new Set([String(right)]), o = [[String(right), rightWhy, 1]];
    wrongs.forEach(([v, w]) => { v = String(v); if (v && v !== 'NaN' && !/Infinity/.test(v) && !seen.has(v) && o.length < 4) { seen.add(v); o.push([v, w, 0]); } });
    for (let k = 1; o.length < 4 && k < 30; k++) { const v = fill ? fill(k) : String(+right + (k % 2 ? k : -k)); if (!seen.has(v) && v !== 'NaN') { seen.add(v); o.push([v, 'Close, but that is an arithmetic slip. Redo the last step slowly.', 0]); } }
    o.sort(() => Math.random() - .5);
    return { q, o: o.map(x => mi(x[0])), w: o.map(x => x[1]), a: o.findIndex(x => x[2]), steps };
  }
  /* ---------- 16 skills: algebra → lines & powers → calculus → physics ---------- */
  const SK = [
    { id: 'two', g: 'Algebra', n: 'Two-step equations', les: 'g9-solving-two-step-equations', gen(l) {
      const x = l > 1 ? nz(-9, 9) : R(1, 9), a = R(2, 4 + 2 * l), b = nz(-15, 15), c = a * x + b, op = b > 0 ? 'Subtract' : 'Add';
      return Q(`Solve for x:  ${a}x${sg(b)} = ${mi(c)}`, x, `Undo the ${mi(b > 0 ? '+' + b : b)} first: ${a}x = ${mi(c - b)}. Then divide by ${a}: x = ${mi(x)}.`,
        [`${op} ${Math.abs(b)} on both sides → ${a}x = ${mi(c - b)}`, `Divide both sides by ${a} → x = ${mi(x)}`, `Check: ${a}·(${mi(x)})${sg(b)} = ${mi(c)} ✓`],
        [[fr(c + b, a), `You ${b > 0 ? 'added' : 'subtracted'} ${Math.abs(b)} instead of ${b > 0 ? 'subtracting' : 'adding'} it. To undo "${b > 0 ? '+' : '−'} ${Math.abs(b)}", do the opposite on both sides.`],
         [fr(c - a * b, a), `You divided by ${a} before moving the ${Math.abs(b)}. Undo + and − first, then × and ÷ (reverse order of operations).`],
         [(c - b) * a, `You multiplied by ${a} instead of dividing. "${a}x" means ${a} times x, so divide to undo it.`],
         [c - b, `One step early: ${mi(c - b)} is ${a}x, not x. Divide by ${a}.`]]); } },
    { id: 'both', g: 'Algebra', n: 'x on both sides', les: 'g9-variables-on-both-sides', gen(l) {
      let x, a, c, b, d; do { x = nz(-8, 8); a = R(2, 9); c = R(1, 9); b = nz(-12, 12); d = a * x + b - c * x; } while (a === c || !d);
      return Q(`Solve:  ${a}x${sg(b)} = ${cx(c, 'x')}${sg(d)}`, x, `Collect x on one side: ${a}x − ${c}x = ${mi(a - c)}x. Then ${mi(a - c)}x = ${mi(d)} − (${mi(b)}) = ${mi(d - b)}, so x = ${mi(x)}.`,
        [`Subtract ${c}x from both sides → ${cx(a - c, 'x')}${sg(b)} = ${mi(d)}`, `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} → ${cx(a - c, 'x')} = ${mi(d - b)}`, `Divide by ${mi(a - c)} → x = ${mi(x)}`],
        [[fr(d - b, a + c), `You added the x-terms (${a} + ${c}). Moving ${c}x to the left means SUBTRACTING it: ${a}x − ${c}x = ${mi(a - c)}x.`],
         [fr(d + b, a - c), `Sign slip with the ${Math.abs(b)}: moving "${b > 0 ? '+' : '−'} ${Math.abs(b)}" across flips it, so the right side is ${mi(d)} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${mi(d - b)}.`],
         [fr(b - d, a - c), `You subtracted in the wrong order (${mi(b)} − ${mi(d)}). The right side becomes ${mi(d)} − (${mi(b)}) = ${mi(d - b)}.`]]); } },
    { id: 'sys', g: 'Algebra', n: 'Systems of equations', les: 'g9-systems-two-lines-cross', gen() {
      let x, y; do { x = nz(-9, 9); y = nz(-9, 9); } while (x === y || x + y === 0);
      const s = x + y, d = x - y;
      return Q(`x + y = ${mi(s)}  and  x − y = ${mi(d)}.  What is x?`, x, `Add the two equations: the y's cancel, so 2x = ${mi(s)} + (${mi(d)}) = ${mi(s + d)} and x = ${mi(x)}.`,
        [`Add the equations: (x + y) + (x − y) = ${mi(s)} + (${mi(d)})`, `2x = ${mi(s + d)}`, `x = ${mi(x)}  (then y = ${mi(s)} − ${mi(x)} = ${mi(y)})`],
        [[y, `That's y. Adding the equations cancels y and leaves 2x. Subtracting them cancels x and gives y.`], [s + d, `You found 2x = ${mi(s + d)} but forgot to divide by 2.`], [s - d, `Subtracting the equations cancels x (not y), and you still need to divide by 2.`]]); } },
    { id: 'slope', g: 'Lines & powers', n: 'Slope from two points', les: 'g9-slope-rise-over-run', gen() {
      let dx, dy; do { dx = nz(-6, 6); dy = nz(-9, 9); } while (Math.abs(dx) === Math.abs(dy));
      const x1 = R(-5, 5), y1 = R(-5, 5), x2 = x1 + dx, y2 = y1 + dy;
      return Q(`Slope of the line through (${mi(x1)}, ${mi(y1)}) and (${mi(x2)}, ${mi(y2)})?`, fr(dy, dx), `Rise = ${mi(y2)} − (${mi(y1)}) = ${mi(dy)}; run = ${mi(x2)} − (${mi(x1)}) = ${mi(dx)}. Slope = rise ÷ run = ${mi(fr(dy, dx))}.`,
        [`Rise (change in y) = ${mi(dy)}`, `Run (change in x) = ${mi(dx)}`, `Slope = ${mi(dy)}/${mi(dx)} = ${mi(fr(dy, dx))}`],
        [[fr(dx, dy), `That's run over rise, upside down. Slope = change in y ÷ change in x.`], [fr(-dy, dx), `Sign slip: you subtracted the y's in one order and the x's in the other. Keep the SAME point first, on top and bottom.`],
         [x1 + x2 ? fr(y1 + y2, x1 + x2) : '', `You added the coordinates. Slope uses DIFFERENCES: how far y moves and how far x moves.`]], k => fr(dy + k, dx)); } },
    { id: 'icpt', g: 'Lines & powers', n: 'Find b in y = mx + b', les: 'g9-slope-intercept-form', gen() {
      const m = nz(-5, 5), x1 = nz(-6, 6), y1 = R(-10, 10), b = y1 - m * x1;
      return Q(`A line has slope ${mi(m)} and passes through (${mi(x1)}, ${mi(y1)}). In y = mx + b, what is b?`, b, `Put the point into y = mx + b: ${mi(y1)} = ${mi(m)}·(${mi(x1)}) + b = ${mi(m * x1)} + b, so b = ${mi(y1)} − (${mi(m * x1)}) = ${mi(b)}.`,
        [`Substitute: ${mi(y1)} = ${mi(m)}·(${mi(x1)}) + b`, `${mi(y1)} = ${mi(m * x1)} + b`, `b = ${mi(b)}`],
        [[y1 + m * x1, `Sign slip: b = y − m·x, so subtract ${mi(m * x1)}; don't add it.`], [m * x1 - y1, `Wrong way round: b = ${mi(y1)} − (${mi(m * x1)}), not ${mi(m * x1)} − ${mi(y1)}.`], [y1 - m, `You used the slope alone. Multiply it by x = ${mi(x1)} first.`]]); } },
    { id: 'expo', g: 'Lines & powers', n: 'Exponent rules', les: 'g9-exponent-rules', gen(l) {
      const a = R(2, 7), b = R(2, 5), f = pk(l > 2 ? [0, 1, 2, 3] : [0, 1, 2]);
      if (f === 0) return Q(`Simplify:  ${pw('x', a)} · ${pw('x', b)}`, pw('x', a + b), `Same base multiplied → ADD the exponents: ${a} + ${b} = ${a + b}.`, [`x^${a} · x^${b} = x^(${a}+${b})`, `= ${pw('x', a + b)}`],
        [[pw('x', a * b), `You multiplied the exponents. That's the rule for a power of a power. Multiplying same bases ADDS exponents.`], ['2' + pw('x', a + b), `Multiplying x's doesn't put a 2 in front; only the exponent changes.`], [pw('x', Math.abs(a - b) || 1), `Subtracting exponents is for DIVIDING same bases.`]], k => pw('x', a + b + k + 1));
      if (f === 1) return Q(`Simplify:  (${pw('x', a)})${pw('', b)}`, pw('x', a * b), `A power of a power MULTIPLIES the exponents: ${a} × ${b} = ${a * b}.`, [`(x^${a})^${b} = x^(${a}·${b})`, `= ${pw('x', a * b)}`],
        [[pw('x', a + b), `Adding exponents is for multiplying two powers side by side. A power OF a power multiplies them.`], [b + pw('x', a), `The outside power isn't a number in front; it repeats x^${a} ${b} times.`], [pw('x', a * b + 1), `Close: ${a} × ${b} = ${a * b}. Recheck the multiplication.`]], k => pw('x', a * b + k + 1));
      if (f === 2) { const A = a + b; return Q(`Simplify:  ${pw('x', A)} ÷ ${pw('x', b)}`, pw('x', a), `Dividing same bases SUBTRACTS exponents: ${A} − ${b} = ${a}.`, [`x^${A} ÷ x^${b} = x^(${A}−${b})`, `= ${pw('x', a)}`],
        [[A % b ? pw('x', A + b) : pw('x', A / b), A % b ? `Adding exponents is for multiplying. Dividing subtracts.` : `You divided the exponents. Dividing same bases SUBTRACTS them.`], [pw('x', A + b), `Adding exponents is for multiplying. Dividing subtracts.`], [pw('x', -a), `Wrong order: top exponent minus bottom exponent (${A} − ${b}).`]], k => pw('x', a + k + 1)); }
      return Q(`Rewrite without a negative exponent:  ${pw('x', -a)}`, '1/' + pw('x', a), `A negative exponent means "move it to the bottom": x^−${a} = 1/x^${a}.`, [`x^−n = 1/x^n`, `So ${pw('x', -a)} = 1/${pw('x', a)}`],
        [['−' + pw('x', a), `A negative exponent doesn't make the number negative; it flips it to the bottom of a fraction.`], [pw('x', a), `The minus sign on the exponent can't just vanish. It means "1 over".`], ['−1/' + pw('x', a), `Only the position changes (to the bottom). No minus sign appears in front.`]]); } },
    { id: 'fact', g: 'Lines & powers', n: 'Factoring x² + bx + c', les: 'g9-factoring-quadratics', gen() {
      let r, s; do { r = nz(-9, 9); s = nz(-9, 9); } while (r + s === 0 || Math.abs(r) === Math.abs(s));
      const p = r + s, q = r * s, F = (u, v) => `(x${sg(u)})(x${sg(v)})`;
      const W = [[F(-r, -s), `Signs flipped: those numbers add to ${mi(-p)}, not ${mi(p)}. Multiply it out to check the middle term.`]];
      for (let u = 1; u <= Math.abs(q) && W.length < 2; u++) if (q % u === 0) for (const uu of [u, -u]) { const v = q / uu; if (uu + v !== p && W.length < 2 && uu !== -r) W.push([F(uu, v), `${mi(uu)} × ${mi(v)} = ${mi(q)} ✓ but ${mi(uu)} + ${mi(v)} = ${mi(uu + v)}, not ${mi(p)}. The pair must work for BOTH.`]); }
      if ((r + 1) * (s - 1) !== q) W.push([F(r + 1, s - 1), `${mi(r + 1)} + ${mi(s - 1)} = ${mi(p)} ✓ but ${mi(r + 1)} × ${mi(s - 1)} = ${mi((r + 1) * (s - 1))}, not ${mi(q)}.`]);
      return Q(`Factor:  x²${(p < 0 ? ' − ' : ' + ') + (Math.abs(p) === 1 ? '' : Math.abs(p)) + 'x'}${sg(q)}`, F(r, s), `You need two numbers that multiply to ${mi(q)} and add to ${mi(p)}: ${mi(r)} and ${mi(s)}.`,
        [`List pairs that multiply to ${mi(q)}`, `Pick the pair that adds to ${mi(p)}: ${mi(r)} and ${mi(s)}`, `Answer: ${mi(F(r, s))}. Check by expanding (FOIL).`], W, k => F(r + k, s)); } },
    { id: 'vert', g: 'Lines & powers', n: 'Vertex of a parabola', les: 'g9-graphing-parabolas', gen() {
      const b = 2 * nz(-5, 5), c = R(-9, 9), h = -b / 2, k = c - h * h, V = (x, y) => `(${x}, ${y})`;
      return Q(`Vertex of  y = ${poly([[1, 2], [b, 1], [c, 0]])}?`, V(h, k), `x = −b/(2a) = −(${mi(b)})/2 = ${mi(h)}. Plug it in: y = (${mi(h)})²${sg(b)}·(${mi(h)})${c ? sg(c) : ''} = ${mi(k)}.`,
        [`x of the vertex = −b/(2a) = ${mi(h)}`, `y = (${mi(h)})² ${b < 0 ? '−' : '+'} ${Math.abs(b)}·(${mi(h)})${c ? sg(c) : ''}`, `y = ${mi(k)}  → vertex ${mi(V(h, k))}`],
        [[V(-h, k), `Sign slip: x = −b/(2a). With b = ${mi(b)} that's ${mi(h)}, not ${mi(-h)}.`], [V(h, c), `x is right, but c isn't the y-value. Put x = ${mi(h)} back into the equation.`], [V(-b, k), `You forgot to divide by 2a: x = −b/(2a), not −b.`]], n => V(h, k + n)); } },
    { id: 'pyth', g: 'Lines & powers', n: 'Pythagorean theorem', les: 'g9-the-pythagorean-theorem', gen(l) {
      const [a, b, c] = pk([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [20, 21, 29]]);
      if (l > 1 && Math.random() < .5) return Q(`Right triangle: longest side ${c}, one leg ${a}. Other leg?`, b, `Leg² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}, so the leg = √${b * b} = ${b}.`, [`b² = c² − a²`, `b² = ${c * c} − ${a * a} = ${b * b}`, `b = ${b}`],
        [[c - a, `You subtracted the sides. Pythagoras works with SQUARES: c² − a².`], [b * b, `That's b² = ${b * b}. Take the square root.`], [Math.round(Math.sqrt(c * c + a * a)), `You added the squares. The longest side is c, so the leg is √(c² − a²).`]]);
      return Q(`Right triangle with legs ${a} and ${b}. Longest side?`, c, `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}, so c = √${c * c} = ${c}.`, [`c² = a² + b²`, `c² = ${a * a} + ${b * b} = ${c * c}`, `c = ${c}`],
        [[a + b, `You added the sides. Pythagoras adds the SQUARES: a² + b² = c².`], [c * c, `That's c² = ${c * c}. Take the square root to get c.`], [b - a, `Subtracting is only for finding a leg, and even then it uses squares.`]]); } },
    { id: 'der', g: 'Calculus', n: 'Power-rule derivatives', les: 'eng-derivative-slope-at-a-point', gen(l) {
      const a = R(2, 9), n = R(2, 6), b = nz(-9, 9), c = nz(-9, 9);
      if (l === 1) return Q(`d/dx of  ${term(a, n)}`, term(a * n, n - 1), `Power rule: bring ${n} down and lower the power by 1: ${a}·${n}·${pw('x', n - 1)} = ${term(a * n, n - 1)}.`, [`d/dx xⁿ = n·xⁿ⁻¹`, `${a}·${n} = ${a * n}`, `power ${n} − 1 = ${n - 1}`],
        [[term(a, n - 1), `You lowered the power but forgot to multiply by it. Bring the ${n} DOWN in front.`], [term(a * n, n), `You multiplied by ${n} but kept the power. After bringing it down, the power drops by 1.`], [term(a * n, n + 1), `The power goes DOWN by 1 for a derivative (it goes up for an integral).`]], k => term(a * n + k, n - 1));
      const f = poly([[a, n], [b, 1], [c, 0]]), d = poly([[a * n, n - 1], [b, 0]]);
      if (l === 2) return Q(`d/dx of  ${f}`, d, `Take each term on its own: ${term(a, n)} → ${term(a * n, n - 1)}, ${cx(b, 'x')} → ${mi(b)}, and the constant ${mi(c)} → 0.`, [`${term(a, n)} → ${term(a * n, n - 1)}`, `${cx(b, 'x')} → ${mi(b)}`, `${mi(c)} → 0 (a constant never changes)`],
        [[poly([[a * n, n - 1], [b, 0], [c, 0]]), `The derivative of a constant is 0: a flat line has no slope. Drop the ${mi(c)}.`], [poly([[a * n, n - 1], [b, 1]]), `The x-term ${cx(b, 'x')} becomes just ${mi(b)} (power 1 → 0).`], [poly([[a, n - 1], [b, 0]]), `For ${term(a, n)}, multiply by the power ${n} as well as lowering it.`]], k => poly([[a * n + k, n - 1], [b, 0]]));
      const x0 = nz(-3, 3), v = a * n * Math.pow(x0, n - 1) + b;
      return Q(`f(x) = ${f}.  What is f′(${mi(x0)})?  (the slope at x = ${mi(x0)})`, v, `f′(x) = ${d}. Put in x = ${mi(x0)}: ${a * n}·(${mi(x0)})^${n - 1}${sg(b)} = ${mi(v)}.`, [`Differentiate: f′(x) = ${d}`, `Substitute x = ${mi(x0)}`, `f′(${mi(x0)}) = ${mi(v)}`],
        [[a * Math.pow(x0, n) + b * x0 + c, `That's f(${mi(x0)}), the height. The question asks for the SLOPE: differentiate first, then plug in.`], [a * n * Math.pow(x0, n - 1) + b + c, `The constant ${mi(c)} disappears when you differentiate.`], [a * n * Math.pow(x0, n - 1), `Don't drop the ${cx(b, 'x')} term: its derivative is ${mi(b)}.`]]); } },
    { id: 'chain', g: 'Calculus', n: 'Chain rule', les: 'eng-the-chain-rule', gen() {
      const a = R(2, 5), b = nz(-6, 6), n = R(2, 5), In = `(${a}x${sg(b)})`, P = (k, e) => (k === 1 ? '' : mi(k)) + (e === 1 ? In : In + pw('', e));
      return Q(`d/dx of  ${In}${pw('', n)}`, P(n * a, n - 1), `Outside: bring ${n} down, power to ${n - 1}. Inside: the derivative of ${a}x${sg(b)} is ${a}. Multiply: ${n}·${a} = ${n * a}.`,
        [`Outer: ${n}·${In}${pw('', n - 1)}`, `Inner derivative: (${a}x${sg(b)})′ = ${a}`, `Multiply: ${mi(P(n * a, n - 1))}`],
        [[P(n, n - 1), `You forgot the chain rule's last step: multiply by the inside's derivative (${a}).`], [P(n * a, n), `The power must drop by 1 (to ${n - 1}).`], [cx(n * a, pw('x', n - 1)), `Keep the inside bracket. Chain rule: n·(inside)ⁿ⁻¹·(inside)′.`]], k => P(n * a + k, n - 1)); } },
    { id: 'int', g: 'Calculus', n: 'Power-rule integrals', les: 'eng-integral-adding-up-tiny-pieces', gen() {
      const n = R(1, 5), a = (n + 1) * R(1, 4), A = a / (n + 1);
      return Q(`∫ ${term(a, n)} dx`, term(A, n + 1) + ' + C', `Raise the power by 1 (to ${n + 1}) and divide by the NEW power: ${a} ÷ ${n + 1} = ${A}. Add + C.`, [`∫ xⁿ dx = xⁿ⁺¹/(n+1) + C`, `${a}/${n + 1} = ${A}`, `${term(A, n + 1)} + C`],
        [[term(a, n + 1) + ' + C', `Raise the power AND divide by the new power (${n + 1}).`], [term(a * n, n - 1) + ' + C', `That's the derivative. Integrating goes the other way: power UP by 1, then divide by it.`], [(fr(a, n) === '1' ? '' : fr(a, n)) + pw('x', n + 1) + ' + C', `Divide by the NEW power ${n + 1}, not the old one ${n}.`]], k => term(A + k, n + 1) + ' + C'); } },
    { id: 'newt', g: 'Physics', n: "Newton's 2nd law (F = ma)", les: 'eng-newton-s-three-laws', gen(l) {
      const m = R(2, 20), a = R(1, 9), F = m * a;
      if (l > 1 && Math.random() < .5) return Q(`A ${m} kg cart speeds up at ${a} m/s². Net force? (N)`, F, `F = m·a = ${m} × ${a} = ${F} N.`, [`F = m·a`, `${m} × ${a} = ${F}`, `${F} N`],
        [[m + a, `Newton's 2nd law multiplies: F = m × a, not m + a.`], [fr(m, a), `Force isn't mass ÷ acceleration. F = m × a.`], [F * 10, `Kilograms are already SI units; no ×10 needed. F = m × a.`]]);
      return Q(`A net force of ${F} N pushes a ${m} kg cart. Acceleration? (m/s²)`, a, `a = F ÷ m = ${F} ÷ ${m} = ${a} m/s².`, [`F = m·a, so a = F/m`, `${F} ÷ ${m} = ${a}`, `${a} m/s²`],
        [[F * m, `You multiplied. Acceleration = force spread over mass: a = F ÷ m.`], [fr(m, F), `Upside down: a = F/m, not m/F.`], [F - m, `Newton's law multiplies and divides; it never subtracts: F = m·a.`]]); } },
    { id: 'kin', g: 'Physics', n: 'Motion: distance from rest', gen() {
      let a = R(1, 6); const t = R(2, 8); if ((a * t * t) % 2) a *= 2; const d = a * t * t / 2;
      return Q(`A cart starts from rest and speeds up at ${a} m/s² for ${t} s. How far does it go? (m)`, d, `From rest: d = ½·a·t² = ½ × ${a} × ${t}² = ½ × ${a} × ${t * t} = ${d} m.`, [`d = v₀t + ½at², and v₀ = 0`, `t² = ${t * t}`, `d = ½ × ${a} × ${t * t} = ${d} m`],
        [[a * t * t, `You forgot the ½: d = ½·a·t².`], [a * t, `${a * t} m/s is its final SPEED (v = a·t), not the distance.`], [r2(a * t / 2), `You forgot to square the time.`]]); } },
    { id: 'torq', g: 'Physics', n: 'Torque (wrenches & levers)', gen() {
      const F = R(10, 80), cm = pk([20, 25, 30, 40, 50, 75]), m = cm / 100, T = Math.round(F * m * 100) / 100;
      return Q(`You push a wrench with ${F} N, ${cm} cm from the bolt, at a right angle. Torque? (N·m)`, r2(T), `Torque = force × distance (in meters): ${F} × ${m} = ${r2(T)} N·m.`, [`Convert: ${cm} cm = ${m} m`, `τ = F × r = ${F} × ${m}`, `τ = ${r2(T)} N·m`],
        [[F * cm, `You used centimeters. Convert first: ${cm} cm = ${m} m.`], [r2(F / m), `Torque multiplies: τ = F × r. It doesn't divide.`], [r2(F + m), `Torque is force TIMES distance, not plus.`]], k => r2(T + k * 2)); } },
    { id: 'unit', g: 'Physics', n: 'Unit conversions', gen() {
      const v = pk([18, 36, 54, 72, 90, 108, 126, 144]);
      return Q(`A car moves at ${v} km/h. What is that in m/s?`, r2(v / 3.6), `km/h → m/s: ×1000 (km to m) and ÷3600 (h to s), which is ÷3.6. ${v} ÷ 3.6 = ${r2(v / 3.6)} m/s.`, [`${v} km/h × 1000 m/km = ${v * 1000} m/h`, `÷ 3600 s/h = ${r2(v / 3.6)} m/s`, `Shortcut: km/h ÷ 3.6 = m/s`],
        [[r2(v * 3.6), `You multiplied by 3.6. Going from km/h to m/s makes the number SMALLER: ÷ 3.6.`], [r2(v / 60), `÷60 only turns hours into minutes. You also need km → m and minutes → seconds: overall ÷3.6.`], [v * 1000, `You changed km to m but forgot hours → seconds (÷3600).`]]); } }
  ];
  /* ---------- shared question card: wrong pick → why that pick fails, then the right answer and the steps ---------- */
  function quizCard(host, q, onDone) {
    const d = document.createElement('div'); d.className = 'kk-q';
    d.innerHTML = `<p style="font-size:17px;font-weight:800">${esc(q.q)}</p>${q.o.map((o, j) => `<button class="o" data-j="${j}">${esc(o)}</button>`).join('')}<div class="kk-why"></div>`;
    host.append(d);
    d.querySelectorAll('.o').forEach(b => b.onclick = () => {
      if (d.querySelector('.o:disabled')) return; const j = +b.dataset.j, ok = j === q.a, W = k => (q.w && q.w[k]) || '';
      d.querySelectorAll('.o').forEach(z => z.disabled = true); b.classList.add(ok ? 'ok' : 'no'); d.querySelectorAll('.o')[q.a].classList.add('ok');
      const w = d.querySelector('.kk-why');
      w.innerHTML = ok ? `<div class="kk-ex ok"><b>✅ Why it's right:</b> ${esc(W(j) || 'Nice work.')}</div>`
        : `<div class="kk-ex no"><b>Why “${esc(q.o[j])}” isn't it:</b> ${esc(W(j) || 'It misses the key idea.')}</div><div class="kk-ex ok"><b>The answer is “${esc(q.o[q.a])}”:</b> ${esc(W(q.a))}</div>`;
      if (q.steps && q.steps.length) w.insertAdjacentHTML('beforeend', `<details class="kk-oth" ${ok ? '' : 'open'}><summary>Step by step</summary><ol>${q.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`);
      const L = q.o.map((o, k) => k === q.a || k === j || !W(k) ? '' : `<li><b>${esc(o)}</b>: ${esc(W(k))}</li>`).join('');
      if (L) w.insertAdjacentHTML('beforeend', `<details class="kk-oth"><summary>Why the other answers are wrong</summary><ul>${L}</ul></details>`);
      onDone && onDone(ok);
    });
    return d;
  }
  /* ---------- 🎯 Practice ---------- */
  const groups = () => [...new Set(SK.map(s => s.g))];
  function practice(sel) {
    const st = LS.get(key('prac'), { s: {}, day: '', dn: 0, dok: 0, best: 0, run: 0 });
    if (st.day !== today()) { st.day = today(); st.dn = 0; st.dok = 0; }
    const b = sheet('🎯 Practice'); sel = sel || 'mix';
    const bar = document.createElement('div'); bar.className = 'kk-row';
    [['mix', '🎯 Smart mix']].concat(groups().map(g => [g, g])).forEach(([v, t]) => { const c = document.createElement('button'); c.className = 'kk-chip' + (sel === v ? ' on' : ''); c.textContent = t; c.onclick = () => practice(v); bar.append(c); });
    const info = document.createElement('p'); info.className = 'kk-mu'; const area = document.createElement('div');
    b.append(bar, info, area);
    const lvl = id => { const x = st.s[id] || {}; return (x.st || 0) >= 6 ? 3 : (x.st || 0) >= 3 ? 2 : 1; };
    const choose = () => { const pool = sel === 'mix' ? SK : SK.filter(s => s.g === sel);
      if (sel !== 'mix') return pk(pool);
      const sc = s => { const x = st.s[s.id] || { n: 0, ok: 0 }; return (x.ok + 1) / (x.n + 2) + Math.random() * .35; };   /* weakest skills come up most */
      return pool.slice().sort((p, q) => sc(p) - sc(q))[0]; };
    const paintInfo = () => { info.innerHTML = `🔥 Streak ${st.run} · best ${st.best} · today ${st.dok}/${st.dn} right`; };
    const next = (sk) => {
      sk = sk || choose(); const L = lvl(sk.id), q = sk.gen(L); area.innerHTML = `<div class="kk-mu" style="margin-top:4px">${esc(sk.g)} · <b>${esc(sk.n)}</b> · ${'★'.repeat(L)}${'☆'.repeat(3 - L)}</div>`; paintInfo();
      quizCard(area, q, ok => {
        const x = st.s[sk.id] || (st.s[sk.id] = { n: 0, ok: 0, st: 0 }); x.n++; st.dn++; if (KK.score) KK.score(sk.n, ok ? 1 : 0, 1);
        if (ok) { x.ok++; x.st++; st.dok++; st.run++; st.best = Math.max(st.best, st.run); } else { x.st = Math.max(0, x.st - 2); st.run = 0; }
        LS.set(key('prac'), st); paintInfo();
        const row = document.createElement('div'); row.className = 'kk-row';
        row.innerHTML = `<button class="kk-b kk-n">Next ›</button>${ok ? '' : '<button class="kk-b alt kk-s">Try a similar one</button>'}${sk.les && window.CX ? '<button class="kk-b alt kk-l">🎬 Lesson</button>' : ''}`;
        area.append(row); row.querySelector('.kk-n').onclick = () => next();
        const s2 = row.querySelector('.kk-s'); if (s2) s2.onclick = () => next(sk);
        const l2 = row.querySelector('.kk-l'); if (l2) l2.onclick = () => lesson(sk.les);
        if (ok && x.st === 3 || ok && x.st === 6) area.insertAdjacentHTML('afterbegin', `<div class="kk-ex ok"><b>⬆️ Level up!</b> ${esc(sk.n)} questions get harder now.</div>`);
      });
    };
    next();
  }
  /* ---------- ✍️ Essay & video check ---------- */
  const PRESET = [
    { n: 'Science Ambassador (video, due 12/14)', kind: 'video', mins: 3, p: 'Make a video of up to 3 minutes that teaches a science, technology, engineering or math topic you love, in a fun and clear way. (Paste the exact prompt from the scholarship page if it is different.)' },
    { n: 'Burger King Scholars (due 12/15)', kind: 'essay', p: '' }, { n: 'Frisco Education Foundation (due 12/18)', kind: 'essay', p: '' },
    { n: 'Taco Bell Live Más (due 1/5)', kind: 'video', p: '' }, { n: 'Other scholarship or college essay', kind: 'essay', p: '' }];
  function essay() {
    const D = LS.get(key('essay'), { i: 0, p: PRESET[0].p, kind: PRESET[0].kind, text: '' }), b = sheet('✍️ Essay & video check');
    b.innerHTML = `<p class="kk-mu">Paste your draft. I'll check it against the prompt and tell you what works and what to fix. I never rewrite it; it stays your voice.</p>
      <label class="kk-mu">Which one?</label><div class="kk-row kk-pre"></div>
      <label class="kk-mu">The prompt and rules (word or time limit)</label><textarea class="kk-p" rows="3" placeholder="Paste the prompt from the scholarship page"></textarea>
      <div class="kk-row kk-k"></div>
      <label class="kk-mu">Your draft</label><textarea class="kk-t" rows="10" placeholder="Paste your essay or video script here"></textarea>
      <p class="kk-mu kk-wc"></p><div class="kk-row"><button class="kk-b kk-go">Check my draft</button></div><div class="kk-out"></div>`;
    const P = b.querySelector('.kk-p'), T = b.querySelector('.kk-t'), wc = b.querySelector('.kk-wc');
    const save = () => { D.p = P.value; D.text = T.value; LS.set(key('essay'), D); count(); };
    const count = () => { const n = (T.value.match(/\S+/g) || []).length, m = PRESET[D.i] && PRESET[D.i].mins; wc.textContent = D.kind === 'video' ? `${n} words ≈ ${Math.floor(n / 150)}:${String(Math.round(n % 150 / 2.5)).padStart(2, '0')} spoken${m ? ` (limit ${m}:00${n > m * 150 ? ', too long' : ''})` : ''}` : `${n} words`; };
    const kinds = () => { const k = b.querySelector('.kk-k'); k.innerHTML = ''; [['essay', '📝 Essay'], ['video', '🎥 Video script']].forEach(([v, t]) => { const c = document.createElement('button'); c.className = 'kk-chip' + (D.kind === v ? ' on' : ''); c.textContent = t; c.onclick = () => { D.kind = v; kinds(); save(); }; k.append(c); }); };
    const pres = () => { const r = b.querySelector('.kk-pre'); r.innerHTML = ''; PRESET.forEach((x, i) => { const c = document.createElement('button'); c.className = 'kk-chip' + (D.i === i ? ' on' : ''); c.textContent = x.n; c.onclick = () => { if (D.i !== i) { D.i = i; D.kind = x.kind; P.value = x.p; } pres(); kinds(); save(); }; r.append(c); }); };
    P.value = D.p || ''; T.value = D.text || ''; P.oninput = T.oninput = save; pres(); kinds(); count();
    b.querySelector('.kk-go').onclick = async () => {
      const out = b.querySelector('.kk-out'), go = b.querySelector('.kk-go');
      if ((T.value.match(/\S+/g) || []).length < 15) { out.innerHTML = '<div class="kk-ex no">Paste a bit more of your draft first (at least a few sentences).</div>'; return; }
      go.disabled = true; out.innerHTML = '<p class="kk-mu">Reading your draft… <span class="kk-dots"><i></i><i></i><i></i></span> (up to a minute)</p>';
      const r = await call('essay', { name: PRESET[D.i] ? PRESET[D.i].n : '', prompt: P.value, kind: D.kind, text: T.value }, 90000); go.disabled = false;
      const x = r && r.ok;
      if (!x || x.cap) { out.innerHTML = `<div class="kk-ex no">${x && x.cap ? 'The checker has done its daily maximum. Try again tomorrow.' : 'The checker is busy right now. Try again in a few minutes.'}</div>`; return; }
      const li = a => a.map(s => `<li>${esc(s)}</li>`).join('');
      out.innerHTML = `<div class="kk-lv"><h3>Score: ${x.score}/10</h3><div class="kk-bar"><i style="width:${x.score * 10}%"></i></div><p>${esc(x.fits)}</p></div>
        ${x.strong.length ? `<div class="kk-ex ok"><b>✅ What works</b><ul>${li(x.strong)}</ul></div>` : ''}
        ${x.fix.length ? `<div class="kk-ex no"><b>🛠️ Fix next (most important first)</b><ol>${li(x.fix)}</ol></div>` : ''}
        ${x.rules.length ? `<div class="kk-ex no"><b>⚠️ Rules check</b><ul>${li(x.rules)}</ul></div>` : ''}
        ${x.next ? `<div class="kk-ex ok"><b>💬 Make it more you:</b> ${esc(x.next)}</div>` : ''}<p class="kk-mu">Change your draft, then check again. Your draft is saved on this phone.</p>`;
      const H = LS.get(key('essayh'), []); H.push({ d: today(), n: PRESET[D.i] ? PRESET[D.i].n : '', s: x.score }); LS.set(key('essayh'), H.slice(-20));
    };
  }
  /* ---------- weekly feeds (🤖 AI × ME, 🚀 head start) ---------- */
  const weekOf = d => { const t = new Date(d + 'T12:00'); t.setDate(t.getDate() - t.getDay()); return t.toISOString().slice(0, 10); };   /* week starts Sunday */
  async function feed(kind, b, draw) {
    const C = LS.get(key('vf.' + kind), null);
    if (C && C.at && weekOf(C.at) === weekOf(today()) && C.data) return draw(C.data);
    b.innerHTML = `<p class="kk-mu">Getting this week's ${kind === 'ai' ? 'stories' : 'quests'}… <span class="kk-dots"><i></i><i></i><i></i></span><br>The first open of the week takes up to a minute.</p>`;
    let subs = []; try { const f = O().subs; subs = (typeof f === 'function' ? f() : f) || []; } catch (e) {}
    for (let t = 0; t < 3; t++) {
      const r = await call('vfeed', { kind, subs }, 150000), x = r && r.ok;
      if (x && (x.cards || x.quests)) { LS.set(key('vf.' + kind), { at: today(), data: x }); if (b.isConnected) draw(x); return; }
      if (!(x && x.busy)) break; await new Promise(z => setTimeout(z, 20000));
    }
    if (C && C.data) return draw(C.data);
    if (b.isConnected) { b.innerHTML = `<div class="kk-ex no">Couldn't load this week's ${kind === 'ai' ? 'stories' : 'quests'} right now.</div><div class="kk-row"><button class="kk-b">Try again</button></div>`; b.querySelector('.kk-b').onclick = () => feed(kind, b, draw); }
  }
  function readAloud(text) { if (window.CX && CX.speak) { const L = String(text).match(/[^.!?]+[.!?]*\s*/g) || [text]; let i = 0; const nx = () => { if (i < L.length) CX.speak(L[i++], nx); }; return nx(); } try { speechSynthesis.cancel(); const v = speechSynthesis.getVoices().find(v => /^en/i.test(v.lang) && /natural|neural|premium|enhanced/i.test(v.name)); if (!v) return; const u = new SpeechSynthesisUtterance(text); u.voice = v; u.rate = 1.02; speechSynthesis.speak(u); } catch (e) {} }
  const toCX = (c, labs, id) => ({ id: 'gen-' + String(id).replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 40), track: 'gen', subj: c.sub || c.tag || 'Engineering', title: c.t, fig: '', hook: c.hook || '',
    nodes: c.panels.map((p, i) => ({ id: 's' + i, label: labs[i] || 'Part ' + (i + 1), sub: '', detail: p.length > 140 ? p.slice(0, 137) + '…' : p })), edges: c.panels.slice(1).map((p, i) => ['s' + i, 's' + (i + 1), '']),
    steps: c.panels.map((p, i) => ({ n: 's' + i, say: p })), quiz: c.q && c.o ? [[c.q, c.o, c.a, (c.w || [])[c.a] || '', c.w || []]] : [], tip: '' });
  function cardView(host, c, label, onRight, labs, id) {
    const d = document.createElement('div'); d.className = 'kk-lv';
    d.innerHTML = `<div class="kk-mu">${esc(label)}</div><h3>${esc(c.t)}</h3>${c.hook ? `<p><b>${esc(c.hook)}</b></p>` : ''}
      ${c.panels.map((p, i) => `<div class="kk-day" style="align-items:flex-start"><span class="d" style="min-width:28px;font-size:20px">${i + 1}</span><span>${esc(p)}</span></div>`).join('')}
      <div class="kk-row">${window.CX ? '<button class="kk-b kk-play">▶ Watch & listen</button>' : ''}<button class="kk-b alt kk-say">🔊 Read to me</button></div><div class="kk-qh"></div>`;
    d.querySelector('.kk-say').onclick = () => readAloud([c.t, c.hook].concat(c.panels).filter(Boolean).join('. '));
    const pl = d.querySelector('.kk-play'); if (pl) pl.onclick = () => { try { window.CX && CX.hush ? CX.hush() : speechSynthesis.cancel(); } catch (e) {} KK.close(); CX.open(toCX(c, labs || [], id || c.t)); };
    if (c.q) { const h = d.querySelector('.kk-qh'); h.insertAdjacentHTML('beforeend', '<p class="kk-mu" style="margin:10px 0 0"><b>Quick check</b></p>'); quizCard(h, { q: c.q, o: c.o, a: c.a, w: c.w }, ok => ok && onRight && onRight()); }
    host.append(d); return d;
  }
  function aiFeed() {
    const b = sheet('🤖 AI × Mechanical Eng');
    feed('ai', b, x => { const seen = LS.get(key('aiseen'), {}); b.innerHTML = `<p class="kk-mu">New real stories every Sunday, tied to your own subjects.${x.week ? ` This week: <b>${esc(x.week)}</b>` : ''}</p>`;
      x.cards.forEach((c, i) => { const k = (x.wk || '') + i; cardView(b, c, `${c.tag || 'AI'} · story ${i + 1} of ${x.cards.length}${seen[k] ? ' · ✓ checked' : ''}`, () => { seen[k] = 1; LS.set(key('aiseen'), seen); }, ['What happened', 'How the AI works', 'Your link'], 'ai-' + k); }); });
  }
  function head() {
    const b = sheet('🚀 Engineering head start');
    feed('head', b, x => { const dn = LS.get(key('head'), {}), Q = x.quests, todayN = new Date().getDay() + 1, n = Q.filter((q, i) => dn[(x.wk || '') + i]).length;
      b.innerHTML = `<p class="kk-mu">A new theme every Sunday: 7 two-minute quests, one a day, so first-year engineering feels easy.</p><div class="kk-lv"><h3>This week: ${esc(x.theme || '')}</h3><div class="kk-bar"><i style="width:${Math.round(n / Q.length * 100)}%"></i></div><div class="kk-mu">${n}/${Q.length} quests done</div></div><div class="kk-row kk-days"></div><div class="kk-one"></div>`;
      const one = b.querySelector('.kk-one'), show = i => { one.innerHTML = ''; b.querySelectorAll('.kk-days .kk-chip').forEach((c, j) => c.classList.toggle('on', j === i)); cardView(one, Q[i], `Day ${i + 1} · ${Q[i].sub || 'Engineering'}`, () => { dn[(x.wk || '') + i] = 1; LS.set(key('head'), dn); }, ['Where you see it', 'The idea', 'Pro tip'], 'hs-' + (x.wk || '') + i); };
      Q.forEach((q, i) => { const c = document.createElement('button'); c.className = 'kk-chip'; c.textContent = (dn[(x.wk || '') + i] ? '✓ ' : '') + 'Day ' + (i + 1); c.onclick = () => show(i); b.querySelector('.kk-days').append(c); });
      show(Math.min(todayN, Q.length) - 1); });
  }
  /* ---------- 🤖 AI Lab: for a skeptic. AI = data + a guess + a derivative; the best engineers are the ones who can catch its mistakes ---------- */
  const CATCH = [
    { t: 'A 1200 kg car speeds up at 3 m/s². What net force does it need?', l: ['F = m × a', 'F = 1200 × 3', 'F = 360 N', 'So the engine needs at least 360 N of net force.'], bad: 2, why: '1200 × 3 = 3600 N, not 360. A dropped zero. Sanity check: moving a whole car takes thousands of newtons.' },
    { t: 'A car drives at 90 km/h for 10 seconds. How far does it go?', l: ['From km/h to m/s, divide by 3.6', '90 ÷ 3.6 = 25 m/s', 'So the car moves at 25 m/s', 'In 10 seconds it covers 25 m'], bad: 3, why: 'Distance = speed × time = 25 × 10 = 250 m. The AI forgot to multiply by the time. Units check: m/s × s = m.' },
    { t: 'You push a wrench with 40 N, 25 cm from the bolt, at a right angle. Torque?', l: ['Torque = force × distance', 'Distance = 25 cm = 0.25 m', 'Torque = 40 × 25 = 1000 N·m', 'Pushing farther from the bolt would give more torque.'], bad: 2, why: 'It converted to 0.25 m, then used 25 anyway: 40 × 0.25 = 10 N·m. AI often forgets its own earlier step.' },
    { t: 'What is the slope of y = x³ at x = 2?', l: ['The derivative of x³ is 3x²', 'At x = 2: 3 × 2² = 3 × 4', '= 12', 'So the slope at x = 2 is 8'], bad: 3, why: 'It found 12, then wrote 8. That is 2³, the HEIGHT of the curve, not its slope. Mixing up a value and a slope is a classic AI slip.' },
    { t: 'A 5 m ladder leans on a wall with its foot 3 m out. How high does it reach?', l: ['Ladder, wall and ground make a right triangle', 'height² = 5² + 3² = 34', 'height = √34 ≈ 5.8 m', 'So it reaches about 5.8 m up the wall'], bad: 1, why: 'The ladder is the longest side, so height² = 5² − 3² = 16 and the height is 4 m. Sanity check: a 5 m ladder can never reach 5.8 m.' },
    { t: 'You lift a 10 kg box 2 m. How much work is that? (g = 9.8 m/s²)', l: ['Work = force × distance', 'Force = weight = 10 × 9.8 = 98 N', 'Work = 98 × 2 = 196 J', 'Lifting it twice as high takes four times the work'], bad: 3, why: 'Work grows in step with height: twice as high = twice the work (392 J), not four times. The AI used a squared rule where there is none.' },
    { t: 'A ball is dropped from rest. How far does it fall in 2 s? (g = 9.8 m/s²)', l: ['From rest: d = ½ g t²', 'd = ½ × 9.8 × 2', 'd = 9.8 m', 'After 2 s it is moving at 9.8 × 2 = 19.6 m/s'], bad: 1, why: 'It forgot to square the time: d = ½ × 9.8 × 2² = 19.6 m.' },
    { t: 'Find the derivative of (3x + 1)².', l: ['Use the chain rule', 'Outer part: 2(3x + 1)', 'Inner derivative: 3', 'Answer: 2(3x + 1)'], bad: 3, why: 'It found the inner derivative (3) and then never multiplied by it. The answer is 6(3x + 1).' },
    { t: 'A rod with cross-section 0.0002 m² carries 4000 N. What is the stress?', l: ['Stress = force ÷ area', 'Stress = 4000 ÷ 0.0002', '= 2,000,000 Pa = 2 MPa', 'A thicker rod would have less stress'], bad: 2, why: '4000 ÷ 0.0002 = 20,000,000 Pa = 20 MPa. Dividing by 0.0002 is multiplying by 5000. Count the zeros!' },
    { t: 'A sensor reads 10, 11, 9, 10 and 60. What is the typical reading?', l: ['Add them: 10 + 11 + 9 + 10 + 60 = 100', 'Divide by 5: 100 ÷ 5 = 20', 'So the typical reading is 20', 'Use 20 to set the alarm level'], bad: 2, why: 'The math is right, but 60 is clearly a glitch. The typical reading is about 10 (the median). AI often reports a number without asking whether the data makes sense. Engineers ask.' }];
  function catchAI() {
    const b = sheet('🕵️ Catch the AI'), order = CATCH.map((x, i) => i).sort(() => Math.random() - .5); let k = 0, score = 0;
    const one = () => {
      if (k >= order.length) { const best = Math.max(score, LS.get(key('catch'), 0)); LS.set(key('catch'), best);
        b.innerHTML = `<div class="kk-lv" style="text-align:center"><h3>${score >= 8 ? '🏆 Senior engineer level' : score >= 5 ? '🕵️ Sharp eye' : '💪 Good start'}</h3><p style="font-size:22px"><b>You caught ${score} of ${order.length}</b></p><p>That is the real skill: AI is fast, but it makes confident mistakes. Engineers who can check it are the ones trusted with the bridge.</p><p class="kk-mu">Pro checks: units, size (does it make sense?), and redo one step by hand. Best: ${best}/10</p><div class="kk-row" style="justify-content:center"><button class="kk-b">Play again</button></div></div>`;
        b.querySelector('.kk-b').onclick = catchAI; return; }
      const x = CATCH[order[k]]; let tries = 0;
      b.innerHTML = `<p class="kk-mu">Problem ${k + 1} of ${order.length} · caught ${score}</p><div class="kk-lv"><b>${esc(x.t)}</b></div><p class="kk-mu">🤖 The AI's answer. Tap the FIRST line where it goes wrong:</p><div class="kk-q">${x.l.map((s, j) => `<button class="o" data-j="${j}">${j + 1}. ${esc(s)}</button>`).join('')}</div><div class="kk-why"></div>`;
      b.querySelectorAll('.o').forEach(btn => btn.onclick = () => { if (btn.disabled) return; const j = +btn.dataset.j, w = b.querySelector('.kk-why');
        if (j === x.bad) { if (!tries) score++; btn.classList.add('ok'); b.querySelectorAll('.o').forEach(z => z.disabled = true); w.innerHTML = `<div class="kk-ex ok"><b>🕵️ Caught it!</b> ${esc(x.why)}</div><div class="kk-row"><button class="kk-b">Next ›</button></div>`; w.querySelector('.kk-b').onclick = () => { k++; one(); }; return; }
        tries++; btn.classList.add('no'); btn.disabled = true;
        if (tries < 2) { w.innerHTML = `<div class="kk-ex no"><b>That line checks out.</b> ${j < x.bad ? 'The mistake comes later.' : 'Look earlier: something before this already went wrong.'} One more try.</div>`; return; }
        b.querySelectorAll('.o').forEach(z => z.disabled = true); b.querySelectorAll('.o')[x.bad].classList.add('ok');
        w.innerHTML = `<div class="kk-ex ok"><b>It was line ${x.bad + 1}.</b> ${esc(x.why)}</div><div class="kk-row"><button class="kk-b">Next ›</button></div>`; w.querySelector('.kk-b').onclick = () => { k++; one(); }; });
    };
    one();
  }
  function train() {
    const b = sheet('🧪 Train your own AI');
    const base = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => [x, Math.round((2.5 * x + (Math.random() * 2 - 1)) * 10) / 10]);
    let w = 0.3, steps = 0, big = false, glitch = false;
    b.innerHTML = `<p>A spring stretches more when you pull harder. Here are 10 real-style readings: <b>stretch (cm)</b> and <b>force (N)</b>. Your mini-AI has ONE number to learn: <b>w</b>, in <b>force = w × stretch</b>. It starts with a bad guess.</p>
      <canvas width="640" height="400" style="width:100%;max-width:520px;display:block;margin:6px auto;border-radius:14px;background:#fff;border:2px solid #111"></canvas>
      <div class="kk-lv" style="margin-top:6px"><b class="kk-st"></b><div class="kk-mu kk-ex2"></div></div>
      <div class="kk-row"><button class="kk-b" data-a="1">Learn 1 step</button><button class="kk-b" data-a="10">Learn 10 steps</button><button class="kk-b alt" data-a="r">Reset</button></div>
      <div class="kk-row"><button class="kk-chip" data-a="big">🦘 Giant steps</button><button class="kk-chip" data-a="gl">⚡ Add a broken sensor reading</button></div>
      <details class="kk-oth"><summary>What is the AI actually doing?</summary><p>Each step it measures its error: the average of (guess − real)². The <b>derivative</b> of that error with respect to w says which way is downhill and how steep. It moves w a little downhill. That is <b>gradient descent</b>, the same calculus you are learning. Every modern AI learns this way, just with billions of numbers instead of one.</p></details>`;
    const cv = b.querySelector('canvas'), g = cv.getContext('2d');
    const data = () => glitch ? base.concat([[8, 60]]) : base;
    const err = () => { const D = data(); return D.reduce((s, [x, y]) => s + (w * x - y) ** 2, 0) / D.length; };
    const step = () => { const D = data(), gr = D.reduce((s, [x, y]) => s + 2 * (w * x - y) * x, 0) / D.length; w -= (big ? 0.03 : 0.004) * gr; steps++; };
    const draw = () => {
      const W = 640, H = 400, P = 46, ymax = glitch ? 70 : 40, X = x => P + x / 11 * (W - P - 14), Y = y => H - P - Math.max(-5, Math.min(ymax + 5, y)) / ymax * (H - P - 14);
      g.clearRect(0, 0, W, H); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, 10); g.lineTo(P, H - P); g.lineTo(W - 8, H - P); g.stroke();
      g.fillStyle = '#111'; g.font = '700 18px system-ui,sans-serif'; g.fillText('stretch (cm) →', W - 170, H - 12); g.save(); g.translate(16, 150); g.rotate(-Math.PI / 2); g.fillText('force (N) →', 0, 0); g.restore();
      g.font = '14px system-ui,sans-serif'; for (let x = 0; x <= 10; x += 2) g.fillText(x, X(x) - 4, H - P + 18); for (let y = 0; y <= ymax; y += 10) g.fillText(y, 14, Y(y) + 5);
      g.strokeStyle = '#e11d48'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(11), Y(w * 11)); g.stroke();
      data().forEach(([x, y], i) => { g.fillStyle = i >= 10 ? '#f59e0b' : '#1d4ed8'; g.beginPath(); g.arc(X(x), Y(y), 8, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); });
      const e = err(), off = !isFinite(w) || Math.abs(w) > 1e3;
      b.querySelector('.kk-st').textContent = off ? '💥 The AI blew up: its steps were too big and it jumped right past the answer.' : `Step ${steps} · w = ${w.toFixed(3)} N per cm · error = ${e < 1e5 ? e.toFixed(2) : '∞'}`;
      b.querySelector('.kk-ex2').textContent = off ? 'Turn off Giant steps and press Reset. Real engineers tune this "learning rate" all the time.'
        : glitch ? `The broken reading (orange) drags the red line up. The AI can't tell a glitch from real data, but you can. Bad data in, bad AI out. Prediction at 12 cm: ${(w * 12).toFixed(1)} N.`
        : steps === 0 ? 'The red line is the AI\'s first guess. Press Learn and watch the error fall.'
        : e < 1 ? `Learned! w ≈ ${w.toFixed(2)}, so this spring needs about ${w.toFixed(1)} N per cm. Prediction at 12 cm: ${(w * 12).toFixed(1)} N. You just trained an AI with calculus. 🎉`
        : big ? 'Giant steps: watch it jump back and forth over the answer.' : 'Getting closer. Each step uses the derivative of the error to decide which way to move.';
    };
    b.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
      if (k === '1') step(); else if (k === '10') for (let i = 0; i < 10; i++) step(); else if (k === 'r') { w = 0.3; steps = 0; }
      else if (k === 'big') { big = !big; a.classList.toggle('on', big); } else if (k === 'gl') { glitch = !glitch; a.classList.toggle('on', glitch); a.textContent = glitch ? '⚡ Remove the broken reading' : '⚡ Add a broken sensor reading'; }
      draw(); });
    draw();
  }
  function aiLab() {
    const b = sheet('🤖 AI Lab'), best = LS.get(key('catch'), 0);
    b.innerHTML = `<div class="kk-lv"><h3>You don't have to love chatbots.</h3><p>Here is the secret: AI is just math you already know. Data, a guess, and a derivative that fixes the guess. Engineers who understand that, and can catch AI's mistakes, are the ones who lead the projects.</p></div>`;
    [['🕵️', 'Catch the AI', `The AI solved 10 engineering problems, and each one has a mistake. Find it before the bridge breaks.${best ? ' Best: ' + best + '/10' : ''}`, catchAI],
     ['🧪', 'Train your own AI', "Teach a mini-AI Hooke's law from spring data. Watch calculus do the learning, then break it on purpose.", train],
     ['📰', 'This week: AI at work in engineering', '5 real stories, new every Sunday, tied to your classes. Each one plays with voice.', aiFeed]].forEach(([i, t, d, f]) => { const x = document.createElement('button'); x.className = 'kk-tile'; x.innerHTML = `<i>${i}</i><span><b>${esc(t)}</b><span class="kk-mu">${d}</span></span>`; x.onclick = f; b.append(x); });
  }
  const eng = !window.MYPATH || MYPATH.news() === 'eng';
  KK.addTile(['🎯', 'Practice', 'Endless questions from algebra to calculus and physics. A wrong pick shows exactly what went wrong.', () => practice()])
    .addTile(['✍️', 'Essay & video check', 'Paste a scholarship essay or video script. Get feedback against the prompt; never rewritten.', essay])
    .addTile(['🤖', 'AI Lab', 'Catch the AI\'s mistakes, train your own mini-AI with calculus, and read this week\'s AI stories.', aiLab]);
  if (eng) KK.addTile(['🚀', 'Engineering head start', 'A new weekly theme: 7 two-minute quests in calculus and physics for your first year.', head]);
  KK.plus = { SK, CATCH, practice, essay, aiFeed, head, aiLab, catchAI, train };
})();
