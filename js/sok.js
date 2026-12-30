/* Hjälp och sök: söker i hjälpsvaren på sidan och i data/sok.js (byggs av verktyg/bygg.js).
   Allt sker i webbläsaren. Sökorden skickas ingenstans. */
(function () {
  "use strict";
  /* Kursens egna synonymer ligger i hjalp.html: <script type="application/json" id="synonymer">{"graf":"diagram"}</script> */
  var SYN = (function () { var s = document.getElementById("synonymer"); try { return s ? JSON.parse(s.textContent) : {}; } catch (e) { return {}; } })();
  var STOPP = /^(och|att|det|den|som|en|ett|i|på|är|av|för|med|till|jag|hur|vad|man|kan|när|varför|min|mitt|mina|inte|om|gör|får|the|är|så|var|vilken|vilket)$/;
  function norm(s) { return String(s || "").toLowerCase().replace(/[”“"’'()]/g, " ").replace(/\s+/g, " ").trim(); }
  function stam(w) { if (/^[#$=]/.test(w) || w.length < 4) return w; return w.replace(/(ningarna|ningen|ningar|arna|erna|orna|ande|ade|are|ens|ets|en|et|ar|er|or|na|s|a|n)$/, function (m) { return w.length - m.length >= 3 ? "" : m; }); }
  function ord(q) { var alla = norm(q).split(/[\s,.;:!?]+(?=\s|$)|\s/).filter(Boolean), l = alla.filter(function (w) { return !STOPP.test(w) && (w.length > 1 || w === "$"); }); return l.length ? l : alla; }
  function rakna(t, w) { if (!w) return 0; var n = 0, i = t.indexOf(w); while (i >= 0 && n < 8) { if (/^[#$=]/.test(w) || i === 0 || !/[a-zåäö0-9]/.test(t.charAt(i - 1))) n++; else n += .25; i = t.indexOf(w, i + w.length); } return n; }
  function poang(d, ordl) {
    var tot = 0, traff = 0;
    ordl.forEach(function (w) {
      var v = [stam(w)]; if (SYN[w]) v.push(stam(SYN[w]));
      var b = 0; v.forEach(function (x, i) { var p = rakna(d.nt, x) * 12 + rakna(d.nh, x) * 5 + Math.min(4, rakna(d.nx, x)); b = Math.max(b, i ? p * .5 : p); });
      if (b > 0) traff++; tot += b;
    });
    return traff === ordl.length ? tot + 20 : (ordl.length > 2 && traff >= ordl.length - 1 ? tot * .4 : 0);
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function utdrag(d, ordl) {
    var lt = d.x.toLowerCase(), i = -1; ordl.some(function (w) { i = lt.indexOf(stam(w)); if (i < 0 && SYN[w]) i = lt.indexOf(stam(SYN[w])); return i >= 0; });
    if (i < 0) i = 0; var a = Math.max(0, i - 70), b = Math.min(d.x.length, i + 130);
    while (a > 0 && !/\s/.test(d.x.charAt(a - 1))) a--; while (b < d.x.length && !/\s/.test(d.x.charAt(b))) b++;
    var p = el("p", "sok-ut"), t = (a > 0 ? "… " : "") + d.x.slice(a, b) + (b < d.x.length ? " …" : ""), st = ordl.map(stam).filter(function (w) { return w.length > 1; }).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    if (!st.length) { p.textContent = t; return p; }
    t.split(new RegExp("(" + st.join("|") + ")", "ig")).forEach(function (s, k) { p.appendChild(k % 2 ? el("mark", "", s) : document.createTextNode(s)); }); return p;
  }
  function init() {
    var f = document.getElementById("sokform"), inp = document.getElementById("sok"), ut = document.getElementById("soksvar"), lista = document.getElementById("hjalplista"); if (!f) return;
    var hj = Array.prototype.map.call(document.querySelectorAll("details.hj"), function (d) { var s = d.querySelector("summary").textContent, x = d.textContent.slice(s.length); return { e: d, nt: norm(s), nh: norm(d.getAttribute("data-x")), nx: norm(x) }; });
    var sidor = (window.KURS_SOK || []).map(function (s) { return { u: s.u, t: s.t, m: s.m, x: s.x, nt: norm(s.t), nh: norm(s.h), nx: norm(s.x) }; });
    function sok(fokus) {
      var q = inp.value.trim(); ut.textContent = ""; lista.hidden = q.length >= 2; if (q.length < 2) return;
      var o = ord(q);
      var a = hj.map(function (d) { return { d: d, p: poang(d, o) }; }).filter(function (x) { return x.p > 0; }).sort(function (x, y) { return y.p - x.p; }).slice(0, 5);
      var b = sidor.map(function (d) { return { d: d, p: poang(d, o) }; }).filter(function (x) { return x.p > 0; }).sort(function (x, y) { return y.p - x.p; }).slice(0, 8);
      if (!a.length && !b.length) { ut.appendChild(el("p", "notebox", "Inget hittades för ”" + q + "”. Pröva ett kortare ord, eller felmeddelandet precis som det står på skärmen.")); }
      if (a.length) { ut.appendChild(el("h2", "", "Hjälpsvar")); a.forEach(function (x, i) { var k = x.d.e.cloneNode(true); k.open = i === 0; ut.appendChild(k); }); }
      if (b.length) {
        ut.appendChild(el("h2", "", "Sidor i kursen")); var ul = el("ul", "sok-lista");
        b.forEach(function (x) { var li = el("li"), l = el("a", "", x.d.t); l.href = x.d.u; li.appendChild(l); if (x.d.m) li.appendChild(el("span", "sok-m", "Modul " + x.d.m)); li.appendChild(utdrag(x.d, o)); ul.appendChild(li); }); ut.appendChild(ul);
      }
      if (fokus) { var h = ut.querySelector("h2,p"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    }
    var t; inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(sok, 180); });
    f.addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(t); sok(true); });
    var m = /[?&]q=([^&]*)/.exec(location.search); if (m) { try { inp.value = decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) {} sok(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
