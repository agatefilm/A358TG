/* main.js · gemensamt för alla sidor i kurswebben.
   Läser config.json (kursinfo, Canvas-länkar, filmer, datum) och data/modules.json (block, moduler, sidor).
   Inget i filen är kursspecifikt. Menyer, stegrader och bläddringsknappar är vanlig HTML som skrivs av verktyg/bygg.js.
   Allt som sparas ligger i studentens webbläsare. Sätt progression.spara till false i config.json så sparas ingenting alls. */
(function () {
  "use strict";
  var scriptSrc = ((document.currentScript && document.currentScript.src) || "").split("?")[0].split("#")[0];
  var BASE = scriptSrc.replace(/js\/main\.js$/, "");
  var ROOTPATH = (function () { try { return new URL(BASE, location.href).pathname; } catch (e) { return "/"; } })();
  /* Kursval (js/kurs.js) används bara när två kurser delar webbplats */
  var KURS = window.KURS_VAL || null;
  /* Nyckeln bygger på sajtens adress, så två kurser på samma domän delar aldrig framsteg */
  var KEY = "kurs:" + ROOTPATH + ":v2" + (KURS ? ":" + KURS : "");
  var NITTIO = 90 * 24 * 3600 * 1000;
  var config = {}, data = null, store = null, SPARA = true;

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = x; return e; }
  function alla(s, rot) { return Array.prototype.slice.call((rot || document).querySelectorAll(s)); }
  function https(u) { return typeof u === "string" && /^https:\/\//i.test(u); }
  function yttre(a, u) { a.setAttribute("href", u); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }

  /* ---------- Lagring ---------- */
  function tomt() { return { visited: {}, quiz: {}, bock: {}, lastPage: null, lastTs: 0 }; }
  function las() { var s = tomt(); try { var r = localStorage.getItem(KEY); if (r) s = Object.assign(s, JSON.parse(r)); } catch (e) {} return medfort(s); }
  /* Från disken kan varje fil ha ett eget minne. Då följer klara moduler med i länkarna, se js/tema.js */
  function medfort(s) { var M = window.KURS_MINNE; if (M && M.behovs) { var q = M.las(); Object.keys(q).forEach(function (n) { if (!klarat(s.quiz[n])) s.quiz[n] = q[n]; }); } return s; }
  function spara() { if (!SPARA) return; store.lastTs = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} if (window.KURS_MINNE) window.KURS_MINNE.skriv(store.quiz); }
  function stada() { if (store.lastTs && Date.now() - store.lastTs > NITTIO) { store = tomt(); spara(); } }
  function glomAllt() { try { Object.keys(localStorage).filter(function (k) { return k.indexOf("kurs:" + ROOTPATH) === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {} }
  function flyttaGammalNyckel() {
    var g = config.progression && config.progression.tidigare_nyckel;
    if (!g || g === KEY || !SPARA) return;
    try {
      if (localStorage.getItem(KEY + ":flyttad")) return;
      localStorage.setItem(KEY + ":flyttad", "1");
      var o = JSON.parse(localStorage.getItem(g) || "null"); if (!o || !o.quiz) return;
      Object.keys(o.quiz).forEach(function (k) { if (!store.quiz[k]) store.quiz[k] = o.quiz[k]; });
      spara();
    } catch (e) {}
  }
  function besok() {
    if (document.body.classList.contains("lararsida")) return;
    store.visited[location.pathname] = Date.now(); store.lastPage = location.pathname; spara();
  }

  /* ---------- Moduler och framsteg ---------- */
  function forKurs(m) { var o = m && m.kurs && KURS && m.kurs[KURS]; return o ? Object.assign({}, m, o) : m; }
  function moduler() { return data && data.moduler ? data.moduler.filter(function (m) { return !m.bara || m.bara === KURS; }).map(forKurs) : []; }
  function quizmoduler() { return moduler().filter(function (m) { return m.fragor; }).sort(function (a, b) { return a.num - b.num; }); }
  function modul(n) { return quizmoduler().filter(function (m) { return m.num === n; })[0] || null; }
  function start(m) { return BASE + m.block + "/" + m.slug + "/" + ((m.sidor && m.sidor[0] && m.sidor[0].fil) || "01_modulstart.html"); }
  function klarat(q) { return !!q && (q.ok === true || (q.ok !== false && q.score === q.total)); }
  function antalKlara() { return quizmoduler().filter(function (m) { return klarat(store.quiz[m.num]); }).length; }
  function grans() { var p = config.progression && +config.progression.quiz_godkand_procent; return p > 0 && p <= 100 ? p : 100; }
  function granstext() { return grans() >= 100 ? "alla rätt" : "minst " + grans() + " % rätt"; }
  function modulnummer() { var m = /^Modul (\d+)/.exec(document.title || ""); return m ? +m[1] : null; }
  function arStart() { return document.body.classList.contains("start"); }

  /* ---------- Sidhuvudet: menyknapp och en enda länk till nästa modul ---------- */
  function meny() {
    var top = document.querySelector(".site-top"), b = top && top.querySelector(".menyknapp"); if (!b) return;
    b.addEventListener("click", function () { var o = top.classList.toggle("meny-oppen"); b.setAttribute("aria-expanded", o ? "true" : "false"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && top.classList.contains("meny-oppen")) { top.classList.remove("meny-oppen"); b.setAttribute("aria-expanded", "false"); b.focus(); } });
  }
  function chip() {
    var h = document.querySelector(".site-top .wrap"); if (!h) return;
    alla(".profilechip", h).forEach(function (c) { c.remove(); });
    var L = quizmoduler(), tot = L.length; if (!tot || !SPARA || window.KURS_INGANG) return;
    var n = antalKlara(), nasta = L.filter(function (m) { return !klarat(store.quiz[m.num]); })[0];
    var a = el("a", "profilechip"); a.href = nasta ? start(nasta) : kursstart();
    a.setAttribute("aria-label", n + " av " + tot + " moduler klara. " + (nasta ? "Fortsätt med modul " + nasta.num : "Alla är klara"));
    a.innerHTML = '<span class="chipbar"><span style="width:' + Math.round(n / tot * 100) + '%"></span></span><span>' + n + "/" + tot + ' </span><span class="chipnasta">' + (nasta ? "Modul " + nasta.num + " →" : "Klart ✓") + "</span>";
    h.appendChild(a);
  }
  /* Stegraden: besökta sidor får en bock. Får namnen inte plats visas siffror och knappen Visa namn. */
  function stegrad() {
    var rad = document.querySelector(".modsteg"), box = document.querySelector(".modsteg-in"); if (!rad || !box) return;
    alla("a[href]", box).forEach(function (a) { try { if (store.visited[new URL(a.getAttribute("href"), location.href).pathname] && !a.classList.contains("cur")) a.classList.add("sedd"); } catch (e) {} });
    var k = el("button", "stegknapp"), namn = false; k.type = "button"; box.appendChild(k);
    function passa() {
      rad.classList.remove("mini", "tat", "namnen");
      function bred() { return box.scrollWidth > box.clientWidth + 1; }
      if (bred()) rad.classList.add("mini");
      if (bred()) { rad.classList.remove("mini"); rad.classList.add(namn ? "namnen" : "tat"); }
      k.textContent = namn ? "Dölj namn" : "Visa namn"; k.setAttribute("aria-expanded", namn ? "true" : "false");
    }
    k.addEventListener("click", function () { namn = !namn; passa(); });
    window.addEventListener("resize", passa); passa();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(passa);
    var c = box.querySelector("a.cur"); if (c && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, c.offsetLeft - box.clientWidth / 2);
  }

  /* ---------- Startsidan: status per modul, framsteg och kod till en annan dator ---------- */
  function quizstatus(rad, lank, q, klass) {
    rad.classList.remove("done", "fel", "klar"); if (lank) lank.classList.remove("done", "fel");
    if (klarat(q)) { rad.classList.add(klass); if (lank) { lank.classList.add("done"); lank.textContent = "Quiz ✓"; } }
    else if (q) { rad.classList.add("fel"); if (lank) { lank.classList.add("fel"); lank.textContent = "Quiz ✗"; } }
    else if (lank) lank.textContent = "Quiz";
  }
  function modulrader() {
    alla("[data-modul]").forEach(function (r) {
      var n = +r.getAttribute("data-modul"), q = store.quiz[n];
      if (r.classList.contains("st")) {
        r.classList.toggle("klar", klarat(q)); r.classList.remove("nasta");
        alla(".stp a", r).forEach(function (a) { try { a.classList.toggle("sedd", !!store.visited[new URL(a.getAttribute("href"), location.href).pathname]); } catch (e) {} });
      } else quizstatus(r, r.querySelector("a.quizlink"), q, r.classList.contains("card") ? "klar" : "done");
    });
    var nasta = quizmoduler().filter(function (m) { return !klarat(store.quiz[m.num]); })[0];
    if (nasta) { var li = document.querySelector('.st[data-modul="' + nasta.num + '"]'); if (li) li.classList.add("nasta"); }
    alla(".secprog[data-block]").forEach(function (d) {
      var L = quizmoduler().filter(function (m) { return m.block === d.getAttribute("data-block"); }), n = L.filter(function (m) { return klarat(store.quiz[m.num]); }).length;
      d.hidden = !L.length || !SPARA; if (d.hidden) return;
      d.innerHTML = '<div class="progressbar" role="progressbar" aria-valuenow="' + n + '" aria-valuemin="0" aria-valuemax="' + L.length + '" aria-label="Klara moduler i blocket"><span style="width:' + Math.round(n / L.length * 100) + '%"></span></div><span class="secprog-txt">' + n + " av " + L.length + " moduler klara</span>";
    });
    var b = document.getElementById("fortsatt");
    if (b && moduler().length) {
      if (nasta) { b.href = start(nasta); b.textContent = antalKlara() || store.visited[new URL(start(nasta), location.href).pathname] ? "Fortsätt med modul " + nasta.num : "Börja med modul " + nasta.num; }
      else if (quizmoduler().length) { b.href = BASE + "ovningar.html"; b.textContent = "Alla moduler är klara. Repetera"; }
    }
  }
  function tillstand() { return quizmoduler().map(function (m) { var q = store.quiz[m.num]; return !q ? 0 : klarat(q) ? 1 : 2; }); }
  function anvandTillstand(s) {
    quizmoduler().forEach(function (m, i) {
      if (s[i] === 0) delete store.quiz[m.num]; else store.quiz[m.num] = { score: s[i] === 1 ? m.fragor : 0, total: m.fragor, ts: Date.now(), ok: s[i] === 1 };
    }); spara();
  }
  function kodruta() {
    var PC = window.KURS_PROGRESS; if (!PC) return null;
    var box = el("span", "codebox"), i = el("input", "codeinput"), c = el("button", "codecopy", "Kopiera"); i.type = "text"; i.value = PC.encode(tillstand());
    i.setAttribute("spellcheck", "false"); i.setAttribute("autocomplete", "off"); i.setAttribute("aria-label", "Din kod. Klistra in en kod och tryck Enter för att hämta framsteg."); c.type = "button";
    function hamta() {
      if (i.value.trim() === PC.encode(tillstand())) return;
      var s = PC.decode(i.value, quizmoduler().length);
      if (s) { anvandTillstand(s); uppdatera(); } else { i.value = PC.encode(tillstand()); box.classList.add("err"); setTimeout(function () { box.classList.remove("err"); }, 1200); }
    }
    i.addEventListener("change", hamta); i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); hamta(); } });
    c.addEventListener("click", function () {
      function ja() { c.textContent = "Kopierad"; setTimeout(function () { c.textContent = "Kopiera"; }, 1300); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(ja, function () { i.select(); }); else { i.select(); try { document.execCommand("copy"); ja(); } catch (e) {} }
    });
    box.appendChild(i); box.appendChild(c); return box;
  }
  function framsteg() {
    var plats = document.getElementById("framstegplats"), tot = quizmoduler().length; if (!plats) return;
    var gammal = plats.querySelector("details"), oppen = gammal && gammal.open; plats.textContent = ""; if (!tot || !SPARA) return;
    var n = antalKlara(), s = el("section", "framsteg"); s.setAttribute("aria-label", "Dina framsteg");
    s.innerHTML = "<strong>" + n + " av " + tot + ' moduler klara</strong><div class="fr-bar" aria-hidden="true"><span style="width:' + Math.round(n / tot * 100) + '%"></span></div>';
    var k = kodruta();
    if (k) { var d = el("details"); d.open = !!oppen; d.innerHTML = "<summary>Fortsätta på en annan dator?</summary><p>Framstegen sparas bara i den här webbläsaren. Kopiera koden, klistra in den i samma ruta på den andra datorn och tryck Enter.</p>"; d.appendChild(k); s.appendChild(d); }
    plats.appendChild(s);
  }
  function uppdatera() { chip(); modulrader(); framsteg(); }

  /* ---------- Knappen till modulens quiz: <div data-quizcta></div> på sammanfattningen ---------- */
  function quizknapp() {
    alla("[data-quizcta]").forEach(function (p) {
      var n = +p.getAttribute("data-quizcta") || modulnummer(), m = modul(n); if (!m) return;
      var q = store.quiz[n], a = el("a", "btn big full", (q ? "Gör om modulens quiz" : "Starta modulens quiz") + " · " + m.fragor + " " + (m.fragor_etikett || "frågor")); a.href = "quiz.html"; p.textContent = ""; p.appendChild(a);
      p.appendChild(el("p", "hint", q ? "Senaste resultat: " + q.score + " av " + q.total + " rätt." : "Du får svar direkt och kan göra om det. Resultatet sparas bara i den här webbläsaren."));
    });
  }

  /* ---------- Canvas, KronoX och kurstexter ur config.json ---------- */
  function lankar() {
    /* Två kurser: kurser["program-a"].canvas och .kronox gäller före de gemensamma */
    var e = (KURS && config.kurser && config.kurser[KURS]) || {}, c = Object.assign({}, config.canvas), k = Object.assign({}, config.kurs, https(e.kronox) ? { kronox: e.kronox } : {});
    Object.keys(e.canvas || {}).forEach(function (n) { if (https(e.canvas[n])) c[n] = e.canvas[n]; });
    alla("[data-canvas]").forEach(function (a) {
      var u = c[a.getAttribute("data-canvas")];
      if (https(u)) { yttre(a, u); a.classList.remove("vantar"); }
      else if (https(c.start)) yttre(a, c.start);
      else { a.setAttribute("href", "#"); a.classList.add("vantar"); a.title = "Länken är inte ifylld än. Du hittar sidan i kursens Canvasrum."; a.addEventListener("click", function (e) { if (a.getAttribute("href") === "#") e.preventDefault(); }); }
    });
    alla("[data-kronox]").forEach(function (a) { if (https(k.kronox)) yttre(a, k.kronox); else if (https(c.start)) yttre(a, c.start); });
    alla("[data-kurs]").forEach(function (s) {
      var n = s.getAttribute("data-kurs"), v = (KURS && config.kurser && config.kurser[KURS] && config.kurser[KURS][n]) || k[n] || (config.progression && config.progression[n]);
      if (v !== undefined && v !== null && v !== "") s.textContent = String(v);
    });
    if (config.visa && config.visa.canvasknapp && https(c.start) && !document.body.classList.contains("lararsida")) { var b = el("a", "backcanvas", "Till Canvas"); yttre(b, c.start); document.body.appendChild(b); }
  }

  /* ---------- Film: HB Play bäddas in direkt när visa.film_efter_klick är false. YouTube hämtas först efter klick. ---------- */
  function filmadress(v) {
    if (!v) return ""; v = String(v).trim();
    var m = /<iframe[^>]*\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(v); if (m) v = m[1] || m[2] || "";
    return v.replace(/&amp;/g, "&");
  }
  function spelare(u, titel) {
    var f = el("iframe"); f.src = u; f.title = titel; f.setAttribute("allowfullscreen", ""); f.setAttribute("loading", "lazy"); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    f.setAttribute("allow", "fullscreen; autoplay; encrypted-media; picture-in-picture"); return f;
  }
  function klickruta(titel, text, knapp, gor) {
    var r = el("div", "placeholder"), i = el("div"), p = el("div", "playikon", "▶"), b = el("button", "btn", knapp); p.setAttribute("aria-hidden", "true"); b.type = "button";
    i.appendChild(p); i.appendChild(el("strong", "video-titel", titel)); if (text) i.appendChild(el("p", null, text)); i.appendChild(b); r.appendChild(i);
    b.addEventListener("click", function () { gor(r); }); return r;
  }
  function filmer() {
    alla(".video-slot[data-hbplay]").forEach(function (s) {
      var n = modulnummer(), nyckel = s.getAttribute("data-hbplay") || (n ? "modul-" + n : ""), H = config.hb_play || {}, e = (KURS && H[nyckel + "-" + KURS]) || H[nyckel] || {};
      var u = filmadress(e.url), titel = e.titel || "Föreläsning", ph = s.querySelector(".placeholder");
      if (!https(u)) { if (e.titel && ph && ph.querySelector(".video-titel")) ph.querySelector(".video-titel").textContent = e.titel; return; }
      function byt(r) { s.replaceChild(spelare(u, titel), r); }
      if (config.visa && config.visa.film_efter_klick === false) { if (ph) byt(ph); else s.appendChild(spelare(u, titel)); }
      else { var ny = klickruta(titel, "Filmen ligger på HB Play. Den hämtas när du klickar.", "Spela filmen", byt); if (ph) s.replaceChild(ny, ph); else s.appendChild(ny); }
    });
    alla("[data-youtube]").forEach(function (s) {
      var id = s.getAttribute("data-youtube"), titel = s.getAttribute("data-titel") || "Film"; if (!/^[\w-]{6,}$/.test(id)) return;
      s.classList.add("video-slot"); s.textContent = "";
      s.appendChild(klickruta(titel, "Filmen ligger på YouTube. Din webbläsare kontaktar Google först när du klickar.", "Spela från YouTube", function (r) { s.replaceChild(spelare("https://www.youtube-nocookie.com/embed/" + id + "?rel=0", titel), r); }));
      var p = el("p", "video-cap"), a = el("a", null, "Se den på YouTube i stället"); yttre(a, "https://www.youtube.com/watch?v=" + id); p.appendChild(a); s.appendChild(p);
    });
  }

  /* ---------- Datum: nästa datum, tabell och kalenderfil. Ur config.json, avsnittet datum. ---------- */
  var ZON = "Europe/Stockholm";
  function tid(n) { /* klockslag utan tidszon är svensk tid, oavsett var studenten sitter */
    if (!n) return null; if (n.length <= 10) { var d = new Date(n + "T12:00:00Z"); return isNaN(d) ? null : d; }
    var g = new Date(n + ":00Z"); if (isNaN(g)) return null; var o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: ZON, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(g).forEach(function (p) { o[p.type] = p.value; });
    return new Date(2 * g.getTime() - Date.UTC(+o.year, o.month - 1, +o.day, +o.hour, +o.minute));
  }
  function langt(n) {
    var d = tid(n); if (!d) return ""; var o = { timeZone: ZON, weekday: "long", day: "numeric", month: "long", year: "numeric" };
    var s = new Intl.DateTimeFormat("sv-SE", o).format(d); if (n.length > 10) s += " kl. " + n.slice(11, 16).replace(":", "."); return s;
  }
  function datum() {
    var D = config.datum || {}, L = (D.steg || []).filter(function (s) { return tid(s.nar); }).sort(function (a, b) { return a.nar < b.nar ? -1 : 1; });
    alla("[data-datum]").forEach(function (s) { var x = L.filter(function (o) { return o.id === s.getAttribute("data-datum"); })[0]; s.textContent = x ? langt(x.nar) : "se Canvas"; });
    alla("[data-preliminar]").forEach(function (p) { p.hidden = !(D.preliminara && L.length); });
    alla("[data-nasta-datum]").forEach(function (p) {
      var nu = Date.now(), n = L.filter(function (s) { return tid(s.nar).getTime() + (s.nar.length > 10 ? 0 : 432e5) >= nu; })[0];
      p.textContent = n ? "Härnäst: " + n.text + ", " + langt(n.nar) + "." : L.length ? "Alla datum i den här kursomgången har passerat." : "Datumen står på uppgifterna i Canvas och i schemat i KronoX.";
    });
    alla("[data-datumtabell]").forEach(function (h) {
      if (!L.length) { h.textContent = ""; h.appendChild(el("p", null, "Datumen är inte ifyllda än. De står på uppgifterna i Canvas och i schemat i KronoX.")); return; }
      var w = el("div", "tablewrap"), t = el("table", "data"), hd = el("tr"), b = el("tbody"), th = el("thead"); t.appendChild(el("caption", null, "Datum i kursen"));
      ["Vad", "När", "Var", "Läs mer"].forEach(function (x) { var c = el("th", null, x); c.scope = "col"; hd.appendChild(c); }); th.appendChild(hd); t.appendChild(th);
      L.forEach(function (s) {
        var r = el("tr"), c = el("th", null, s.text), v = el("td"), i = el("td"); c.scope = "row"; r.appendChild(c); r.appendChild(el("td", null, langt(s.nar)));
        var u = s.canvas && config.canvas && config.canvas[s.canvas], a = el("a", null, s.typ === "tillfalle" ? "KronoX" : "Canvas");
        if (s.typ === "tillfalle" ? https(config.kurs && config.kurs.kronox) : https(u)) { yttre(a, s.typ === "tillfalle" ? config.kurs.kronox : u); v.appendChild(a); } else v.textContent = a.textContent;
        if (s.sida) { var l = el("a", null, "På kurswebben"); l.href = BASE + s.sida; i.appendChild(l); }
        r.appendChild(v); r.appendChild(i); b.appendChild(r);
      });
      t.appendChild(b); w.appendChild(t); h.textContent = ""; h.appendChild(w);
    });
    alla("[data-ics]").forEach(function (b) {
      b.hidden = !L.length; b.addEventListener("click", function () {
        function utc(d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ""); }
        var kod = (config.kurs && config.kurs.kod) || "Kurs", ut = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kurswebb//Datum//SV", "CALSCALE:GREGORIAN"];
        L.forEach(function (s) {
          var d = tid(s.nar), n = new Date(s.nar.slice(0, 10) + "T00:00:00Z"); n.setUTCDate(n.getUTCDate() + 1);
          ut.push("BEGIN:VEVENT", "UID:" + s.id + "-" + s.nar.slice(0, 10) + "@kurswebb", "DTSTAMP:" + utc(new Date()));
          if (s.nar.length > 10) ut.push("DTSTART:" + utc(d), "DTEND:" + utc(d)); else ut.push("DTSTART;VALUE=DATE:" + s.nar.replace(/-/g, ""), "DTEND;VALUE=DATE:" + n.toISOString().slice(0, 10).replace(/-/g, ""));
          ut.push("SUMMARY:" + (kod + ": " + s.text).replace(/([,;\\])/g, "\\$1"), "DESCRIPTION:Datumen i Canvas gäller.", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + kod, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT");
        });
        ut.push("END:VCALENDAR"); var a = el("a"), u = URL.createObjectURL(new Blob([ut.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }));
        a.href = u; a.download = "Datum_" + kod.replace(/[^\w-]+/g, "_") + ".ics"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
      });
    });
  }

  /* ---------- AI-agenter: <a href="files/…html" data-agent="Namn"> blir knapparna Visa och Ladda ner ---------- */
  function agenter() {
    alla("a[data-agent]").forEach(function (a) {
      var h = a.getAttribute("href"), n = a.getAttribute("data-agent"), w = el("div", "btnstack"), d = el("a", "btn full", "Ladda ner " + n + " (HTML-fil)");
      a.parentNode.insertBefore(w, a); a.className = "btn secondary full"; a.textContent = "Visa " + n + " i webbläsaren"; a.target = "_blank"; a.rel = "noopener"; d.href = h; d.setAttribute("download", h.split("/").pop()); w.appendChild(a); w.appendChild(d);
    });
    alla('a[href*="files/"]').forEach(function (a) { if (/\.(docx|pdf|xlsx|zip|csv|pptx|txt|py|m)$/i.test(a.getAttribute("href"))) a.setAttribute("download", ""); });
  }

  /* ---------- Fristående övningsfiler bäddas in där länken står: files/<mapp>/M<nr>_Namn.html ---------- */
  function scopa(css, p) {
    var ut = [], i = 0, n = css.length;
    while (i < n) {
      var o = css.indexOf("{", i); if (o < 0) break; var s = css.slice(i, o).replace(/\/\*[\s\S]*?\*\//g, "").trim();
      if (s.charAt(0) === "@") { var d = 1, j = o + 1; while (j < n && d > 0) { if (css[j] === "{") d++; else if (css[j] === "}") d--; j++; } ut.push(s + "{" + scopa(css.slice(o + 1, j - 1), p) + "}"); i = j; }
      else { var c = css.indexOf("}", o); if (c < 0) break; if (s) ut.push(s.split(",").map(function (x) { x = x.trim(); return /^(:root|html|body|main)$/i.test(x) ? p.trim() : p + x.replace(/^(:root|html|body|main)\s+/i, ""); }).join(",") + "{" + css.slice(o + 1, c) + "}"); i = c + 1; }
    }
    return ut.join("\n");
  }
  function baddaIn() {
    alla('a[href*="files/"]').forEach(function (a) {
      var h = a.getAttribute("href"); if (!/files\/[^/]+\/M\d+_[^/]*\.html$/i.test(h)) return;
      var vard = a.closest("p") || a, box = el("div", "ovning"); box.innerHTML = '<p class="hint">Laddar övningen …</p>'; vard.parentNode.insertBefore(box, vard); vard.hidden = true;
      fetch(h, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
        var d = new DOMParser().parseFromString(t, "text/html"), css = alla("style", d).map(function (s) { return scopa(s.textContent, ".ovning "); }).join("\n"), sk = alla("script", d), m = d.querySelector("main");
        if (css) { var st = el("style"); st.textContent = css; document.head.appendChild(st); }
        sk.forEach(function (s) { s.remove(); }); box.textContent = ""; if (m) while (m.firstChild) box.appendChild(m.firstChild);
        sk.forEach(function (s) { if (s.src) return; var n = el("script"); n.textContent = s.textContent; box.appendChild(n); });
      }).catch(function () { box.remove(); vard.hidden = false; }); /* från disk (file://) visas länken i stället */
    });
  }

  /* ---------- Checklistor går att bocka av ---------- */
  function checklistor() {
    alla("ul.checklist").forEach(function (ul, u) {
      var bas = location.pathname.replace(ROOTPATH, "") + "#" + (ul.id || u) + ".", L = Array.prototype.slice.call(ul.children), rad = el("p", "klstatus"); rad.setAttribute("role", "status");
      function upp() { var n = alla("input:checked", ul).length; rad.textContent = n === L.length ? "Alla " + n + " punkter är klara." : n + " av " + L.length + " klara"; }
      L.forEach(function (li, i) {
        var l = el("label"), c = el("input"), s = el("span"); c.type = "checkbox"; c.checked = !!(store.bock && store.bock[bas + i]); while (li.firstChild) s.appendChild(li.firstChild);
        l.appendChild(c); l.appendChild(s); li.appendChild(l);
        c.addEventListener("change", function () { store = SPARA ? las() : store; if (c.checked) store.bock[bas + i] = 1; else delete store.bock[bas + i]; spara(); upp(); });
      });
      ul.classList.add("levande"); ul.parentNode.insertBefore(rad, ul.nextSibling); upp();
    });
  }

  /* ---------- Figurer: klick visar stort. Skärmdumpar: <figure class="fig" data-skarmdump="…png" data-alt="…" hidden> visas när filen finns. ---------- */
  function figurer(bara) {
    if (!window.HTMLDialogElement) return; var dlg = null;
    function visa(i) {
      if (!dlg) { dlg = el("dialog", "figstor"); dlg.innerHTML = '<button type="button">Stäng</button><img alt="">'; document.body.appendChild(dlg); dlg.addEventListener("click", function () { dlg.close(); }); }
      var s = dlg.querySelector("img"); s.src = i.src; s.alt = i.alt; if (i.hasAttribute("data-mork")) s.setAttribute("data-mork", i.getAttribute("data-mork")); else s.removeAttribute("data-mork"); dlg.setAttribute("aria-label", "Förstorad figur"); dlg.showModal();
    }
    (bara ? [bara] : alla("figure.fig img")).forEach(function (i) {
      i.tabIndex = 0; i.setAttribute("role", "button"); i.setAttribute("aria-label", i.alt + " Tryck för att förstora.");
      i.addEventListener("click", function () { visa(i); }); i.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); visa(i); } });
    });
  }
  function skarmdumpar() {
    alla("figure[data-skarmdump]").forEach(function (f) { var i = new Image(); i.alt = f.getAttribute("data-alt") || ""; i.onload = function () { f.insertBefore(i, f.firstChild); f.hidden = false; figurer(i); }; i.src = f.getAttribute("data-skarmdump"); });
  }

  /* ---------- Lärarlänkar i sidfoten: syns lokalt eller med ?larare i adressen ---------- */
  function larare() {
    var ja = location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    try { if (/[?&]larare\b/.test(location.search)) sessionStorage.setItem("kurs:larare", "1"); if (sessionStorage.getItem("kurs:larare") === "1") ja = true; } catch (e) {}
    var f = document.querySelector(".site-foot"); if (!ja || !f) return;
    [["settings.html", "Inställningar"], ["canvas_lankar.html", "Länkar till Canvas"]].forEach(function (x) { f.appendChild(document.createTextNode(" · ")); var a = el("a", null, x[1]); a.href = BASE + x[0]; f.appendChild(a); });
  }

  /* ---------- Två kurser på samma webbplats ---------- */
  function kursstart() { var k = KURS && config.kurser && config.kurser[KURS]; return BASE + ((k && k.start) || "index.html"); }
  function kurslage() {
    if (window.KURS_VAL === undefined || !config.kurser) return;
    var top = document.querySelector(".site-top .wrap"), brand = top && top.querySelector(".brand"), k = config.kurser[KURS], ing = BASE + (config.kurser_ingang || "index.html");
    if (window.KURS_INGANG) { alla("[data-kursport]").forEach(function (p) { p.classList.toggle("senast", p.getAttribute("data-kursport") === KURS); }); return; }
    if (!k || !brand) return;
    brand.href = kursstart(); var n = el("nav", "kursval"), a = el("a", "kursaktiv", k.kort + " " + k.kod), b = el("a", "bytkurs", "Byt kurs"); n.setAttribute("aria-label", "Vald kurs"); a.href = kursstart(); b.href = ing; n.appendChild(a); n.appendChild(b); brand.insertAdjacentElement("afterend", n);
    alla('.huvudmeny a[data-hem]').forEach(function (x) { x.href = kursstart(); });
  }

  /* ---------- Start ---------- */
  function hamta(fil, js, namn) {
    return fetch(BASE + fil, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
      if (d) return d;
      return new Promise(function (klar) { var s = el("script"); s.src = BASE + js; s.onload = s.onerror = function () { klar(window[namn] || null); }; document.head.appendChild(s); });
    });
  }
  function init() {
    store = las(); meny(); agenter(); baddaIn(); figurer(); skarmdumpar(); larare();
    Promise.all([hamta("config.json", "data/config.js", "KURS_CONFIG"), hamta("data/modules.json", "data/modules.js", "KURS_MODULES")]).then(function (r) {
      config = r[0] || {}; data = r[1] || {}; SPARA = !(config.progression && config.progression.spara === false);
      if (!SPARA) { glomAllt(); store = tomt(); }
      if (window.KURS_PROGRESS && quizmoduler().length) window.KURS_PROGRESS.setCount(quizmoduler().length);
      flyttaGammalNyckel(); stada(); besok();
      stegrad(); lankar(); filmer(); datum(); kurslage(); checklistor(); quizknapp(); uppdatera();
      if (arStart() && window.KURS_PROGRESS && /^#[\w-]{1,12}$/.test(location.hash) && !document.getElementById(location.hash.slice(1))) { var s = window.KURS_PROGRESS.decode(location.hash.slice(1), quizmoduler().length); if (s) { anvandTillstand(s); uppdatera(); try { history.replaceState(null, "", location.pathname); } catch (e) {} } }
      function om() { if (SPARA) { store = las(); if (window.KURS_MINNE && window.KURS_MINNE.behovs) spara(); } uppdatera(); }
      document.addEventListener("kurs:quizdone", om); window.addEventListener("pageshow", function (e) { if (e.persisted) om(); }); window.addEventListener("focus", om);
      document.documentElement.setAttribute("data-klar", "");
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
