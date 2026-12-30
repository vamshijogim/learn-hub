/* See it move: animated, tappable concept maps for the family learning apps.
   Needs flow.js first. CX.card(el, track) draws the topic chips; CX.open(id) opens a lesson full screen.
   Content comes from /learn-hub/concepts/ (checked again here). Progress stays on this device (localStorage "cx.v1"). */
(function () {
  if (window.CX) return;
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/concepts\.js.*$/, '') || '/learn-hub/';
  const BAD = /\b(sex|porn|nude|naked|drug|weed|cannabis|cocaine|alcohol|beer|wine|vodka|drunk|vape|vaping|smok|cigar|gambl|casino|betting|gun|rifle|weapon|bomb|kill|suicide|self-harm|cutting|dating|kiss|hack|http|www\.)/i;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const LS = { get() { try { return JSON.parse(localStorage.getItem('cx.v1')) || {}; } catch (e) { return {}; } }, set(o) { try { localStorage.setItem('cx.v1', JSON.stringify(o)); } catch (e) {} } };
  const CSS = `.cx-card{border-radius:16px;padding:14px 16px;margin:12px 0;background:linear-gradient(135deg,#ede9fe,#e0f2fe);color:#1e1b4b;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
.cx-card h3{margin:0 0 4px;font-size:18px}.cx-card p{margin:0 0 10px;color:#4338ca}
.cx-chips{display:flex;flex-wrap:wrap;gap:8px}.cx-chip{border:1.5px solid #a5b4fc;background:#fff;color:#1e1b4b;border-radius:999px;padding:8px 12px;font:600 14px system-ui,sans-serif;cursor:pointer;min-height:40px}
.cx-chip.done{border-color:#22c55e;background:#f0fdf4}.cx-chip small{color:#6366f1;font-weight:500;margin-right:4px}
.cx-ov{position:fixed;inset:0;z-index:9999;background:#f8fafc;color:#0f172a;overflow:auto;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.cx-in{max-width:860px;margin:0 auto;padding:12px 14px 120px}.cx-top{display:flex;align-items:center;gap:8px}.cx-top h2{flex:1;margin:0;font-size:20px}
.cx-x{border:0;background:#e2e8f0;border-radius:10px;width:42px;height:42px;font-size:20px;cursor:pointer}
.cx-hook{color:#7c3aed;font-weight:600;margin:6px 0 8px}.cx-cap{position:sticky;bottom:0;background:#fff;border-top:2px solid #c4b5fd;padding:10px 12px;border-radius:14px 14px 0 0;box-shadow:0 -6px 20px rgba(0,0,0,.08);margin-top:10px}
.cx-say{min-height:3em;font-size:17px}.cx-say b{color:#7c3aed}.cx-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.cx-b{border:0;border-radius:12px;padding:10px 14px;font:700 15px system-ui,sans-serif;cursor:pointer;background:#7c3aed;color:#fff;min-height:44px}.cx-b.alt{background:#ede9fe;color:#5b21b6}
.cx-dots{display:flex;gap:5px;margin:6px 0 0}.cx-dots i{width:9px;height:9px;border-radius:50%;background:#ddd6fe}.cx-dots i.on{background:#7c3aed}
.cx-q{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin:10px 0}.cx-q button{display:block;width:100%;text-align:left;margin:6px 0;border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:10px;font:15px system-ui,sans-serif;cursor:pointer;color:#0f172a}
.cx-q button.ok{border-color:#22c55e;background:#f0fdf4}.cx-q button.no{border-color:#f87171;background:#fef2f2}.cx-ex{margin-top:8px;padding:8px 10px;border-radius:10px;font-size:14px;line-height:1.45;color:#334155;background:#f8fafc;border-left:4px solid #94a3b8}.cx-ex.ok{border-left-color:#22c55e;background:#f0fdf4}.cx-ex.no{border-left-color:#f87171;background:#fef2f2}.cx-ex.try{border-left-color:#a78bfa;background:#f5f3ff}.cx-oth{margin-top:8px;font-size:14px;color:#334155}.cx-oth summary{cursor:pointer;font-weight:700;color:#6d28d9}.cx-oth ul{margin:6px 0 0;padding-left:18px}.cx-oth li{margin:4px 0}.cx-q button:disabled{cursor:default}.cx-q button.no{opacity:.75}.cx-why{color:#475569;font-size:14px}
.cx-cap{z-index:5}.cx-st{border-radius:18px;overflow:hidden;background:#0f172a;margin:6px 0 4px}.cx-st svg{display:block;width:100%;height:auto}.cx-tl{list-style:none;margin:10px 0;padding:0;position:relative}.cx-tl:before{content:'';position:absolute;left:16px;top:10px;bottom:10px;width:3px;background:#ddd6fe;border-radius:3px}.cx-tl li{position:relative;display:flex;gap:10px;padding:6px 0;cursor:pointer}.cx-tl .d{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#fff;border:2px solid #c4b5fd;font:700 14px system-ui,sans-serif;color:#6d28d9;z-index:1;transition:all .3s}.cx-tl li.done .d{background:#22c55e;border-color:#22c55e;color:#fff;animation:cxpop .35s}.cx-tl li.on .d{background:#7c3aed;border-color:#7c3aed;color:#fff;animation:cxpulse 1.6s infinite}.cx-tl .c{flex:1;min-width:0;padding-top:6px}.cx-tl b{font-size:16px}.cx-tl .s{font-size:14px;color:#6366f1}.cx-tl li.next b{color:#64748b;font-weight:600}.cx-tl li.on .c{background:#fff;border:1.5px solid #a78bfa;border-radius:14px;padding:8px 12px;animation:cxin .35s}.cx-tl .x{font-size:15px;color:#334155;margin-top:4px}@keyframes cxpulse{50%{box-shadow:0 0 0 8px rgba(124,58,237,.15)}}@keyframes cxpop{0%{transform:scale(.6)}70%{transform:scale(1.15)}100%{transform:none}}@keyframes cxin{from{opacity:.3;transform:translateY(5px)}to{opacity:1;transform:none}}.cxs-w{animation:cxw 1.4s steps(28) both}.cxs-i{animation:cxin .5s both}.cxs-dr{stroke-dasharray:400;stroke-dashoffset:400;animation:cxdr 2s .4s ease-out forwards}.cxs-roll{animation:cxroll 2.6s .6s ease-in-out infinite alternate}.cxs-ar{transform-box:fill-box;transform-origin:0 50%;animation:cxgrow 1.2s .8s both}.cxs-bub{animation:cxbub 2.2s ease-in infinite}.cxs-pl{transform-box:fill-box;transform-origin:center;animation:cxpl 1.8s ease-in-out infinite}.cxs-gear{transform-box:fill-box;transform-origin:center;animation:cxspin 6s linear infinite}.cxs-fl{animation:cxfl 3s ease-in-out infinite}.cxs-bot .h{transform-box:fill-box;transform-origin:50% 100%}.cxs-bot.spk .h{animation:cxbob .5s ease-in-out infinite}.cxs-bot.spk .m{animation:cxm .3s steps(2) infinite}.cxs-bot .e{animation:cxblink 4s infinite}.cxs-fd{animation:cxfd .45s both}@keyframes cxfd{from{opacity:0}to{opacity:1}}.cxs-gy{transform-box:fill-box;transform-origin:50% 100%;animation:cxgy .9s both}@keyframes cxgy{from{transform:scaleY(0)}}.cxs-vo .b{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(.35)}.cxs-vo.spk .b{animation:cxwv .9s ease-in-out infinite}@keyframes cxwv{50%{transform:scaleY(1)}}@media(prefers-reduced-motion:reduce){.cx-st *{animation:none!important;opacity:1!important;clip-path:none!important;stroke-dashoffset:0!important}}@keyframes cxw{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes cxdr{to{stroke-dashoffset:0}}@keyframes cxroll{from{transform:translateX(0)}to{transform:translateX(52px)}}@keyframes cxgrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes cxbub{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-34px);opacity:0}}@keyframes cxpl{50%{transform:scale(1.12)}}@keyframes cxspin{to{transform:rotate(360deg)}}@keyframes cxfl{50%{transform:translateY(-6px)}}@keyframes cxbob{50%{transform:translateY(-3px)}}@keyframes cxm{50%{opacity:.2}}@keyframes cxblink{0%,94%,100%{opacity:1}96%{opacity:0}}@media(prefers-reduced-motion:reduce){.cx-st *{animation:none!important}}`;
  const CSS2 = `
.cx-v2 .cx-st{background:none;border-radius:20px}
.cx-scn{position:relative;height:min(54vh,470px);min-height:250px;border-radius:20px;overflow:hidden;background:linear-gradient(135deg,#0b1220,#101b33)}
.cx-scn:before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(56,189,248,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,.06) 1px,transparent 1px);background-size:28px 28px;pointer-events:none}
.cx-scn svg{position:absolute;inset:0;width:100%;height:100%}
.cx-l{transition:opacity .7s ease}.cx-l.fut{opacity:0}.cx-l.past{opacity:.78}.cx-l.now{opacity:1;filter:drop-shadow(0 0 2px rgba(251,191,36,.6))}
.cx-l.now>*:not([class*="cxs-"]){animation:cxin .6s both}
.cx-speed{display:none}
.cx-lt{position:absolute;left:14px;bottom:14px;max-width:min(70%,420px);padding:10px 14px;border-radius:14px;background:rgba(8,12,24,.78);backdrop-filter:blur(6px);color:#f8fafc;border-left:4px solid #38bdf8;opacity:0;transform:translateY(10px)}
.cx-lt.in{animation:cxlt .55s .15s forwards}@keyframes cxlt{to{opacity:1;transform:none}}
.cx-lt small{display:block;font:700 10.5px system-ui,sans-serif;letter-spacing:.12em;color:#38bdf8}.cx-lt b{display:block;font:800 19px system-ui,sans-serif;line-height:1.2}.cx-lt span{display:block;font:600 14px ui-monospace,Consolas,monospace;color:#fbbf24;margin-top:2px}
.cx-vo2{position:absolute;right:14px;top:12px;display:flex;gap:3px;align-items:center;height:18px;opacity:.35;transition:opacity .3s}.cx-vo2 i{width:3px;height:6px;border-radius:2px;background:#38bdf8}
.cx-scn.spk .cx-vo2{opacity:1}.cx-scn.spk .cx-vo2 i{animation:cxbar .8s ease-in-out infinite alternate}.cx-vo2 i:nth-child(2){animation-delay:.15s!important}.cx-vo2 i:nth-child(3){animation-delay:.3s!important}.cx-vo2 i:nth-child(4){animation-delay:.45s!important}
@keyframes cxbar{to{height:16px}}
.cx-tc{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:24px 28px;background:linear-gradient(135deg,rgba(8,12,24,.96),rgba(16,27,51,.94));color:#f8fafc;transition:opacity .6s,transform .6s}
.cx-tc.out{opacity:0;transform:scale(1.04)}
.cx-tc small{font:800 12px system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#38bdf8;animation:cxin .6s both}
.cx-tc h3{margin:8px 0 10px;font:800 clamp(24px,5vw,40px)/1.1 system-ui,sans-serif;animation:cxin .7s .2s both}
.cx-tc p{margin:0;max-width:560px;font-size:clamp(15px,2.4vw,19px);opacity:.9;animation:cxin .7s .6s both}
.cx-tc span{margin-top:16px;font:700 12px system-ui,sans-serif;letter-spacing:.1em;opacity:.6;animation:cxin .7s 1.2s both}
/* sparkle: paper pop-up book */
.cx-skin-sparkle .cx-scn{background:radial-gradient(circle at 25% 15%,#5b2378,#2a1040 65%,#1c0a2c)}
.cx-skin-sparkle .cx-scn:before{background-image:radial-gradient(rgba(255,214,239,.07) 1px,transparent 1.3px);background-size:9px 9px}
.cx-skin-sparkle .cx-l{filter:drop-shadow(0 1.2px 0 rgba(20,0,30,.55))}
.cx-skin-sparkle .cx-l.now{filter:drop-shadow(0 1.2px 0 rgba(20,0,30,.55)) drop-shadow(0 0 3px rgba(255,143,200,.8))}
.cx-skin-sparkle .cx-l.now>*:not([class*="cxs-"]){animation:cxpopup .75s cubic-bezier(.3,1.6,.5,1) both;transform-box:fill-box;transform-origin:50% 100%}
@keyframes cxpopup{0%{transform:scaleY(.1) translateY(6px);opacity:0}100%{transform:none;opacity:1}}
.cx-skin-sparkle .cx-lt{background:rgba(42,16,64,.85);border-left-color:#ff8fc8}.cx-skin-sparkle .cx-lt small{color:#ff8fc8}
.cx-skin-sparkle .cx-tc{background:radial-gradient(circle at 20% 20%,rgba(255,95,162,.45),transparent 60%),linear-gradient(135deg,#3a1257,#1c0a2c)}.cx-skin-sparkle .cx-tc small{color:#ff8fc8}
.cx-skin-sparkle .cx-vo2 i{background:#ff8fc8}
/* manga: ink panel, screentone, speed lines */
.cx-skin-manga .cx-scn{background:#141414;border:3px solid #f2f2f2;box-shadow:6px 6px 0 #000}
.cx-skin-manga .cx-scn:before{background-image:radial-gradient(rgba(255,255,255,.09) 1px,transparent 1.2px);background-size:6px 6px}
.cx-skin-manga .cx-speed{display:block;stroke:#fff;stroke-width:.35;opacity:0}
.cx-skin-manga .cx-speed.go{animation:cxspd .9s ease-out}
@keyframes cxspd{0%{opacity:0}25%{opacity:.55}100%{opacity:0}}
.cx-skin-manga .cx-l.now{filter:drop-shadow(1px 1px 0 #000) drop-shadow(0 0 2px rgba(255,255,255,.5))}
.cx-skin-manga .cx-lt{background:#fff;color:#111;border:2.5px solid #111;border-radius:18px 18px 18px 4px;box-shadow:3px 3px 0 #000}.cx-skin-manga .cx-lt small{color:#e11d48}.cx-skin-manga .cx-lt span{color:#1d4ed8}
.cx-skin-manga .cx-tc{background:#f7f7f2;color:#111}.cx-skin-manga .cx-tc small{color:#e11d48}.cx-skin-manga .cx-tc h3{font-family:"Bangers","Impact",system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase}
.cx-skin-manga .cx-vo2 i{background:#fff}
@media (prefers-reduced-motion:reduce){.cx-l.now>*:not([class*="cxs-"]),.cx-tc *,.cx-speed.go{animation:none!important}}

.cx-now{filter:drop-shadow(0 0 3px rgba(244,114,182,.75))}
.cx-v2 .cx-strip{position:sticky;top:0;z-index:7;display:flex;gap:6px;overflow-x:auto;padding:8px 0 10px;margin:0 -2px;background:inherit;scrollbar-width:thin}
.cx-v2 .cx-sc{flex:none;display:flex;align-items:center;gap:6px;border:1.5px solid #c4b5fd;background:#fff;color:#4c1d95;border-radius:999px;padding:6px 12px 6px 6px;font:700 13px system-ui,sans-serif;cursor:pointer;min-height:36px;transition:background .25s,color .25s,transform .25s}
.cx-v2 .cx-sc i{font-style:normal;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#ede9fe;font-size:11px}
.cx-v2 .cx-sc.done{border-color:#22c55e}.cx-v2 .cx-sc.done i{background:#22c55e;color:#fff}.cx-v2 .cx-sc.on{background:#7c3aed;color:#fff;border-color:#7c3aed;transform:scale(1.04)}.cx-v2 .cx-sc.on i{background:#fff;color:#7c3aed}
.cx-v2 .cx-wd{border-radius:4px;transition:background .2s,color .2s;padding:0 1px}.cx-v2 .cx-wd.past{color:#64748b}.cx-v2 .cx-wd.on{background:#7c3aed;color:#fff}`;
  function css() { if (document.getElementById('cxcss')) return; const s = document.createElement('style'); s.id = 'cxcss'; s.textContent = CSS + CSS2; document.head.append(s); }
  let idxP = null;
  const index = () => idxP || (idxP = fetch(BASE + 'concepts/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })));
  /* Voice: every lesson line is pre-recorded in a natural voice (audio/cx, made by tools/cx_voice.py: free, no key). A line with no recording
     (a mentor answer, a brand-new lesson) uses the most natural voice this phone or laptop has. */
  const cxKey = t => { let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; } return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0'); };
  const VX = { a: null, set: null, p: null, n: 0, ok: false };
  const vxLoad = () => VX.p || (VX.p = fetch(BASE + 'audio/cx/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { k: [] }).then(d => { VX.set = new Set(d.k || []); }).catch(() => { VX.set = new Set(); VX.p = null; }));
  /* 12/29: a person first. The human recordings of the tutor voice live in mana-illu/gvoice (record.py lists the lines, gvoice_live.py records them). In the girls' apps nothing else speaks: a line without a human recording is read, not spoken. */
  const KID = /^\/(vibha|jeevika)\//.test(location.pathname), HU = { set: null, h: '', p: null }, huLoad = () => HU.p || (HU.p = fetch('/mana-illu/gvoice/voice/index.json').then(r => r.json()).then(j => { HU.set = new Set(j.k); HU.h = '?h=' + (j.human || 0); }).catch(() => { HU.p = null; }));
  const vxEl = () => VX.a || (VX.a = Object.assign(new Audio(), { preload: 'auto' }));
  /* iPhone only lets a page talk after a tap: the first tap plays a tiny silence so later steps can speak by themselves */
  const vxUnlock = () => { if (VX.ok) return; VX.ok = true; try { const a = vxEl(); if (!a.src) { a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; const p = a.play(); p && p.catch(() => {}); } } catch (e) {} };
  addEventListener('click', vxUnlock, { capture: true, once: true });
  const vScore = v => (/natural|neural|premium|enhanced/i.test(v.name) ? 60 : 0) + (/google/i.test(v.name) ? 30 : 0) + (/online/i.test(v.name) ? 25 : 0) + (/ava|allison|samantha|zoe|aria|jenny|emma/i.test(v.name) ? 15 : 0) + (/en-US/i.test(v.lang) ? 5 : 0) - (/espeak|compact|desktop|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 80 : 0);
  const naturalVoice = () => { try { return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => vScore(b) - vScore(a))[0] || null; } catch (e) { return null; } };
  const quietly = (t, n, onEnd, onB) => { const ms = 900 + t.length * 55, t0 = performance.now(); const tick = () => { if (n !== VX.n) return; const f = Math.min(1, (performance.now() - t0) / ms); if (onB) onB(Math.floor(f * (t.length - 1))); if (f < 1) setTimeout(tick, 120); else onEnd && onEnd(); }; setTimeout(tick, 60); };
  const device = (t, n, onEnd, onB) => { if (KID) return quietly(t, n, onEnd, onB); try { const S = window.speechSynthesis; if (!S) return onEnd && onEnd(); const u = new SpeechSynthesisUtterance(t), v = naturalVoice(); if (!v || !/natural|neural|premium|enhanced/i.test(v.name)) { setTimeout(() => { if (n === VX.n) onEnd && onEnd(); }, 700 + t.length * 50); return; } u.voice = v; u.lang = v.lang; u.rate = 0.95; u.onboundary = e => { if (n === VX.n && onB && e.name !== 'sentence') onB(e.charIndex); }; u.onend = u.onerror = () => { if (n === VX.n) onEnd && onEnd(); }; VX.u = u; S.speak(u); } catch (e) { onEnd && onEnd(); } };
  const speak = async (t, onEnd, onB) => { t = String(t || '').trim(); hush(); const n = VX.n; if (!t) return onEnd && onEnd(); if (!HU.set || (!KID && !VX.set)) await Promise.race([Promise.all([huLoad(), KID ? 0 : vxLoad()]), new Promise(z => setTimeout(z, 2500))]); if (n !== VX.n) return; const hk = cxKey('N:' + t), hu = HU.set && HU.set.has(hk);
    if (!hu && (KID || !VX.set || !VX.set.has(cxKey(t)))) return device(t, n, onEnd, onB);
    const a = vxEl(); let gone = false, raf = 0; const back = () => { if (gone || n !== VX.n) return; gone = true; cancelAnimationFrame(raf); a.onended = a.onerror = null; try { a.pause(); } catch (e) {} device(t, n, onEnd, onB); };
    a.onended = () => { if (gone || n !== VX.n) return; gone = true; cancelAnimationFrame(raf); onEnd && onEnd(); }; a.onerror = back; a.src = hu ? '/mana-illu/gvoice/voice/' + hk + '.mp3' + HU.h : BASE + 'audio/cx/' + cxKey(t) + '.mp3';
    const tick = () => { if (gone || n !== VX.n) return; if (onB && a.duration) onB(Math.floor(Math.min(1, a.currentTime / Math.max(.1, a.duration - .3)) * (t.length - 1))); raf = requestAnimationFrame(tick); };
    setTimeout(() => { if (!gone && n === VX.n && !a.currentTime) back(); }, 6000);
    try { await a.play(); tick(); } catch (e) { back(); } };
  const hush = () => { VX.n++; try { if (VX.a) { VX.a.onended = VX.a.onerror = null; VX.a.pause(); } } catch (e) {} try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} };
  huLoad(); if (!KID) vxLoad(); try { speechSynthesis.getVoices(); } catch (e) {}


  /* Stage: a clean study card. Left: the step is written out. Right: a precise subject diagram that draws itself (graph, triangle, force vectors, molecule, cell, code).
     A small sound-wave chip shows when the voice is speaking. Drawn here: no image service, no limits. */
  const wrap = (t, n, max) => { const w = String(t || '').split(/\s+/), L = []; let c = ''; w.forEach(x => { if ((c + ' ' + x).trim().length > n && c) { L.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) L.push(c); return L.slice(0, max); };
  const FT = 'font-family="system-ui,sans-serif"', MO = 'font-family="ui-monospace,Consolas,monospace"';
  const vec = (x1, y1, x2, y2, c, l, d) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6, f = v => v.toFixed(1), p1 = [x2 - h * Math.cos(a - .45), y2 - h * Math.sin(a - .45)], p2 = [x2 - h * Math.cos(a + .45), y2 - h * Math.sin(a + .45)];
    return `<g class="cxs-fd" style="animation-delay:${d}s"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.2"/><path d="M${x2} ${y2} L${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])}Z" fill="${c}"/><text x="${f(x2 + 9 * Math.cos(a))}" y="${f(y2 + 9 * Math.sin(a) + 3)}" font-size="9" font-weight="700" fill="${c}" text-anchor="middle" ${FT}>${l}</text></g>`; };
  const lab = (x, y, t, lx, ly, px, py, d, anc) => `<g class="cxs-fd" style="animation-delay:${d}s"><line x1="${lx}" y1="${ly}" x2="${px}" y2="${py}" stroke="#64748b" stroke-width="1"/><circle cx="${px}" cy="${py}" r="1.8" fill="#e2e8f0"/><text x="${x}" y="${y}" font-size="8.5" fill="#cbd5e1" text-anchor="${anc || 'start'}" ${FT}>${t}</text></g>`;
  function prop(subj, ttl) { const s = (String(subj || '') + ' ' + String(ttl || '')).toLowerCase();
    if (/pythag|right triangle|hypotenuse/.test(s)) return '<path class="cxs-dr" d="M14 92 L86 92 L14 26 Z" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/><path class="cxs-fd" style="animation-delay:1.4s" d="M14 84 L22 84 L22 92" fill="none" stroke="#fbbf24" stroke-width="1.4"/>' +
      `<g class="cxs-fd" style="animation-delay:1.9s" font-size="10" font-weight="700" ${FT}><text x="4" y="62" fill="#f472b6">a</text><text x="48" y="104" fill="#4ade80">b</text><text x="54" y="54" fill="#fbbf24">c</text></g><text class="cxs-w" style="animation-delay:2.4s" x="48" y="14" font-size="9.5" font-weight="700" fill="#e2e8f0" text-anchor="middle" ${MO}>a² + b² = c²</text>`;
    if (/calculus|derivative|integral|chain rule|limit/.test(s)) { const P = 'M12 84 Q60 84 90 14', yAt = x => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2, xx = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 60 + t * t * 90; if (xx < x) lo = t; else hi = t; } return 84 - 70 * lo * lo; };
      return '<g stroke="#94a3b8" stroke-width="1.5"><line x1="12" y1="90" x2="94" y2="90"/><line x1="12" y1="90" x2="12" y2="4"/></g>' +
        (/integral|area/.test(s) ? [20, 34, 48, 62, 76].map((x, i) => { const y = yAt(x + 12); return `<rect class="cxs-gy" style="animation-delay:${1.6 + i * .25}s" x="${x}" y="${y.toFixed(1)}" width="12" height="${(90 - y).toFixed(1)}" fill="rgba(56,189,248,.22)" stroke="#38bdf8" stroke-width=".8"/>`; }).join('') : '') +
        `<path class="cxs-dr" d="${P}" fill="none" stroke="#fbbf24" stroke-width="2.2"/><g class="cxs-fd" style="animation-delay:2s"><circle r="4" fill="#f472b6"><animateMotion dur="3.2s" repeatCount="indefinite" path="${P}"/></circle></g>` +
        `<text class="cxs-fd" style="animation-delay:2.3s" x="30" y="30" font-size="9" font-weight="700" fill="#fbbf24" ${MO}>${/integral|area/.test(s) ? '∫ f(x) dx' : /chain/.test(s) ? 'f(g(x))′' : "f′(x)"}</text>`; }
    if (/geometr|triangle|angle/.test(s)) return '<path class="cxs-dr" d="M10 92 L88 92 L32 22 Z" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>' +
      '<g class="cxs-fd" style="animation-delay:1.6s" fill="none" stroke="#fbbf24" stroke-width="1.5"><path d="M22 92 A12 12 0 0 0 17.5 82.6"/><path d="M76 92 A12 12 0 0 1 80.5 82.6"/><path d="M27 28.3 A8 8 0 0 0 39.2 27.6"/></g>' +
      `<g class="cxs-fd" style="animation-delay:2.2s" font-size="9" font-weight="700" fill="#e2e8f0" ${FT}><text x="2" y="102">A</text><text x="88" y="102">B</text><text x="28" y="16">C</text><text x="38" y="104" fill="#fbbf24">A+B+C = 180°</text></g>`;
    if (/math|algebra|calculus|number|function|equation/.test(s)) return '<g stroke="#1e3a5f" stroke-width="1">' + [24, 36, 48, 60, 72, 84].map(x => `<line x1="${x}" y1="6" x2="${x}" y2="90"/>`).join('') + [18, 30, 42, 54, 66, 78].map(y => `<line x1="12" y1="${y}" x2="94" y2="${y}"/>`).join('') + '</g>' +
      '<g stroke="#94a3b8" stroke-width="1.5"><line x1="12" y1="90" x2="94" y2="90"/><line x1="12" y1="90" x2="12" y2="4"/></g>' + `<g font-size="8.5" fill="#94a3b8" ${FT}><text x="90" y="101">x</text><text x="2" y="10">y</text><text x="6" y="100">0</text></g>` +
      '<path class="cxs-dr" d="M12 84 L90 14" fill="none" stroke="#38bdf8" stroke-width="2.2"/><g class="cxs-fd" style="animation-delay:2s"><circle r="4" fill="#fbbf24"><animateMotion dur="3.2s" repeatCount="indefinite" path="M12 84 L90 14"/></circle></g>' +
      `<text class="cxs-fd" style="animation-delay:2.4s" x="50" y="38" font-size="9" font-weight="700" fill="#38bdf8" ${MO}>y = mx + b</text>`;
    if (/phys|force|motion|engineer/.test(s)) return '<line x1="2" y1="78" x2="94" y2="78" stroke="#64748b" stroke-width="2"/>' + [8, 20, 32, 44, 56, 68, 80].map(x => `<line x1="${x}" y1="79" x2="${x - 6}" y2="86" stroke="#475569"/>`).join('') +
      '<rect class="cxs-fd" x="34" y="52" width="28" height="26" rx="2" fill="#1e293b" stroke="#e2e8f0" stroke-width="1.5"/>' +
      vec(62, 65, 90, 65, '#f472b6', 'F', .7) + vec(34, 72, 12, 72, '#fbbf24', 'f', 1.2) + vec(48, 65, 48, 100, '#38bdf8', 'mg', 1.7) + vec(48, 52, 48, 22, '#4ade80', 'N', 2.2);
    if (/chem/.test(s)) return '<g stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round"><line class="cxs-dr" x1="48" y1="46" x2="22" y2="72"/><line class="cxs-dr" x1="48" y1="46" x2="74" y2="72"/></g>' +
      `<g class="cxs-fd"><circle cx="48" cy="46" r="12" fill="#ef4444"/><text x="48" y="50" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" ${FT}>O</text></g>` +
      [[22, 72], [74, 72]].map(p => `<g class="cxs-fd" style="animation-delay:1.4s"><circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#e2e8f0"/><text x="${p[0]}" y="${p[1] + 3.5}" font-size="9" font-weight="800" fill="#0f172a" text-anchor="middle" ${FT}>H</text></g>`).join('') +
      `<g class="cxs-fd" style="animation-delay:2.1s"><path d="M37.4 56.6 A15 15 0 0 0 58.6 56.6" fill="none" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="3 2"/><text x="48" y="96" font-size="9" font-weight="700" fill="#fbbf24" text-anchor="middle" ${FT}>104.5°</text><text x="48" y="18" font-size="9" fill="#cbd5e1" text-anchor="middle" ${MO}>H₂O</text></g>`;
    if (/bio|life|cell|plant|body/.test(s)) return '<ellipse class="cxs-dr" cx="48" cy="54" rx="42" ry="34" fill="none" stroke="#4ade80" stroke-width="2"/>' +
      '<g class="cxs-fd" style="animation-delay:.9s"><circle cx="40" cy="50" r="13" fill="rgba(167,139,250,.15)" stroke="#a78bfa" stroke-width="1.6"/><circle cx="43" cy="47" r="4" fill="#a78bfa"/></g>' +
      '<g class="cxs-fd" style="animation-delay:1.3s"><ellipse cx="68" cy="68" rx="10" ry="5.5" fill="none" stroke="#fb923c" stroke-width="1.5"/><path d="M60 68 L63 65 L66 71 L69 65 L72 71 L75 68" fill="none" stroke="#fb923c" stroke-width="1"/></g>' +
      '<path class="cxs-fd" style="animation-delay:1.6s" d="M22 34 q6 -4 12 0 t12 0 M20 70 q6 4 12 0 t12 0" fill="none" stroke="#38bdf8" stroke-width="1.2"/>' +
      lab(0, 8, 'Nucleus', 22, 10, 36, 40, 2, 'start') + lab(96, 106, 'Mitochondrion', 84, 98, 72, 72, 2.5, 'end') + lab(0, 106, 'Membrane', 10, 98, 12, 72, 3, 'start');
    if (/comput|code|coding|tech|program/.test(s)) { const C = [['def area(w, h):', '#c084fc'], ['  return w * h', '#e2e8f0'], ['', ''], ['print(area(3, 4))', '#e2e8f0'], ['> 12', '#4ade80']];
      return '<rect x="0" y="6" width="96" height="92" rx="5" fill="#0b1020" stroke="#334155"/><circle cx="8" cy="13" r="2" fill="#f87171"/><circle cx="15" cy="13" r="2" fill="#fbbf24"/><circle cx="22" cy="13" r="2" fill="#4ade80"/>' +
        C.map((l, i) => l[0] ? `<text class="cxs-w" style="animation-delay:${.4 + i * .55}s" x="6" y="${32 + i * 14}" font-size="8.5" fill="${l[1]}" ${MO}>${l[0]}</text>` : '').join(''); }
    return '<g stroke="#94a3b8" stroke-width="1.5"><line x1="8" y1="90" x2="94" y2="90"/><line x1="8" y1="90" x2="8" y2="6"/></g>' + [20, 36, 54, 72].map((h, i) => `<rect class="cxs-gy" style="animation-delay:${.4 + i * .35}s" x="${16 + i * 19}" y="${90 - h}" width="12" height="${h}" rx="2" fill="${i === 3 ? '#fbbf24' : '#38bdf8'}"/>`).join(''); }

  /* Step-aware diagrams for topics with a "fig": layer s shows from step s on; the current layer animates and glows. 96 x 100 box. */
  const tx = (x, y, t, z, c, a, m) => `<text x="${x}" y="${y}" font-size="${z || 9}" font-weight="700" fill="${c || '#e2e8f0'}" text-anchor="${a || 'start'}" ${m ? MO : FT}>${esc(t)}</text>`;
  const AX = (x0, y0, x1, y1) => `<g stroke="#334155" stroke-width=".6">${[...Array(9)].map((_, i) => `<line x1="${x0 + i * (x1 - x0) / 8}" y1="${y1}" x2="${x0 + i * (x1 - x0) / 8}" y2="${y0}"/>`).join('')}${[...Array(9)].map((_, i) => `<line x1="${x0}" y1="${y1 + i * (y0 - y1) / 8}" x2="${x1}" y2="${y1 + i * (y0 - y1) / 8}"/>`).join('')}</g>`;
  const FIGS = {
    numberline: [() => `<line x1="4" y1="70" x2="92" y2="70" stroke="#94a3b8" stroke-width="1.6"/>` + [...Array(9)].map((_, i) => `<line x1="${8 + i * 10}" y1="66" x2="${8 + i * 10}" y2="74" stroke="#94a3b8"/>${tx(8 + i * 10, 84, i, 7.5, '#94a3b8', 'middle')}`).join(''),
      () => tx(48, 22, 'x + 3 < 7', 11, '#f472b6', 'middle', 1), () => tx(48, 40, 'x < 4', 12, '#fbbf24', 'middle', 1),
      () => `<circle cx="48" cy="70" r="4" fill="#0b1220" stroke="#fbbf24" stroke-width="2"/>`,
      () => `<path class="cxs-dr" d="M44 70 L6 70" stroke="#f472b6" stroke-width="4" stroke-linecap="round"/><path d="M4 70 L10 66 L10 74Z" fill="#f472b6"/>`,
      () => `<circle cx="28" cy="70" r="3" fill="#4ade80"/>` + tx(28, 58, '2 ✓', 9, '#4ade80', 'middle') + tx(48, 98, '2 + 3 = 5 < 7', 8.5, '#4ade80', 'middle', 1)],
    balance: [k => `<path d="M48 92 L40 100 L56 100Z" fill="#94a3b8"/><line x1="48" y1="92" x2="48" y2="40" stroke="#94a3b8" stroke-width="2"/><g transform="rotate(${k >= 5 ? 0 : -6} 48 40)"><line x1="10" y1="40" x2="86" y2="40" stroke="#e2e8f0" stroke-width="2.5"/><path d="M8 40 L4 52 L32 52 L28 40" fill="none" stroke="#94a3b8"/><path d="M68 40 L64 52 L92 52 L88 40" fill="none" stroke="#94a3b8"/>${tx(18, 49, ["3x + 2", "2x + 2", "2x", "x", "x", "x"][Math.min(k, 5)], 7.5, "#f472b6", "middle", 1)}${tx(78, 49, ["x + 10", "10", "8", "4", "4", "4"][Math.min(k, 5)], 7.5, "#38bdf8", "middle", 1)}</g>`,
      () => tx(48, 70, '2x + 2 = 10', 10, '#f472b6', 'middle', 1), () => tx(48, 80, '2x = 8', 10, '#38bdf8', 'middle', 1), () => tx(48, 90, 'x = 4', 11, '#fbbf24', 'middle', 1),
      () => tx(48, 16, '3(4)+2 = 14 = 4+10', 7.5, '#4ade80', 'middle', 1), () => tx(48, 28, 'balanced ✓', 9, '#4ade80', 'middle')],
    slopeint: [() => AX(6, 6, 90, 90) + `<g stroke="#94a3b8" stroke-width="1.4"><line x1="6" y1="90" x2="90" y2="90"/><line x1="6" y1="90" x2="6" y2="6"/></g>`,
      () => `<circle cx="6" cy="79.5" r="3.5" fill="#f472b6"/>` + tx(10, 76, 'b = 1', 8, '#f472b6'),
      () => `<path d="M6 79.5 L6 58.5 L16.5 58.5" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-dasharray="3 2"/>` + tx(0, 70, '2', 8, '#fbbf24') + tx(11, 55, '1', 8, '#fbbf24'),
      () => `<circle cx="16.5" cy="58.5" r="3.5" fill="#38bdf8"/>` + tx(20, 56, '(1, 3)', 8, '#38bdf8'),
      () => `<path class="cxs-dr" d="M6 79.5 L44.5 2.5" stroke="#38bdf8" stroke-width="2.2"/>`, () => tx(52, 40, 'y = 2x + 1', 9, '#fbbf24', 'start', 1)],
    punnett: [() => `<g stroke="#94a3b8" stroke-width="1.4" fill="none"><rect x="26" y="26" width="64" height="64" rx="4"/><line x1="58" y1="26" x2="58" y2="90"/><line x1="26" y1="58" x2="90" y2="58"/></g>`,
      () => tx(42, 20, 'B', 12, '#f472b6', 'middle') + tx(74, 20, 'b', 12, '#38bdf8', 'middle'), () => tx(14, 47, 'B', 12, '#f472b6', 'middle') + tx(14, 79, 'b', 12, '#38bdf8', 'middle'),
      () => [['BB', 42, 47], ['Bb', 74, 47], ['Bb', 42, 79], ['bb', 74, 79]].map(c => tx(c[1], c[2], c[0], 11, '#e2e8f0', 'middle', 1)).join(''),
      () => [[27, 27], [59, 27], [27, 59]].map(p => `<rect x="${p[0]}" y="${p[1]}" width="30" height="30" rx="3" fill="rgba(244,114,182,.22)"/>`).join(''),
      () => `<rect x="59" y="59" width="30" height="30" rx="3" fill="rgba(56,189,248,.3)"/>` + tx(48, 100, '3 : 1 · 25% bb', 8.5, '#fbbf24', 'middle')],
    exponents: [() => tx(48, 16, 'x² · x³', 12, '#f472b6', 'middle', 1),
      () => [0, 1].map(i => `<rect x="${8 + i * 12}" y="26" width="10" height="10" rx="2" fill="#f472b6"/>`).join('') + [0, 1, 2].map(i => `<rect x="${36 + i * 12}" y="26" width="10" height="10" rx="2" fill="#38bdf8"/>`).join(''),
      () => tx(80, 35, '= x⁵', 10, '#fbbf24', 'start', 1).replace('x="80"', 'x="74"'), () => tx(48, 56, '(x²)³ = x⁶', 10.5, '#4ade80', 'middle', 1),
      () => tx(48, 74, 'x⁵ ÷ x² = x³', 10.5, '#38bdf8', 'middle', 1), () => tx(48, 92, 'x⁰ = 1', 11, '#fbbf24', 'middle', 1)],
    twolines: [() => AX(6, 6, 90, 90) + `<g stroke="#94a3b8" stroke-width="1.4"><line x1="6" y1="90" x2="90" y2="90"/><line x1="6" y1="90" x2="6" y2="6"/></g>`,
      () => `<path class="cxs-dr" d="M6 79.5 L79.5 6" stroke="#f472b6" stroke-width="2"/>` + tx(56, 12, 'y = x + 1', 7.5, '#f472b6', 'start', 1),
      () => `<path class="cxs-dr" d="M6 37.5 L58.5 90" stroke="#38bdf8" stroke-width="2"/>` + tx(50, 80, 'y = -x + 5', 7.5, '#38bdf8', 'start', 1),
      () => `<circle cx="27" cy="58.5" r="4.5" fill="#fbbf24"/>`, () => `<path d="M27 58.5 L27 90 M27 58.5 L6 58.5" stroke="#fbbf24" stroke-dasharray="3 2"/>` + tx(31, 55, '(2, 3)', 9, '#fbbf24'),
      () => tx(48, 100, '2+1 = 3 = -2+5 ✓', 8, '#4ade80', 'middle', 1)],
    areamodel: [() => `<rect x="18" y="16" width="74" height="66" fill="none" stroke="#94a3b8" stroke-width="1.5"/>`,
      () => `<line x1="62" y1="16" x2="62" y2="82" stroke="#94a3b8"/><line x1="18" y1="56" x2="92" y2="56" stroke="#94a3b8"/>` + tx(40, 11, 'x', 10, '#f472b6', 'middle') + tx(77, 11, '2', 10, '#f472b6', 'middle') + tx(10, 39, 'x', 10, '#38bdf8', 'middle') + tx(10, 72, '3', 10, '#38bdf8', 'middle'),
      () => `<rect x="19" y="17" width="42" height="38" fill="rgba(244,114,182,.25)"/>` + tx(40, 40, 'x²', 11, '#fff', 'middle', 1),
      () => `<rect x="63" y="17" width="28" height="38" fill="rgba(56,189,248,.22)"/><rect x="19" y="57" width="42" height="24" fill="rgba(56,189,248,.22)"/>` + tx(77, 40, '2x', 10, '#fff', 'middle', 1) + tx(40, 73, '3x', 10, '#fff', 'middle', 1),
      () => `<rect x="63" y="57" width="28" height="24" fill="rgba(251,191,36,.25)"/>` + tx(77, 73, '6', 10, '#fff', 'middle', 1), () => tx(50, 97, 'x² + 5x + 6', 10, '#fbbf24', 'middle', 1)],
    similar: [() => `<path d="M6 92 L30 92 L6 74 Z" fill="none" stroke="#38bdf8" stroke-width="1.8"/>` + tx(18, 100, '4', 7.5, '#38bdf8', 'middle') + tx(2, 86, '3', 7.5, '#38bdf8'),
      () => `<path d="M40 92 L88 92 L40 56 Z" fill="none" stroke="#f472b6" stroke-width="1.8"/>` + tx(64, 100, '8', 7.5, '#f472b6', 'middle') + tx(34, 76, '6', 7.5, '#f472b6') + tx(68, 70, '10', 7.5, '#f472b6'),
      () => `<path d="M24 92 A6 6 0 0 0 25.2 88.4 M80 92 A8 8 0 0 0 81.6 87.2" fill="none" stroke="#fbbf24" stroke-width="1.4"/>`,
      () => tx(48, 20, '6 ÷ 3 = 2', 9.5, '#fbbf24', 'middle', 1), () => tx(48, 34, '8÷4 = 10÷5 = 2', 8.5, '#4ade80', 'middle', 1), () => tx(48, 50, 'k = 2', 12, '#fbbf24', 'middle', 1)],
    factor: [() => tx(48, 14, 'x² + 5x + 6', 11, '#f472b6', 'middle', 1),
      () => `<path d="M48 22 L66 40 L48 58 L30 40Z" fill="none" stroke="#94a3b8"/><line x1="30" y1="40" x2="66" y2="40" stroke="#94a3b8"/>` + tx(48, 34, '6', 9, '#fbbf24', 'middle') + tx(48, 52, '5', 9, '#38bdf8', 'middle'),
      () => tx(80, 32, '1·6', 8.5, '#94a3b8', 'middle', 1) + tx(80, 44, '2·3', 8.5, '#94a3b8', 'middle', 1),
      () => `<rect x="69" y="35.5" width="22" height="12" rx="3" fill="none" stroke="#4ade80" stroke-width="1.4"/>` + tx(16, 44, '2+3=5', 8, '#4ade80', 'middle', 1),
      () => tx(48, 76, '(x + 2)(x + 3)', 11, '#fbbf24', 'middle', 1), () => tx(48, 94, 'check: x²+5x+6 ✓', 8, '#4ade80', 'middle', 1)],
    parabola: [() => AX(6, 6, 90, 90) + `<g stroke="#94a3b8" stroke-width="1.4"><line x1="6" y1="76" x2="90" y2="76"/><line x1="16.5" y1="90" x2="16.5" y2="6"/></g>`,
      () => tx(60, 16, 'a > 0 ⌣', 9, '#f472b6', 'start'), () => `<circle cx="37.5" cy="86.5" r="3.5" fill="#fbbf24"/>` + tx(42, 96, '(2, -1)', 7.5, '#fbbf24'),
      () => `<line x1="37.5" y1="6" x2="37.5" y2="90" stroke="#a78bfa" stroke-dasharray="3 2"/>` + tx(40, 12, 'x = 2', 7.5, '#a78bfa', 'start', 1),
      () => `<circle cx="27" cy="76" r="3.2" fill="#4ade80"/><circle cx="48" cy="76" r="3.2" fill="#4ade80"/>` + tx(27, 70, '1', 8, '#4ade80', 'middle') + tx(48, 70, '3', 8, '#4ade80', 'middle'),
      () => `<path class="cxs-dr" d="M12 13 Q37.5 160 63 13" fill="none" stroke="#f472b6" stroke-width="2.2"/>`],
    qformula: [() => tx(48, 14, 'x = (-b ± √(b²-4ac)) / 2a', 7.2, '#f472b6', 'middle', 1),
      () => tx(48, 28, 'a=1  b=2  c=-3', 9, '#38bdf8', 'middle', 1), () => tx(48, 42, 'b²-4ac = 4+12 = 16', 8.5, '#fbbf24', 'middle', 1),
      () => tx(48, 56, '√16 = 4', 10, '#fbbf24', 'middle', 1), () => tx(48, 70, 'x = 1  or  x = -3', 9.5, '#4ade80', 'middle', 1),
      () => `<line x1="6" y1="92" x2="90" y2="92" stroke="#94a3b8"/><path class="cxs-dr" d="M14 78 Q38 112 66 78" fill="none" stroke="#f472b6" stroke-width="2"/><circle cx="22.8" cy="92" r="2.6" fill="#4ade80"/><circle cx="57.2" cy="92" r="2.6" fill="#4ade80"/>`]
  };
  function figSvg(name, k) { const L = FIGS[name]; if (!L) return ''; return L.map((f, s) => s > k ? '' : `<g class="${s === k ? 'cxs-fd cx-now' : ''}">${f(k)}</g>`).join(''); }
  const VO = '<g class="cxs-vo" transform="translate(242,129)"><rect width="68" height="16" rx="8" fill="#111a2e" stroke="#1f2d4a"/>' + [0, 1, 2, 3].map(i => `<rect class="b" style="animation-delay:${i * .15}s" x="${9 + i * 4}" y="4" width="2" height="8" rx="1" fill="#38bdf8"/>`).join('') + `<text x="29" y="11.5" font-size="8.5" font-weight="600" fill="#cbd5e1" ${FT}>Voice</text></g>`;
  function stage(box, list, c, onPick) { if (window.CX_V2) return stage2(box, list, c, onPick); const N = {}; (c.nodes || []).forEach(n => { N[n.id] = n; }); let cur = -1, talking = false;
    list.innerHTML = c.steps.map((s, k) => { const n = N[s.n] || {}; return `<li data-k="${k}" class="next"><span class="d">${k + 1}</span><div class="c"><b>${esc(n.label || ('Step ' + (k + 1)))}</b>${n.sub ? `<div class="s">${esc(n.sub)}</div>` : ''}<div class="x" hidden>${esc(n.detail || '')}</div></div></li>`; }).join('');
    list.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) onPick(+li.dataset.k); });
    function draw(k) { const s = c.steps[k], n = N[s.n] || {}, L = wrap(n.label || c.title, 22, 2), F = wrap(n.sub || '', 25, 2), m = c.steps.length, sw = 226 / m;
      box.innerHTML = `<svg viewBox="0 0 320 150" role="img" aria-label="${esc(n.label || c.title)}"><defs><linearGradient id="cxbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#101b33"/></linearGradient></defs><rect width="320" height="150" fill="url(#cxbg)"/>` +
        `<rect x="10" y="10" width="196" height="112" rx="10" fill="#111a2e" stroke="#1f2d4a"/><rect x="212" y="10" width="98" height="112" rx="10" fill="#0d1526" stroke="#1f2d4a"/>` +
        `<text x="22" y="30" font-size="8.5" font-weight="700" letter-spacing="1.4" fill="#38bdf8" ${FT}>STEP ${k + 1} OF ${m}${c.subj ? ' · ' + esc(String(c.subj).toUpperCase()) : ''}</text><rect x="22" y="36" width="3" height="${L.length * 17 + 2}" rx="1.5" fill="#38bdf8"/>` +
        L.map((l, i) => `<text class="cxs-w" style="animation-delay:${.2 + i * .5}s" x="31" y="${50 + i * 17}" font-size="14.5" font-weight="800" fill="#f8fafc" ${FT}>${esc(l)}</text>`).join('') +
        F.map((l, i) => `<text class="cxs-w" style="animation-delay:${1.3 + i * .7}s" x="22" y="${56 + L.length * 17 + 8 + i * 15}" font-size="12" font-weight="600" fill="#fbbf24" ${MO}>${esc(l)}</text>`).join('') +
        `<g transform="translate(213,15)">${c.fig && FIGS[c.fig] ? figSvg(c.fig, k) : prop(c.subj, c.title)}</g>` +
        c.steps.map((_, i) => `<rect x="${(10 + i * sw).toFixed(1)}" y="134" width="${Math.max(4, sw - 3).toFixed(1)}" height="5" rx="2.5" fill="${i < k ? '#38bdf8' : i === k ? '#fbbf24' : '#1e293b'}"/>`).join('') + VO + `</svg>`;
      talk(talking); }
    function talk(on) { talking = on; const b = box.querySelector('.cxs-vo'); if (b) b.classList.toggle('spk', !!on); }
    function focus(id) { const k = c.steps.findIndex(s => s.n === id); if (k < 0) return; cur = k; draw(k);
      list.querySelectorAll('li').forEach((li, j) => { li.className = j === k ? 'on' : j < k ? 'done' : 'next'; li.querySelector('.d').textContent = j < k ? '✓' : String(j + 1); const x = li.querySelector('.x'); x.hidden = !(j === k && x.textContent); });
      const li = list.querySelector('li.on'); if (li) li.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    return { focus, talk, destroy() { box.innerHTML = ''; list.innerHTML = ''; } }; }


  /* v2 stage: ONE continuous shot. The whole diagram is one scene; objects stay and transform; the camera glides and zooms
     to what is being explained, drifts gently while the voice speaks, and pulls back for the big picture at the end.
     Opens on a cinematic title card. Looks: studio (Study Notes), sparkle (paper pop-up), manga (ink panel). */
  function stage2(box, list, c, onPick) { const N = {}; (c.nodes || []).forEach(n => { N[n.id] = n; }); let talking = false, cur = -1, raf = 0, tw = null, introDone = null;
    list.innerHTML = c.steps.map((s, k) => { const n = N[s.n] || {}; return `<li data-k="${k}" class="next"><span class="d">${k + 1}</span><div class="c"><b>${esc(n.label || ('Step ' + (k + 1)))}</b>${n.sub ? `<div class="s">${esc(n.sub)}</div>` : ''}<div class="x" hidden>${esc(n.detail || '')}</div></div></li>`; }).join('');
    list.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) onPick(+li.dataset.k); });
    const L = c.fig && FIGS[c.fig], FULL = [-6, -6, 108, 114];
    box.innerHTML = `<div class="cx-scn"><svg viewBox="${FULL.join(' ')}" preserveAspectRatio="xMidYMid meet"><g class="cx-speed"></g>${L ? L.map((f, s) => `<g class="cx-l fut" data-s="${s}">${f(0)}</g>`).join('') : `<g class="cx-l now" data-s="0">${prop(c.subj, c.title)}</g>`}</svg><div class="cx-lt"></div><div class="cx-vo2"><i></i><i></i><i></i><i></i></div></div>`;
    const scn = box.querySelector('.cx-scn'), svg = scn.querySelector('svg'), lt = scn.querySelector('.cx-lt');
    let vb = FULL.slice();
    const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const fit = (x, y, w, h) => { const r = svg.getBoundingClientRect(), a = r.width && r.height ? r.width / r.height : 1.6; if (w / h < a) { const nw = h * a; x -= (nw - w) / 2; w = nw; } else { const nh = w / a; y -= (nh - h) / 2; h = nh; } return [x, y, w, h]; };
    const cam = (t, ms) => { tw = { f: vb.slice(), t, t0: performance.now(), ms: ms || 1200 }; };
    const loop = n => { if (tw) { const p = Math.min(1, (n - tw.t0) / tw.ms), e = ease(p); vb = tw.f.map((v, i) => v + (tw.t[i] - v) * e); if (p >= 1) tw = null; }
      const d = talking ? Math.sin(n / 1600) * vb[2] * .015 : 0; svg.setAttribute('viewBox', [vb[0] + d, vb[1] - d * .6, vb[2] - 2 * d, vb[3] - 2 * d].map(v => v.toFixed(2)).join(' ')); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    function speed(b) { const g = svg.querySelector('.cx-speed'), cx = b.x + b.width / 2, cy = b.y + b.height / 2; let h = ''; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r1 = 30 + (i % 3) * 6, r2 = 95; h += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}"/>`; } g.innerHTML = h; g.classList.remove('go'); void g.getBBox(); g.classList.add('go'); }
    function aim(k) { const m = c.steps.length; if (!L) { cam(k % 2 ? fit(8, 8, 84, 88) : fit(...FULL), 2400); return; }
      if (k >= m - 1) { cam(fit(...FULL), 1500); return; }
      const g = svg.querySelector(`[data-s="${Math.min(k, L.length - 1)}"]`), p = k > 0 ? svg.querySelector(`[data-s="${Math.min(k - 1, L.length - 1)}"]`) : null; if (!g) return;
      let b; try { b = g.getBBox(); if (p) { const q = p.getBBox(); if (q.width) { const x = Math.min(b.x, q.x), y = Math.min(b.y, q.y); b = { x, y, width: Math.max(b.x + b.width, q.x + q.width) - x, height: Math.max(b.y + b.height, q.y + q.height) - y }; } } } catch (e) { return; }
      if (!b.width) return; const pad = 12, w = Math.max(58, b.width + pad * 2), h = Math.max(50, b.height + pad * 2); speed(b); cam(fit(b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h), 1300); }
    function draw(k) { const s = c.steps[k], n = N[s.n] || {};
      if (L) svg.querySelectorAll('.cx-l').forEach(g => { const j = +g.dataset.s, was = g.classList.contains('now');
        if (L[j].length) g.innerHTML = L[j](k);
        g.classList.toggle('fut', j > k); g.classList.toggle('past', j < k); g.classList.toggle('now', j === k);
        if (j === k && !was) { const cl = g.cloneNode(true); g.replaceWith(cl); } });
      lt.innerHTML = `<small>STEP ${k + 1} OF ${c.steps.length}${c.subj ? ' · ' + esc(String(c.subj).toUpperCase()) : ''}</small><b>${esc(n.label || c.title)}</b>${n.sub ? `<span>${esc(n.sub)}</span>` : ''}`;
      lt.classList.remove('in'); void lt.offsetWidth; lt.classList.add('in'); requestAnimationFrame(() => aim(k)); }
    function talk(on) { talking = on; scn.classList.toggle('spk', !!on); }
    function intro(voice, done) { const tc = document.createElement('div'); tc.className = 'cx-tc'; tc.innerHTML = `<small>${esc(c.subj || 'Lesson')}</small><h3>${esc(c.title)}</h3><p>${esc(c.hook || '')}</p><span>▶ starting…</span>`; scn.append(tc);
      introDone = () => { if (!tc.isConnected) return; tc.classList.add('out'); setTimeout(() => tc.remove(), 600); const d = introDone; introDone = null; d && done(); };
      const fin = () => introDone && introDone(); if (voice) { talk(true); speak(c.title + '. ' + (c.hook || ''), () => { talk(false); setTimeout(fin, 300); }); setTimeout(fin, 14000); } else setTimeout(fin, 3400); }
    function focus(id) { const k = c.steps.findIndex(s => s.n === id); if (k < 0) return; if (introDone) { const tc = scn.querySelector('.cx-tc'); introDone = null; if (tc) { tc.classList.add('out'); setTimeout(() => tc.remove(), 600); } } cur = k; draw(k);
      list.querySelectorAll('li').forEach((li, j) => { li.className = j === k ? 'on' : j < k ? 'done' : 'next'; li.querySelector('.d').textContent = j < k ? '✓' : String(j + 1); const x = li.querySelector('.x'); x.hidden = !(j === k && x.textContent); }); }
    function wide() { cam(fit(...FULL), 1200); }
    return { focus, talk, intro, wide, destroy() { cancelAnimationFrame(raf); box.innerHTML = ''; list.innerHTML = ''; } }; }
  async function card(el, track) {
    if (!el) return; css();
    const d = await index(), items = (d.items || []).filter(x => x.track === track && !BAD.test(x.title));
    if (!items.length) { el.innerHTML = ''; return; }
    const p = LS.get(), n = items.filter(x => p[x.id] && p[x.id].done).length;
    el.innerHTML = `<div class="cx-card"><h3>🎬 See it move</h3><p>Pick a topic. Each step is a moving picture, and a voice explains it. ${n ? `${n} of ${items.length} done ⭐` : ''}</p><div class="cx-chips">${items.map(x => `<button class="cx-chip${p[x.id] && p[x.id].done ? ' done' : ''}" data-cx="${esc(x.id)}"><small>${esc(x.subj)}</small>${esc(x.title)}${p[x.id] && p[x.id].done ? ' ✓' : ''}</button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-cx]').forEach(b => b.addEventListener('click', () => open(b.dataset.cx, () => card(el, track))));
  }

  let PLP = null; const player = () => window.CXL && window.CXS ? Promise.resolve(true) : (PLP = PLP || Promise.all(['kit.js', 'scenes.js', 'lesson.js'].map(f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + f + '?v=20261229'; s.onload = ok; s.onerror = no; document.head.append(s); }))).then(() => !!(window.CXL && window.CXS)).catch(() => { PLP = null; return false; }));
  if (window.CX_V2) setTimeout(player, 1500);

  /* 12/29, the girls' apps: an older lesson that only had boxes opens the drawn lesson on the same topic (maths tutor "~", or School). Several: the first this app has. */
  const BETTER = 'g9-solving-two-step-equations:~eq2 g9-slope-rise-over-run:~slope g9-the-pythagorean-theorem:~pyth g9-angles-in-a-triangle-add-to-180:~ang g9-order-of-operations:~ord g9-graphing-a-straight-line-y-mx-b:~icpt g9-slope-intercept-form:~icpt g9-ratios-and-percentages:~rat g9-punnett-squares:bio.mendel g9-systems-two-lines-cross:~sys g9-quadratic-formula:alg1.qform g9-graphing-parabolas:~para g9-exponent-rules:~expo g9-variables-on-both-sides:~eqb g9-inequalities-on-a-number-line:~ineq g9-similar-triangles:~sim g9-multiplying-polynomials:~poly g9-factoring-quadratics:~fact vc-algebra-polynomial-arithmetic:~poly vc-algebra-factorization:~fact vc-algebra-polynomial-division:alg1.polydiv vc-algebra-rational-exponents:alg1.ratexp vc-algebra-exponential-models:~grow vc-algebra-logarithms:~log vc-algebra-function-transformations:alg1.qshift vc-algebra-equations-review:~eqb vc-algebra-trigonometry:~trig,~sohc vc-calc-rate-of-change:~dav vc-calc-limits-continuity:~lim vc-calc-derivatives:~dpow vc-calc-chain-rule:~chain vc-calc-definite-integrals:~integ vc-physics-1d-kinematics:phy.velgraph vc-physics-vectors:phy.vector vc-physics-3d-kinematics:phy.proj vc-physics-circular-motion:phy.circle vc-physics-newton-s-laws:phy.second vc-physics-weight-free-fall:phy.fbd vc-physics-friction:phy.friction vc-physics-hooke-s-law-shm:phy.shm vc-physics-work-energy-power:phy.work vc-physics-momentum:phy.impulse vc-stats-probability-counting:geo.count vc-stats-conditional-probability:stat.prob4 vc-stats-conditioning-total-probability:stat.prob4 vc-stats-expectation-indicators:stat.randvar vc-stats-normal-distribution:stat.normal vc-stats-covariance:stat.scatter vc-stats-clt-lln:stat.sampdist vc-env-atmosphere-ocean:apes.nino vc-env-retaining-atmosphere:apes.climate4 vc-env-greenhouse-effect:apes.climate4 vc-env-convection:apes.atmo vc-env-hadley-circulation:apes.atmo vc-econ-intro-supply-demand:econ.demand vc-econ-demand-curves:econ.shiftd vc-finlit-budgeting:econ.home4 vc-finlit-saving:econ.bank4 vc-finlit-interest-compounding:econ.bank4 vc-finlit-investing-basics:econ.invest vc-finlit-stocks-bonds:econ.invest vc-finlit-credit-cards:econ.credit vc-bio-biochemistry-1-water-ph:bio.biomol vc-bio-biochemistry-2-proteins:bio.protein vc-bio-enzymes-metabolism:bio.enzyme vc-bio-dna-structure:bio.dna vc-bio-dna-replication:bio.cycle vc-bio-transcription:bio.protein vc-bio-translation:bio.protein vc-spanish-greetings-names:spa.greet vc-spanish-sounds-accents:spa.sound vc-spanish-el-and-la:spa.noun vc-spanish-numbers-time:spa.numbers vc-spanish-regular-verbs-present:spa.ar vc-spanish-ser-vs-estar:spa.ser vc-spanish-family-describing-people:spa.family vc-photo-color-theory:art.colorart vc-photo-building-a-portfolio:art.portfolio vc-photo-portrait-lighting:art.photo4 vc-design-color-composition:art.principles vc-design-shape-icons:art.elements vc-design-making-a-series:art.question vc-art-m1-starry-night:art.critique vc-sat-linear-functions:~icpt vc-sat-quadratics:~quad vc-sat-exponentials:~grow vc-sat-polynomials:~poly vc-sat-heart-of-algebra:~eq2'.split(' ').reduce((o, x) => { const [a, b] = x.split(':'); o[a] = b.split(','); return o; }, {});
  function better(id, onClose) { const S = window.SCHOOL && SCHOOL.ready && SCHOOL._ ? SCHOOL._ : null, M = window.MTUTOR; let go = null; for (const t of BETTER[id] || []) { if (t[0] === '~') { const k = t.slice(1), up = /^(log|trig|rad|lim|dav|dpow|prod|chain|opt|integ|grow)$/.test(k), g = /^(sohc)$/.test(k), u = M && M._ ? M._.O.up : -1; if (M && (u === 2 || (u ? !g : !up))) go = () => M.open(k, 'your lessons'); } else if (S && Object.values(S.L()).some(o => o.U.some(z => z.T.some(y => y.id === t)))) go = () => SCHOOL.lesson(t); if (go) break; } if (!go) return false;
    go(); setTimeout(() => { const w = setInterval(() => { if (document.querySelector('.mt')) return; clearInterval(w); const p = LS.get(); p[id] = Object.assign({ at: Date.now() }, p[id], { done: 1 }); LS.set(p); onClose && onClose(); }, 400); }, 1500); return true; }
  async function open(id, onClose) {
    if (KID) { const k = typeof id === 'string' ? id : (id && id.id) || ''; if (k && better(k, onClose)) return; }
    css(); let c;
    if (id && typeof id === 'object') c = id;                       /* a lesson made on the fly (any class, any topic) plays the same way */
    else { if (!/^[a-z0-9-]{3,60}$/.test(id)) return; try { c = await fetch(BASE + 'concepts/' + id + '.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { return; } }
    if (!c || !Array.isArray(c.steps) || !c.steps.length || BAD.test(JSON.stringify(c))) return;
    if (window.CX_V2 && await player()) return window.CXL.open(c, { speak, hush, get: LS.get, set: LS.set, kid: KID }, onClose);   /* the full-screen player; the older view below stays as a safety net */
    const ov = document.createElement('div'); ov.className = 'cx-ov'; ov.setAttribute('role', 'dialog');
    ov.innerHTML = `<div class="cx-in"><div class="cx-top"><h2>${esc(c.title)}</h2><button class="cx-x" aria-label="Close">✕</button></div><div class="cx-hook">${esc(c.hook)}</div><div class="cx-st"></div><ol class="cx-tl"></ol><div class="cx-quiz"></div><div class="cx-cap"><div class="cx-say"></div><div class="cx-dots">${c.steps.map(() => '<i></i>').join('')}</div><div class="cx-btns"><button class="cx-b alt" data-k="back">⏮ Back</button><button class="cx-b" data-k="next">Next ⏭</button><button class="cx-b alt" data-k="auto">▶ Play all</button><button class="cx-b alt" data-k="voice"></button></div></div></div>`;
    document.body.append(ov); const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    let i = -1, auto = false, voice = localStorage.getItem('cx.voice') !== '0';
    const say = ov.querySelector('.cx-say'), dots = [...ov.querySelectorAll('.cx-dots i')], vb = ov.querySelector('[data-k=voice]'), ab = ov.querySelector('[data-k=auto]');
    const V2 = !!window.CX_V2; if (V2) { ov.classList.add('cx-v2', 'cx-skin-' + (/^(sparkle|manga|studio)$/.test(window.CX_SKIN || '') ? window.CX_SKIN : 'studio')); const st = document.createElement('div'); st.className = 'cx-strip'; st.innerHTML = c.steps.map((x, k) => { const n = (c.nodes || []).find(y => y.id === x.n) || {}; return `<button class="cx-sc" data-k="${k}"><i>${k + 1}</i>${esc(n.label || 'Step ' + (k + 1))}</button>`; }).join('') + '<button class="cx-sc q" data-k="q"><i>★</i>Quiz</button>'; ov.querySelector('.cx-top').after(st); st.addEventListener('click', e => { const b = e.target.closest('.cx-sc'); if (!b) return; if (b.dataset.k === 'q') { auto = false; hush(); return quiz(); } auto = true; go(+b.dataset.k); }); }
    let wt = 0; const words = () => [...say.querySelectorAll('.cx-wd')], lite = n => words().forEach((w, j) => { w.classList.toggle('on', j === n); w.classList.toggle('past', j < n); });
    const fl = stage(ov.querySelector('.cx-st'), ov.querySelector('.cx-tl'), c, k => { auto = V2; go(k); });
    const paint = () => { vb.textContent = voice ? '🔊 Voice on' : '🔈 Voice off'; ab.textContent = auto ? '⏸ Pause' : '▶ Play'; };
    function go(k) {
      if (k >= c.steps.length) { auto = false; paint(); hush(); return quiz(); }
      i = Math.max(0, k); const s = c.steps[i]; fl.focus(s.n);
      clearInterval(wt); say.innerHTML = `<b>Step ${i + 1} of ${c.steps.length}.</b> ` + (V2 ? String(s.say).split(/\s+/).map(w => `<span class="cx-wd">${esc(w)}</span>`).join(' ') : esc(s.say));
      if (V2) { ov.querySelectorAll('.cx-sc').forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); }); const on = ov.querySelector('.cx-sc.on'); if (on) on.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); let wi = 0, gotB = false; const starts = []; String(s.say).split(/\s+/).reduce((p, w) => { starts.push(p); return p + w.length + 1; }, 0); lite(0); wt = setInterval(() => { if (!gotB && voice) lite(++wi); }, 330); s._b = ci => { gotB = true; let n = 0; while (n + 1 < starts.length && starts[n + 1] <= ci) n++; lite(n); }; } dots.forEach((d, j) => d.classList.toggle('on', j <= i));
      if (voice) { fl.talk(true); speak(s.say, () => { fl.talk(false); clearInterval(wt); if (V2) lite(1e9); if (auto && ov.isConnected) setTimeout(() => auto && go(i + 1), 500); }, ci => s._b && s._b(ci)); } else if (auto) setTimeout(() => auto && go(i + 1), 3500);
      paint();
    }
    function quiz() {
      ov.dataset.qz = 1; const q = ov.querySelector('.cx-quiz'); let right = 0, answered = 0;
      q.innerHTML = `<h3>Quick check ⭐</h3>` + c.quiz.map((x, k) => `<div class="cx-q" data-q="${k}"><b>${k + 1}. ${esc(x[0])}</b>${x[1].map((o, j) => `<button data-o="${j}">${esc(o)}</button>`).join('')}<div class="cx-why"></div></div>`).join('') + (c.tip ? `<p>💡 ${esc(c.tip)}</p>` : '');
      const ex = (x, j) => (x[4] && x[4][j]) || '';
      const wr = (box, cls, head, txt) => { const d = document.createElement('div'); d.className = 'cx-ex ' + cls; d.innerHTML = `<b>${head}</b> ${esc(txt)}`; box.querySelector('.cx-why').append(d); return d; };
      const others = (box, x, skip) => { const L = x[1].map((o, j) => j === x[2] || j === skip || !ex(x, j) || box.querySelectorAll('button')[j].classList.contains('no') ? '' : `<li><b>${esc(o)}</b>: ${esc(ex(x, j))}</li>`).join(''); if (!L) return; const d = document.createElement('details'); d.className = 'cx-oth'; d.innerHTML = `<summary>Why the other answers are wrong</summary><ul>${L}</ul>`; box.querySelector('.cx-why').append(d); };
      const fin = () => { if (answered === c.quiz.length) { const p = LS.get(); p[c.id] = { done: 1, score: right, at: Date.now(), t: c.title }; LS.set(p); const nq = c.quiz.length; say.innerHTML = `<b>${right === nq ? 'Perfect! 🏆' : right >= nq - 1 ? 'Great job! 🌟' : 'Nice try! Read the reasons once more 💪'}</b> You got ${right} of ${nq} on the first try.`; if (voice) speak(`You got ${right} out of ${nq}. ${right === nq ? 'Perfect!' : 'Great work!'}`); } };
      q.querySelectorAll('.cx-q').forEach(box => box.addEventListener('click', e => {
        const b = e.target.closest('button[data-o]'); if (!b || box.dataset.done || b.disabled) return;
        const x = c.quiz[+box.dataset.q], j = +b.dataset.o, ok = j === x[2], tries = +(box.dataset.t || 0); box.dataset.t = tries + 1;
        if (ok) { box.dataset.done = 1; answered++; if (!tries) right++; b.classList.add('ok'); box.querySelectorAll('button').forEach(z => z.disabled = true);
          const t = ex(x, j) || x[3]; wr(box, 'ok', tries ? 'Got it! Why it\'s right:' : '✅ Why it\'s right:', t.replace(/^Right\.\s*/, '')); others(box, x, -1); if (voice) speak(t); fin(); return; }
        b.classList.add('no'); b.disabled = true;
        const why = ex(x, j);
        if (!tries && box.querySelectorAll('button:not(:disabled)').length > 1) { wr(box, 'no', `Why “${b.textContent}” isn't it:`, why || 'Look at the steps above once more.'); const h = wr(box, 'try', 'Try again:', 'you can still get this one.'); h.dataset.k = 1; if (voice) speak((why || '') + ' Try again.'); return; }
        box.dataset.done = 1; answered++; box.querySelectorAll('button').forEach(z => z.disabled = true); box.querySelectorAll('button')[x[2]].classList.add('ok');
        const k = box.querySelector('.cx-ex.try'); k && k.remove();
        if (why) wr(box, 'no', `Why “${b.textContent}” isn't it:`, why);
        wr(box, 'ok', `The answer is “${x[1][x[2]]}”. Here's why:`, (ex(x, x[2]) || x[3]).replace(/^Right\.\s*/, '')); others(box, x, j); if (voice) speak((ex(x, x[2]) || x[3]).replace(/^Right\.\s*/, '')); fin();
      }));
      if (window.CX_V2) { fl.wide && fl.wide(); } if (window.CX_V2) ov.querySelectorAll('.cx-sc').forEach(b => { b.classList.toggle('on', b.dataset.k === 'q'); if (b.dataset.k !== 'q') b.classList.add('done'); }); q.scrollIntoView({ behavior: 'smooth', block: 'start' }); const nw = ['', 'one quick question', 'two quick questions', 'three quick questions'][c.quiz.length] || c.quiz.length + ' quick questions'; say.innerHTML = `<b>Your turn:</b> ${nw} below.`; if (voice) speak('Your turn. ' + nw + '.');
    }
    /* ✋ Ask: pause the lesson any time, type or say a question, the mentor answers out loud, then keep going */
    if (typeof window.CX_ASK === 'function') {
      if (!document.getElementById('cxask')) { const st = document.createElement('style'); st.id = 'cxask'; st.textContent = '.cx-askp{margin-top:10px;border-top:1.5px dashed rgba(124,58,237,.45);padding-top:8px}.cx-alog{display:flex;flex-direction:column;gap:6px;max-height:34vh;overflow:auto}.cx-am{padding:8px 11px;border-radius:14px;max-width:90%;line-height:1.45;font-size:15px;white-space:pre-wrap}.cx-am.me{align-self:flex-end;background:#7c3aed;color:#fff}.cx-am.c{align-self:flex-start;background:rgba(124,58,237,.13)}.cx-arow{display:flex;gap:6px;margin-top:8px;align-items:center}.cx-arow input{flex:1;min-width:0;border-radius:12px;border:1.5px solid #c4b5fd;padding:10px;font:15px system-ui,sans-serif;background:#fff;color:#111}'; document.head.append(st); }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition, H = [], ab2 = document.createElement('button'); ab2.className = 'cx-b'; ab2.textContent = '✋ Ask'; ov.querySelector('.cx-btns').prepend(ab2);
      const ap = document.createElement('div'); ap.className = 'cx-askp'; ap.hidden = true;
      ap.innerHTML = `<div class="cx-alog"></div><div class="cx-arow"><input type="text" placeholder="Ask anything about this…" aria-label="Your question">${SR ? '<button class="cx-b alt" data-a="mic" aria-label="Say your question">🎤</button>' : ''}<button class="cx-b" data-a="send">Ask</button></div><div class="cx-arow"><button class="cx-b alt" data-a="go">▶ Keep going</button></div>`;
      ov.querySelector('.cx-cap').append(ap);
      const inp = ap.querySelector('input'), log = ap.querySelector('.cx-alog');
      const add = (w, t) => { const d = document.createElement('div'); d.className = 'cx-am ' + w; d.textContent = t; log.append(d); d.scrollIntoView({ block: 'nearest' }); return d; };
      const send = async () => { const q = inp.value.trim(); if (!q) return inp.focus(); inp.value = ''; add('me', q); const th = add('c', 'Thinking…');
        const r = await Promise.resolve(window.CX_ASK({ title: c.title, step: i >= 0 && c.steps[i] ? c.steps[i].say : c.hook, q, hist: H.slice(-6) })).catch(() => null);
        const t = r || "I can't answer right now. Try again in a few minutes, or keep going and ask your teacher."; th.textContent = t; H.push({ w: 'me', t: q }, { w: 'c', t }); if (voice && r) speak(t); };
      ap.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'send') send();
        else if (a.dataset.a === 'go') { ap.hidden = true; hush(); if (ov.dataset.qz) return; auto = true; paint(); go(i < 0 ? 0 : i); }
        else if (a.dataset.a === 'mic') { try { hush(); const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false; a.textContent = '👂'; rec.onresult = ev => { inp.value = ev.results[0][0].transcript; send(); }; rec.onend = () => { a.textContent = '🎤'; }; rec.onerror = () => { a.textContent = '🎤'; }; rec.start(); } catch (x) { a.textContent = '🎤'; } } });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
      ab2.addEventListener('click', () => { auto = false; hush(); fl.talk(false); paint(); ap.hidden = false; inp.focus(); });
    }
    function close() { auto = false; clearInterval(wt); hush(); fl.talk(false); fl.destroy(); ov.remove(); document.body.style.overflow = prevOverflow; onClose && onClose(); }
    ov.querySelector('.cx-x').addEventListener('click', close);
    ov.querySelector('.cx-btns').addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (!k) return; const a = k.dataset.k;
      if (a === 'next') { auto = false; go(i + 1); } else if (a === 'back') { auto = false; go(Math.max(0, i - 1)); }
      else if (a === 'auto') { auto = !auto; if (auto) go(i < 0 || i >= c.steps.length - 1 ? 0 : i + 1); else hush(); paint(); }
      else if (a === 'voice') { voice = !voice; localStorage.setItem('cx.voice', voice ? '1' : '0'); if (!voice) hush(); paint(); } });
    if (window.CX_V2) { auto = true; paint(); fl.intro(voice, () => { if (ov.isConnected && i < 0 && !ov.dataset.qz) go(0); }); } else { paint(); go(0); }
  }
  window.CX = { card, open, speak, hush, naturalVoice };
  const fill = () => document.querySelectorAll(".cxslot:not([data-done])").forEach(e => { e.dataset.done = 1; card(e, e.dataset.track); });
  fill(); new MutationObserver(fill).observe(document.documentElement, { childList: true, subtree: true });
})();
