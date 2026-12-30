/* quiz.js · variant A "Lös alla": modulens quiz och repetitionen på sidan Öva och repetera. (Variant B: quiz-klassisk.js)
   Frågor: window.KURS_QUIZ[modulnummer] (data/quiz-all.js, skapas av verktyg/bygg-data.js ur data/quiz-N.json).
   Så här fungerar det:
   1. En fråga i taget. Fel svar får en egen förklaring och studenten väljer igen tills det blir rätt.
   2. En fråga som blev fel från början kommer tillbaka sist, i ny ordning. Modulen är klar när alla är lösta.
   3. I modulens quiz ligger två frågor från tidigare moduler. De som blivit fel förut eller inte setts på länge kommer först.
   Attribut på #quizapp: data-m (modulnummer), data-next, data-next-label. För repetition: data-rep="10" (antal frågor).
   Frågeformat i data/quiz-N.json: { "nr", "fraga", "alternativ": {"A": …}, "ratt": "A", "varfor": {"B": "varför B är fel", …}, "fb": "varför A är rätt" }.
   Äldre frågor med feedbackRatt och feedbackFel fungerar också. "for": "program-a" visar frågan bara i en kurs (när två kurser delar webb).
   Allt sparas bara i webbläsaren. Fungerar även om lagring är blockerad eller avstängd (progression.spara i config.json). */
(function () {
  "use strict";
  var scriptSrc = ((document.currentScript && document.currentScript.src) || "").split("?")[0].split("#")[0];
  var BASE = /js\/quiz\.js$/.test(scriptSrc) ? scriptSrc.replace(/js\/quiz\.js$/, "") : scriptSrc.replace(/[^/]*$/, "");
  var ROOTPATH = (function () { try { return new URL(BASE, location.href).pathname; } catch (e) { return "/"; } })();
  var KURS = window.KURS_VAL || null;
  var KEY = "kurs:" + ROOTPATH + ":v2" + (KURS ? ":" + KURS : "");
  var FKEY = "kurs:" + ROOTPATH + ":fragor";
  var NINETY = 90 * 24 * 3600 * 1000;
  var app = document.getElementById("quizapp");
  if (!app) return;
  var ALLA = window.KURS_QUIZ || {};
  var NUM = parseInt(app.getAttribute("data-m"), 10) || 0;
  var REP = parseInt(app.getAttribute("data-rep"), 10) || 0;
  var NEXT = (KURS && app.getAttribute("data-next-" + KURS)) || app.getAttribute("data-next") || "";
  var NEXTLABEL = (KURS && app.getAttribute("data-next-label-" + KURS)) || app.getAttribute("data-next-label") || "Nästa modul";
  if (!REP && !(ALLA[NUM] && ALLA[NUM].fragor && ALLA[NUM].fragor.length)) {
    app.innerHTML = "<p class='qcard'>Frågorna kunde inte laddas. Ladda om sidan.</p>";
    return;
  }

  /* ---------- Minne ---------- */
  var INTE = document.documentElement.getAttribute("data-spara") === "nej";
  function las(k) { if (INTE) return {}; try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function skriv(k, v) { if (INTE) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} if (k === KEY && window.KURS_MINNE) window.KURS_MINNE.skriv(v.quiz); }
  function empty() { return { visited: {}, quiz: {}, lastPage: null, lastTs: 0 }; }
  function load() {
    var s = Object.assign(empty(), las(KEY));
    if (s.lastTs && Date.now() - s.lastTs > NINETY) s = empty();
    var M = window.KURS_MINNE;   /* från disken kan varje fil ha ett eget minne, se js/tema.js */
    if (M && M.behovs && !INTE) { var q = M.las(); Object.keys(q).forEach(function (n) { if (!s.quiz[n]) s.quiz[n] = q[n]; }); }
    return s;
  }
  var store = load(), minne = las(FKEY);   /* minne["3.2"] = { r: antal rätt direkt, f: antal fel, t: senast sedd } */
  if (NUM) {
    store.visited[location.pathname] = Date.now(); store.lastPage = location.pathname; store.lastTs = Date.now();
    skriv(KEY, store);
  }

  /* ---------- Urval ---------- */
  function fragorI(m) {
    return ((ALLA[m] || {}).fragor || []).filter(function (q) { return !q.for || q.for === KURS; })
      .map(function (q) { return { id: m + "." + q.nr, m: +m, q: q }; });
  }
  function blanda(L) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  /* Högst vikt: blev fel senast, sedan de som inte setts på länge */
  function vikt(x) {
    var s = minne[x.id]; if (!s) return 2 + Math.random();
    var dagar = (Date.now() - (s.t || 0)) / 86400000;
    return (s.f > s.r ? 4 : s.f ? 2 : 0) + Math.min(dagar / 7, 3) + Math.random();
  }
  function valj(L, n) { return L.map(function (x) { return [vikt(x), x]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, n).map(function (p) { return p[1]; }); }
  function gjorda() { return Object.keys(ALLA).map(Number).filter(function (m) { return store.quiz[m]; }).sort(function (a, b) { return a - b; }); }
  function repPool(mods) { return mods.reduce(function (L, m) { return L.concat(fragorI(m)); }, []); }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function knapp(txt, f, cls) { var b = el("button", cls || "btn", txt); b.type = "button"; b.addEventListener("click", f); return b; }
  function tal(n, en, fl) { return n + " " + (n === 1 ? en : fl); }

  var ko = [], antal = 0, direkt = 0, sett = 0, missade = [];
  var live = el("div", "sr-only"); live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite");
  var yta = el("div"); app.innerHTML = ""; app.appendChild(yta); app.appendChild(live);

  function startaModul() {
    var egna = blanda(fragorI(NUM)), rep = valj(repPool(gjorda().filter(function (m) { return m < NUM; })), 2);
    /* Repetitionen vävs in efter fråga 2 och 4, så att modulerna blandas */
    ko = egna.slice(0, 2).concat(rep.slice(0, 1), egna.slice(2, 4), rep.slice(1, 2), egna.slice(4));
    borja();
  }
  function startaRep(mods, n) { ko = blanda(valj(repPool(mods), n)); borja(); }
  function borja() { ko = ko.map(function (x) { return { x: x, om: false }; }); antal = ko.length; direkt = 0; sett = 0; missade = []; fraga(true); }

  /* ---------- Start ---------- */
  function visaStart() {
    yta.innerHTML = "";
    var c = el("div", "qcard"), n = fragorI(NUM).length, r = gjorda().filter(function (m) { return m < NUM; }).length ? Math.min(2, repPool(gjorda().filter(function (m) { return m < NUM; })).length) : 0;
    c.appendChild(el("h2", null, tal(n, "fråga", "frågor") + (r ? " och " + r + " från tidigare moduler" : "")));
    c.appendChild(el("p", null, "Svara utan att titta tillbaka. Blir det fel får du veta varför och väljer igen. Frågan kommer tillbaka sist. Modulen är klar när alla frågor är lösta."));
    var s = store.quiz[NUM];
    if (s) c.appendChild(el("p", "quizsaved", "Förra gången: " + s.score + " av " + s.total + " rätt direkt (" + new Date(s.ts).toLocaleDateString("sv-SE") + ")."));
    c.appendChild(knapp(s ? "Gör testet igen" : "Starta testet", startaModul));
    yta.appendChild(c);
  }
  function visaRepStart() {
    yta.innerHTML = "";
    var c = el("div", "qcard"), g = gjorda(), alla = Object.keys(ALLA).map(Number).sort(function (a, b) { return a - b; });
    c.appendChild(el("h2", null, "Blandade frågor"));
    c.appendChild(el("p", null, "Frågor från flera moduler i blandad ordning. Det som blev fel förut och det du inte har sett på länge kommer först."));
    var lab = el("label", "qval", "Fråga mig på "), sel = el("select");
    function op(v, t) { var o = el("option", null, t); o.value = v; sel.appendChild(o); }
    if (g.length) op("g", "det jag har testat (" + (g.length === 1 ? "modul " : "modulerna ") + g.join(", ") + ")");
    op("a", "alla moduler");
    alla.forEach(function (m) { op(String(m), "Modul " + m + ": " + ALLA[m].titel); });
    lab.appendChild(sel); c.appendChild(lab);
    c.appendChild(knapp("Starta " + REP + " frågor", function () { var v = sel.value; startaRep(v === "g" ? g : v === "a" ? alla : [+v], REP); }));
    yta.appendChild(c);
  }

  /* ---------- Fråga ---------- */
  function fraga(forsta) {
    yta.innerHTML = "";
    if (!ko.length) return resultat();
    var p = ko[0], x = p.x, q = x.q, fel = 0, klar = false;
    var c = el("div", "qcard"), bar = el("div", "qprog"), fyll = el("span");
    fyll.style.width = Math.round((antal - ko.length) / antal * 100) + "%"; bar.appendChild(fyll); c.appendChild(bar);
    var rad = el("div", "qcount", ko.length === 1 ? "Sista frågan" : ko.length + " frågor kvar");
    if (p.om) rad.appendChild(el("span", "qtagg", "En gång till"));
    else if (x.m !== NUM) rad.appendChild(el("span", "qtagg", REP ? "Modul " + x.m : "Repetition, modul " + x.m));
    c.appendChild(rad);
    var t = el("h2", "qtext", q.fraga); t.tabIndex = -1; c.appendChild(t);
    var opts = el("div", "qopts"), fb = el("div", "qfb"), nasta = el("div", "qnasta");
    blanda(Object.keys(q.alternativ)).forEach(function (k) {
      var b = el("button", "optbtn"); b.type = "button";
      b.appendChild(el("span", "qtext-alt", q.alternativ[k]));
      b.addEventListener("click", function () {
        if (klar || b.getAttribute("aria-disabled") === "true") return;
        if (k !== q.ratt) {
          fel++; b.classList.add("bad"); b.setAttribute("aria-disabled", "true"); b.appendChild(el("span", "qmark", "✗"));
          var v = (q.varfor || {})[k] || String(q.feedbackFel || "Det stämmer inte.").replace(/^Fel[.!]\s*/, "");
          fb.className = "qfb show bad"; fb.textContent = v + " Välj igen.";
          live.textContent = "Inte rätt. " + v + " Välj igen."; return;
        }
        klar = true; b.classList.add("ok"); b.appendChild(el("span", "qmark", "✓"));
        opts.querySelectorAll(".optbtn").forEach(function (o) { if (o !== b) { o.setAttribute("aria-disabled", "true"); o.classList.add("av"); } });
        fb.className = "qfb show ok"; var bra = q.fb || String(q.feedbackRatt || "").replace(/^Rätt[.!]\s*/, ""); fb.textContent = "Rätt. " + bra;
        live.textContent = "Rätt. " + bra;
        klart(p, fel);
        var nb = knapp(ko.length ? "Nästa fråga" : "Se resultatet", function () { fraga(); }, "btn qnext"); nasta.appendChild(nb); nb.focus({ preventScroll: true });
        if (nb.getBoundingClientRect().bottom > innerHeight) nb.scrollIntoView({ block: "nearest" });
      });
      opts.appendChild(b);
    });
    c.appendChild(opts); c.appendChild(fb); c.appendChild(nasta); yta.appendChild(c);
    t.focus({ preventScroll: true });
    if (forsta || c.getBoundingClientRect().top < 60) c.scrollIntoView({ block: "start" });
  }
  function klart(p, fel) {
    ko.shift();
    if (!p.om) {
      var s = minne[p.x.id] || { r: 0, f: 0, t: 0 };
      if (fel) { s.f++; missade.push(p.x); } else { s.r++; direkt++; }
      s.t = Date.now(); minne[p.x.id] = s; skriv(FKEY, minne);
    }
    if (fel) { ko.push({ x: p.x, om: true }); }
    antal = Math.max(antal, 1);
  }

  /* ---------- Resultat ---------- */
  function resultat() {
    var tot = antal;
    if (NUM) {
      store = load(); store.quiz[NUM] = { score: direkt, total: tot, ts: Date.now(), ok: true }; store.lastTs = Date.now(); skriv(KEY, store);
      try { document.dispatchEvent(new CustomEvent("kurs:quizdone", { detail: { num: NUM } })); } catch (e) {}
    }
    var c = el("div", "qcard qresult"), h = el("h2", null, NUM ? "Modulen är klar" : "Klart"); h.tabIndex = -1;
    c.appendChild(h);
    c.appendChild(el("p", "big", direkt + " av " + tot));
    c.appendChild(el("p", null, direkt === tot ? "Allt satt på första försöket." : "rätt på första försöket. Resten löste du när de kom tillbaka."));
    if (missade.length) {
      var m = {}, ul = el("ul", "qmissat");
      missade.forEach(function (x) { m[x.m] = (m[x.m] || 0) + 1; ul.appendChild(el("li", null, x.q.fraga)); });
      c.appendChild(el("h3", null, "Titta på de här en gång till"));
      c.appendChild(ul);
      if (NUM) { var a = el("a", null, "Läs om det i modulen"); a.href = app.getAttribute("data-lar") || "01_modulstart.html"; var pa = el("p"); pa.appendChild(a); c.appendChild(pa); }
    }
    var rad = el("div", "btn-row");
    if (NUM && NEXT) { var n = el("a", "btn", NEXTLABEL); n.href = NEXT; rad.appendChild(n); }
    rad.appendChild(knapp(NUM ? "Gör testet igen" : "Fler frågor", function () { NUM ? startaModul() : visaRepStart(); }, "btn secondary"));
    var hem = el("a", "btn secondary", "Till kursstarten"); hem.href = BASE + "index.html"; rad.appendChild(hem);
    c.appendChild(rad); yta.appendChild(c); h.focus({ preventScroll: true }); c.scrollIntoView({ block: "nearest" });
  }
  if (REP) visaRepStart(); else visaStart();
})();
