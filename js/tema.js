/* tema.js · knappen för mörkt och ljust läge.
   Ligger i <head> utan defer, så att sidan får rätt färger innan den ritas. Ljust är standard tills någon trycker.
   Valet sparas bara i den egna webbläsaren. Färgerna står i css/style.css under Mörkt läge.

   Så följer valet med till nästa sida:
     på en server   localStorage räcker. Sidan läser om valet när man går bakåt eller byter flik.
     från disken    där kan webbläsaren ge varje fil ett eget minne, så valet följer också med i adressen (?tema=mork) och i fliken.
   Efter en ändring här: kopiera filen till Kompendium/verktyg/tema.js, och texten till TEMA i Agenter/verktyg/agentmall.js. */
(function () {
  "use strict";
  var h = document.documentElement, NYCKEL = "kurs:tema", FLIK = "kurs-tema:", knappar = [], adress = (/[?&]tema=(mork|ljus)\b/.exec(location.search) || [])[1];
  var minne = (function () { try { localStorage.setItem(NYCKEL + ":prov", "1"); localStorage.removeItem(NYCKEL + ":prov"); return true; } catch (e) { return false; } })(), sjalv = location.protocol === "file:" || !minne;
  /* Klara moduler (och kursvalet, när två kurser delar webbplats) följer med på samma sätt som temat,
     när varje fil har ett eget minne eller när minnet är avstängt. På en server används inget av det här.
     Formen är modul.rätt.antal: klart=1.4.6_2.6.8. Med kursval: klart=program-a~1.4.6*program-b~1.5.6. Används av main.js, quiz.js, quiz-klassisk.js och kurskarta.js. */
  var KL = {};
  function kurs() { return window.KURS_VAL || ""; }
  function ktext() {
    return Object.keys(KL).filter(function (k) { return Object.keys(KL[k]).length; }).map(function (k) {
      return (k ? k + "~" : "") + Object.keys(KL[k]).map(function (n) { return n + "." + KL[k][n].score + "." + KL[k][n].total; }).join("_");
    }).join("*");
  }
  function kin(t) {
    String(t || "").split("*").forEach(function (x) {
      var m = /^(?:([\w-]+)~)?(\d+\.\d+\.\d+(?:_\d+\.\d+\.\d+)*)$/.exec(x), k; if (!m) return; k = KL[m[1] || ""] = KL[m[1] || ""] || {};
      m[2].split("_").forEach(function (y) { var d = y.split("."); if (!k[d[0]]) k[d[0]] = { score: +d[1], total: +d[2], ts: Date.now(), ok: true }; });
    });
  }
  function kmed(s) { var t = ktext(); s = s.replace(/([?&])klart=[\w.~*-]*(&|$)/, function (m, a, b) { return b ? a : ""; }); return t ? s + (s ? "&" : "?") + "klart=" + t : s; }
  function kval(s) { var k = kurs(); return !k || /[?&]kurs=/.test(s) ? s : s + (s ? "&" : "?") + "kurs=" + k; }
  function flik() { return String(window.name).indexOf(FLIK) === 0 ? window.name.slice(FLIK.length).split(";") : []; }
  function tillFlik(v) { if (!window.name || String(window.name).indexOf(FLIK) === 0) window.name = FLIK + (v || "") + ";" + ktext(); }
  if (sjalv) { kin(flik()[1]); kin((/[?&]klart=([\w.~*-]+)/.exec(location.search) || [])[1]); }
  window.KURS_MINNE = {
    behovs: sjalv,
    las: function () { return Object.assign({}, KL[kurs()]); },
    skriv: function (quiz) {
      if (!sjalv) return; var k = KL[kurs()] = {};
      Object.keys(quiz || {}).forEach(function (n) { var q = quiz[n]; if (q && (q.ok === true || (q.ok !== false && q.score === q.total))) k[n] = q; });
      tillFlik(flik()[0]); try { history.replaceState(history.state, "", location.pathname + kmed(location.search) + location.hash); } catch (e) {}
    }
  };
  window.addEventListener("pageshow", function () { if (sjalv) kin(flik()[1]); });
  function med(s, v) { s = utan(s); return v ? s + (s ? "&" : "?") + "tema=" + v : s; }
  function utan(s) { return s.replace(/([?&])tema=\w*(&|$)/, function (m, a, b) { return b ? a : ""; }); }
  function las() {
    if (sjalv && flik()[0]) return flik()[0];
    if (adress) return adress;
    try { return localStorage.getItem(NYCKEL); } catch (e) { return null; }
  }
  function spara(v) {
    try { localStorage.setItem(NYCKEL, v); } catch (e) {}
    if (sjalv) tillFlik(v);
    if (sjalv || adress) { adress = sjalv ? v : null; try { history.replaceState(history.state, "", location.pathname + med(location.search, adress) + location.hash); } catch (e) {} }
  }
  function mork() { return h.getAttribute("data-tema") === "mork"; }
  function satt(m) { if (m) h.setAttribute("data-tema", "mork"); else h.removeAttribute("data-tema"); visa(); }
  var SOL = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>', MANE = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';
  function visa() {
    var m = mork(); knappar.forEach(function (k) {
      k.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (m ? SOL : MANE) + '</svg><span class="tematext">' + (m ? "Ljust läge" : "Mörkt läge") + "</span>";
      k.setAttribute("aria-label", m ? "Byt till ljust läge" : "Byt till mörkt läge");
    });
  }
  function folj() { var v = las(); if ((v === "mork") !== mork()) satt(v === "mork"); }
  satt(las() === "mork");
  if (adress) spara(adress);
  /* bakåtknappen visar sidan som den såg ut sist, och en annan flik kan ha bytt läge */
  window.addEventListener("storage", function (e) { if (e.key === NYCKEL && e.newValue) { spara(e.newValue); satt(e.newValue === "mork"); } });
  window.addEventListener("pageshow", folj); window.addEventListener("focus", folj);
  /* länkar till andra sidor i kursen tar med valet, bara när minnet inte räcker */
  function lank(e) {
    var a = sjalv && e.target.closest && e.target.closest("a[href]"), v = las(); if (!a || (!v && !ktext() && !kurs()) || a.hasAttribute("download") || a.protocol !== location.protocol || a.host !== location.host || !/(\.html?|\/)$/i.test(a.pathname)) return;
    a.search = a.hash && a.pathname === location.pathname ? location.search : kval(kmed(v ? med(a.search, v) : a.search));
  }
  function sok(e) {
    var f = e.target, v = las(), i; if (!sjalv || !/\.html?$/i.test(f.getAttribute("action") || "")) return;
    [["tema", v], ["klart", ktext()], ["kurs", kurs()]].forEach(function (p) { if (!p[1] || f.elements[p[0]]) return; i = document.createElement("input"); i.type = "hidden"; i.name = p[0]; i.value = p[1]; f.appendChild(i); });
  }
  document.addEventListener("click", lank, true); document.addEventListener("auxclick", lank, true); document.addEventListener("submit", sok, true);
  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-temaplats],.site-top .wrap"), function (rad) {
      var k = document.createElement("button"), fore = rad.querySelector(".menyknapp"); k.type = "button"; k.className = "temaknapp"; knappar.push(k);
      k.addEventListener("click", function () { var m = !mork(); spara(m ? "mork" : "ljus"); satt(m); });
      rad.insertBefore(k, fore);
    });
    visa();
  });
})();
