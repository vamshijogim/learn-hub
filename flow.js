/* FLOW: tiny animated, tappable flow diagrams. Shared by Study Notes and the kids' apps.
   FLOW.mount(el, spec, {onPick, light}) -> {focus(id), seenAll(), destroy()}
   spec = {title, nodes:[{id,label,sub,detail}], edges:[[from,to,label]]}. All text is escaped here. */
(function () {
  if (window.FLOW) return;
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const CSS = `.fl{--bg:#1e293b;--ln:#475569;--tx:#e2e8f0;--mu:#94a3b8;--on:#2563eb;--onl:#93c5fd}
.fl.light{--bg:#fff;--ln:#cbd5e1;--tx:#0f172a;--mu:#64748b;--on:#7c3aed;--onl:#c4b5fd}
.fl svg{display:block;width:100%;height:auto;touch-action:manipulation;user-select:none}
.fl .nd rect{fill:var(--bg);stroke:var(--ln);stroke-width:2;transition:fill .35s,stroke .35s}
.fl .nd text{fill:var(--tx);font:700 13px system-ui,-apple-system,"Segoe UI",sans-serif;pointer-events:none}
.fl .nd .s{font-weight:500;font-size:11px;fill:var(--mu)}
.fl .nd{cursor:pointer;transition:transform .35s;transform-box:fill-box;transform-origin:center}
.fl .nd.on{transform:scale(1.06)}.fl .nd.on rect{fill:var(--on);stroke:var(--onl);filter:drop-shadow(0 0 8px var(--onl))}.fl .nd.on text{fill:#fff}.fl .nd.on .s{fill:#ede9fe}
.fl .nd.seen:not(.on) rect{stroke:#22c55e}
.fl .ed{fill:none;stroke:var(--ln);stroke-width:2;transition:stroke .35s}.fl .ed.on{stroke:var(--onl);stroke-width:3}
.fl .el{font:600 10px system-ui,sans-serif;fill:var(--mu)}
.fl .dot{fill:#f59e0b}
.fl .det{margin:6px 2px 0;padding:8px 10px;border-radius:10px;background:rgba(124,58,237,.12);font:14px/1.45 system-ui,sans-serif;color:var(--tx)}
.fl .det:empty{display:none}`;
  function css() { if (document.getElementById("flcss")) return; const s = document.createElement("style"); s.id = "flcss"; s.textContent = CSS; document.head.append(s); }
  function wrap(t, n) { const w = String(t).split(/\s+/), out = []; let cur = ""; w.forEach(x => { if ((cur + " " + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + " " + x).trim(); }); if (cur) out.push(cur); return out.slice(0, 2).map((l, i, a) => i === 1 && out.length > 2 ? l.slice(0, n - 1) + "…" : l); }
  function order(nodes, edges) {
    const ids = nodes.map(n => n.id), indeg = {}, adj = {}; ids.forEach(i => { indeg[i] = 0; adj[i] = []; });
    edges.forEach(([a, b]) => { if (adj[a] && b in indeg) { adj[a].push(b); indeg[b]++; } });
    const q = ids.filter(i => !indeg[i]), out = [], seen = {};
    while (q.length) { const x = q.shift(); if (seen[x]) continue; seen[x] = 1; out.push(x); adj[x].forEach(y => { if (--indeg[y] <= 0) q.push(y); }); }
    ids.forEach(i => { if (!seen[i]) out.push(i); });
    return out.map(i => nodes.find(n => n.id === i));
  }
  function mount(el, spec, o) {
    css(); o = o || {};
    const nodes = (spec.nodes || []).filter(n => n && n.id).slice(0, 10), ids = new Set(nodes.map(n => n.id));
    const edges = (spec.edges || []).filter(e => Array.isArray(e) && ids.has(e[0]) && ids.has(e[1])).slice(0, 16);
    const ord = order(nodes, edges), W = 150, H = 62, GX = 42, GY = 50;
    const cols = Math.max(1, Math.min(ord.length, (el.clientWidth || 360) < 520 ? 2 : 4)), P = {};
    ord.forEach((n, k) => { const r = Math.floor(k / cols), c0 = k % cols, c = r % 2 ? cols - 1 - c0 : c0; P[n.id] = { x: 10 + c * (W + GX), y: 10 + r * (H + GY) }; });
    const VW = 20 + cols * W + (cols - 1) * GX, VH = 20 + Math.ceil(ord.length / cols) * (H + GY) - GY;
    const ctr = id => ({ x: P[id].x + W / 2, y: P[id].y + H / 2 });
    const clip = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, s = Math.min(Math.abs((W / 2 + 4) / (dx || 1e-9)), Math.abs((H / 2 + 4) / (dy || 1e-9))); return { x: a.x + dx * s, y: a.y + dy * s }; };
    let svg = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(spec.title || "diagram")}"><defs><marker id="flA${o.uid || ""}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10z" fill="currentColor"/></marker></defs>`;
    edges.forEach(([a, b, lb], i) => { const A = clip(ctr(a), ctr(b)), B = clip(ctr(b), ctr(a)); svg += `<path class="ed" data-e="${i}" data-a="${esc(a)}" data-b="${esc(b)}" d="M${A.x},${A.y} L${B.x},${B.y}" style="color:var(--ln)" marker-end="url(#flA${o.uid || ""})"/>`; if (lb) { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, hz = Math.abs(B.x - A.x) > Math.abs(B.y - A.y); svg += `<text class="el" x="${hz ? mx : mx + 7}" y="${hz ? my - 7 : my + 4}" text-anchor="${hz ? "middle" : "start"}">${esc(String(lb).slice(0, 18))}</text>`; } });
    ord.forEach(n => { const p = P[n.id], L = wrap(n.label || n.id, 19), sub = String(n.sub || "").slice(0, 24);
      svg += `<g class="nd" data-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}"><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="12"/>`;
      L.forEach((l, i) => { svg += `<text x="${p.x + W / 2}" y="${p.y + (sub ? 22 : 28) + i * 15 - (L.length > 1 ? 6 : 0)}" text-anchor="middle">${esc(l)}</text>`; });
      if (sub) svg += `<text class="s" x="${p.x + W / 2}" y="${p.y + H - 10}" text-anchor="middle">${esc(sub)}</text>`; svg += `</g>`; });
    svg += `<circle class="dot" r="6" cx="-20" cy="-20"/></svg>`;
    el.innerHTML = `<div class="fl${o.light ? " light" : ""}">${svg}<div class="det"></div></div>`;
    const root = el.firstChild, det = root.querySelector(".det"), dot = root.querySelector(".dot"); let cur = null, raf = 0; const seen = new Set();
    function detail(id) { const n = nodes.find(x => x.id === id); det.innerHTML = n && n.detail ? `<b>${esc(n.label)}</b>${n.sub ? ` · ${esc(n.sub)}` : ""}<br>${esc(n.detail)}` : ""; }
    function focus(id, quiet) {
      if (!P[id] || id === cur) return; const prev = cur; cur = id; seen.add(id);
      root.querySelectorAll(".nd").forEach(g => { g.classList.toggle("on", g.dataset.id === id); g.classList.toggle("seen", seen.has(g.dataset.id)); });
      root.querySelectorAll(".ed").forEach(p => p.classList.toggle("on", p.dataset.b === id));
      if (!quiet) detail(id);
      if (prev && P[prev]) { const a = ctr(prev), b = ctr(id), t0 = performance.now(); cancelAnimationFrame(raf);
        const step = t => { const k = Math.min(1, (t - t0) / 650), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; dot.setAttribute("cx", a.x + (b.x - a.x) * e); dot.setAttribute("cy", a.y + (b.y - a.y) * e); if (k < 1) raf = requestAnimationFrame(step); else { dot.setAttribute("cx", -20); } }; raf = requestAnimationFrame(step); }
      const g = root.querySelector(`.nd[data-id="${window.CSS && CSS.escape ? window.CSS.escape(id) : id}"]`); if (g && o.scroll !== false && g.scrollIntoView) { try { g.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }
    }
    root.addEventListener("click", e => { const g = e.target.closest(".nd"); if (!g) return; focus(g.dataset.id); detail(g.dataset.id); if (o.onPick) o.onPick(g.dataset.id); });
    root.addEventListener("keydown", e => { if (e.key === "Enter") { const g = e.target.closest(".nd"); if (g) { focus(g.dataset.id); detail(g.dataset.id); if (o.onPick) o.onPick(g.dataset.id); } } });
    return { focus, detail, seenAll: () => seen.size >= nodes.length, destroy: () => { cancelAnimationFrame(raf); el.innerHTML = ""; } };
  }
  window.FLOW = { mount, esc };
})();
