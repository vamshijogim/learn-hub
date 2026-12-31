/* quiet.js: what you leave stops talking (Vamshi 12/30: "i clicked on study notes and then went to horoscope. but the study notes kept playing... why ?").
   Mana Illu keeps Study Notes loaded behind the other tabs, so your place is kept. This file, inside the framed page, sees when the page is out of sight,
   pauses every voice in it and lets nothing new start. Coming back: paused, at the same place; Play goes on. The phone's lock screen is not "leaving". */
(function () {
  'use strict'; var fe = null; try { fe = window.frameElement; } catch (e) {} if (!fe || window.QUIET) return;
  var off = false, seen = [], MP = HTMLMediaElement.prototype, play = MP.play, SS = window.speechSynthesis, d0 = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden'), v0 = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
  // the players that already stop for a hidden page see a hidden page
  Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return off || d0.get.call(document); } });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return off ? 'hidden' : v0.get.call(document); } });
  MP.play = function () { if (seen.indexOf(this) < 0) { seen.push(this); if (seen.length > 40) seen = seen.filter(function (a) { return !a.paused; }).concat(this); } var a = this, p = play.call(a); if (off) { setTimeout(function () { if (off) a.pause(); }, 0); if (p) p.catch(function () {}); return new Promise(function () {}); } return p; };
  var line = null; if (SS) { var say = SS.speak, can = SS.cancel, res = SS.resume; SS.cancel = function () { line = null; can.call(SS); }; SS.speak = function (u) { if (off) line = u; else { line = null; say.call(SS, u); } }; SS.resume = function () { if (off) return; res.call(SS); if (line) { var u = line; line = null; say.call(SS, u); } }; } // a line that comes while away waits, and Play says it
  // the microphone too: nothing listens behind another tab
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = []; if (SR) { var st = SR.prototype.start; SR.prototype.start = function () { if (off) return; if (mic.indexOf(this) < 0) mic = mic.slice(-5).concat(this); return st.call(this); }; }
  function hush() {
    try { if (window.QUIET_APP) window.QUIET_APP(); } catch (e) { console.log('quiet', e); }
    [].forEach.call(document.querySelectorAll('[data-k=auto]'), function (b) { if (/\u23f8|pause|stop/i.test(b.textContent)) b.click(); });
    mic.forEach(function (m) { try { m.abort(); } catch (e) {} }); mic = [];
    seen.concat([].slice.call(document.querySelectorAll('audio,video'))).forEach(function (a) { if (!a.paused) a.pause(); });
    try { if (SS && SS.speaking && !SS.paused) SS.cancel(); } catch (e) {}
  }
  function set(x) { if (x === off) return; if (x) hush(); off = x; document.dispatchEvent(new Event('visibilitychange')); if (x) hush(); }
  function look() { var x = fe.isConnected && !fe.getClientRects().length; if (x && off) hush(); /* a talk that was still loading when you left */ set(x); }
  try { new window.parent.ResizeObserver(look).observe(fe); } catch (e) {} setInterval(look, 1000);
  window.QUIET = { look: look, off: function () { return off; } };
})();
