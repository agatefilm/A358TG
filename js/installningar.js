/* Lärarens sidor: settings.html (fyll i och ladda ner config) och canvas_lankar.html (kopiera länkar).
   Inget skickas någonstans. Spara skriver i mappen som läraren väljer. Går det inte laddas filerna ner. */
(function () {
  "use strict";
  var C, D = window.KURS_MODULES || { block: [], moduler: [], avsnitt: [] };
  function id(x) { return document.getElementById(x); }
  function el(t, a, x) { var e = document.createElement(t); Object.keys(a || {}).forEach(function (k) { if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); }); if (x != null) e.textContent = x; return e; }
  function hamta(o, p) { return p.split(".").reduce(function (x, k) { return x == null ? undefined : x[k]; }, o); }
  function satt(o, p, v) { var d = p.split("."), s = d.pop(); d.forEach(function (k) { o = o[k] = o[k] || {}; }); o[s] = v; }
  function https(v) { return !v || /^https:\/\/\S+$/i.test(v); }
  function sag(t) { id("status").textContent = t; }
  function kopiera(t, klar) {
    function reserv() { var a = el("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); klar(); } catch (e) { sag("Det gick inte att kopiera."); } a.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(klar, reserv); else reserv();
  }
  function ladda(namn, t, typ) { var a = el("a", { download: namn }); a.href = URL.createObjectURL(new Blob([t], { type: typ })); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function td(tr, b, namn) { var c = el("td"); if (typeof b === "string") c.textContent = b; else c.appendChild(b); tr.appendChild(c); return c; }
  function film(v) { v = (v || "").trim(); var m = /<iframe[^>]*\ssrc\s*=\s*["']([^"']*)["']/i.exec(v), t = /<iframe[^>]*\stitle\s*=\s*["']([^"']*)["']/i.exec(v); return { url: (m ? m[1] : v).replace(/&amp;/g, "&"), titel: t ? t[1] : "" }; }

  /* ---------- settings.html ---------- */
  function canvasrad(k, e, u) {
    var tr = el("tr"), n = el("input", { type: "text", "class": "c-nyckel", "aria-label": "Nyckel" }), t = el("input", { type: "text", "class": "c-text", "aria-label": "Vad det är" }), a = el("input", { type: "url", "class": "c-url", "aria-label": "Adress till " + (e || k || "ny länk"), placeholder: "https://hb.instructure.com/courses/…" }), b = el("button", { type: "button", "class": "btn secondary small" }, "Ta bort");
    n.value = k; t.value = e; a.value = u; b.addEventListener("click", function () { tr.remove(); visa(); }); [n, t, a, b].forEach(function (x) { td(tr, x); }); document.querySelector("#canvastabell tbody").appendChild(tr);
  }
  function fyll() {
    document.querySelectorAll("[data-path]").forEach(function (i) { var v = hamta(C, i.getAttribute("data-path")); if (i.type === "checkbox") i.checked = !!v; else i.value = v == null ? "" : v; });
    kurser(); ["canvastabell", "filmtabell", "datumtabell"].forEach(function (t) { document.querySelector("#" + t + " tbody").textContent = ""; });
    Object.keys(C.canvas || {}).forEach(function (k) { canvasrad(k, (C.canvas_etiketter || {})[k] || "", C.canvas[k]); });
    var nycklar = D.moduler.map(function (m) { return ["modul-" + m.num, "Modul " + m.num + " · " + m.titel]; }); Object.keys(C.hb_play || {}).forEach(function (k) { if (!nycklar.some(function (n) { return n[0] === k; })) nycklar[k === "valkommen" ? "unshift" : "push"]([k, k === "valkommen" ? "Välkomstfilmen på startsidan" : k]); });
    nycklar.forEach(function (n) {
      var p = (C.hb_play || {})[n[0]] || {}, tr = el("tr", { "data-film": n[0] }), a = el("textarea", { rows: 2, "aria-label": "Film för " + n[1] }), t = el("input", { type: "text", "aria-label": "Titel för " + n[1] }), s = el("span", { "class": "status" });
      a.value = p.url || ""; t.value = p.titel || ""; function upp() { var f = film(a.value); if (f.titel && !t.value) t.value = f.titel; s.textContent = !a.value.trim() ? "saknas" : https(f.url) ? "finns" : "måste börja med https"; s.className = "status " + (a.value.trim() && https(f.url) ? "ok" : "saknas"); if (a.value.trim() && https(f.url)) { s.appendChild(document.createTextNode(" · ")); s.appendChild(el("a", { href: f.url, target: "_blank", rel: "noopener", "aria-label": "Titta på filmen för " + n[1] }, "titta")); } }
      a.addEventListener("input", upp); tr.appendChild(el("th", { scope: "row" }, n[1])); td(tr, a); td(tr, t); td(tr, s); document.querySelector("#filmtabell tbody").appendChild(tr); upp();
    });
    ((C.datum || {}).steg || []).forEach(function (s, i) {
      var tr = el("tr", { "data-steg": i }), d = el("input", { type: "datetime-local", "aria-label": "Dag och tid för " + s.text }); d.value = (s.nar || "").slice(0, 16); tr.appendChild(el("th", { scope: "row" }, s.text)); td(tr, d); td(tr, s.typ === "deadline" ? "sista dag" : "tillfälle"); document.querySelector("#datumtabell tbody").appendChild(tr);
    });
    visa();
  }
  /* Två kurser på samma webbplats: egna adresser per kurs. Tomt fält betyder att den gemensamma adressen gäller. */
  function kurser() {
    var h = id("kurscanvas"); h.textContent = ""; (D.tva_kurser || []).forEach(function (kid) {
      var k = (C.kurser || {})[kid]; if (!k) return; var d = el("details"), w = el("div", { "class": "tablewrap" }), t = el("table", { "class": "data" }), b = el("tbody"); d.appendChild(el("summary", null, "Egna adresser för " + (k.kort || kid))); t.appendChild(el("caption", null, "Tomt fält: den gemensamma adressen ovanför används"));
      [["kronox", "Schema i KronoX"]].concat(Object.keys(C.canvas || {}).map(function (n) { return [n, (C.canvas_etiketter || {})[n] || n]; })).forEach(function (r) { var tr = el("tr"), i = el("input", { type: "url", "class": "k-url", "data-kurs-id": kid, "data-nyckel": r[0], "aria-label": r[1] + " för " + (k.kort || kid) }); i.value = (r[0] === "kronox" ? k.kronox : (k.canvas || {})[r[0]]) || ""; tr.appendChild(el("th", { scope: "row" }, r[1])); td(tr, i); b.appendChild(tr); });
      t.appendChild(b); w.appendChild(t); d.appendChild(w); h.appendChild(d);
    });
  }
  function las() {
    document.querySelectorAll("[data-path]").forEach(function (i) { satt(C, i.getAttribute("data-path"), i.type === "checkbox" ? i.checked : i.type === "number" ? (i.value === "" ? "" : +i.value) : i.value.trim()); });
    var c = {}, e = {}; document.querySelectorAll("#canvastabell tbody tr").forEach(function (tr) { var k = tr.querySelector(".c-nyckel").value.trim().toLowerCase().replace(/å|ä/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9_]/g, "_"); if (!k) return; c[k] = tr.querySelector(".c-url").value.trim(); var t = tr.querySelector(".c-text").value.trim(); if (t) e[k] = t; }); C.canvas = c; C.canvas_etiketter = e;
    document.querySelectorAll(".k-url").forEach(function (i) { var k = C.kurser[i.getAttribute("data-kurs-id")], n = i.getAttribute("data-nyckel"), v = i.value.trim(); if (n === "kronox") { k.kronox = v; return; } k.canvas = k.canvas || {}; if (v) k.canvas[n] = v; else delete k.canvas[n]; });
    C.hb_play = C.hb_play || {}; document.querySelectorAll("#filmtabell tbody tr").forEach(function (tr) { var g = C.hb_play[tr.getAttribute("data-film")] || {}; g.url = film(tr.querySelector("textarea").value).url; g.titel = tr.querySelector("input").value.trim(); C.hb_play[tr.getAttribute("data-film")] = g; });
    document.querySelectorAll("#datumtabell tbody tr").forEach(function (tr) { C.datum.steg[+tr.getAttribute("data-steg")].nar = tr.querySelector("input").value; });
  }
  function giltig() { var fel = 0; document.querySelectorAll("[data-url], .c-url, .k-url, #filmtabell textarea").forEach(function (i) { var ok = https(i.tagName === "TEXTAREA" ? film(i.value).url : i.value.trim()) && !(/\/edit\/?$/.test(i.value)); i.classList.toggle("fel", !ok); i.setAttribute("aria-invalid", !ok); if (!ok) fel++; }); return fel; }
  function visa() {
    las(); var fel = giltig(), tomma = Object.keys(C.canvas).filter(function (k) { return !C.canvas[k]; }).length, l = id("lage"); id("visning").textContent = JSON.stringify(C, null, 2);
    l.hidden = false; l.className = "notebox " + (fel ? "warn" : tomma || !C.kurs.bas_url ? "info" : "ok");
    l.textContent = fel ? fel + (fel === 1 ? " adress behöver" : " adresser behöver") + " rättas. De ska börja med https och inte sluta med /edit." : (C.kurs.bas_url ? "" : "Webbplatsens adress saknas. ") + (tomma ? tomma + (tomma === 1 ? " Canvaslänk är tom." : " Canvaslänkar är tomma.") : "Alla Canvaslänkar är ifyllda.");
    return fel;
  }
  function installningar() {
    C = JSON.parse(JSON.stringify(window.KURS_CONFIG)); fyll();
    id("cfgform").addEventListener("input", function () { visa(); sag("Inte sparat än."); });
    id("nycanvas").addEventListener("click", function () { canvasrad("", "", ""); });
    id("cfgfile").addEventListener("change", function (ev) { var f = ev.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { C = JSON.parse(String(r.result).replace(/^\uFEFF/, "")); fyll(); sag("Läste in " + f.name + "."); } catch (e) { sag("Filen gick inte att läsa: " + e.message); } }; r.readAsText(f); });
    function om(gor) { return function () { if (visa()) sag("Rätta de rödmarkerade adresserna först."); else gor(); }; }
    /* Skriver båda filerna på rätt plats. Finns i Chrome och Edge. */
    var bs = id("spara"); if (!window.showDirectoryPicker) bs.hidden = true;
    bs.addEventListener("click", om(function () {
      function skriv(m, namn, t) { return m.getFileHandle(namn, { create: true }).then(function (f) { return f.createWritable(); }).then(function (w) { return w.write(t).then(function () { return w.close(); }); }); }
      function sajt(m) { return m.getFileHandle("config.json").then(function () { return m; }, function () { return m.getDirectoryHandle("Webbsida").then(function (u) { return u.getFileHandle("config.json").then(function () { return u; }); }); }); }
      var json = JSON.stringify(C, null, 2) + "\n", js = "window.KURS_CONFIG=" + JSON.stringify(C) + ";\n", kod = window.KURS_CONFIG.kurs.kod;
      window.showDirectoryPicker({ id: "kurswebb", mode: "readwrite" }).then(function (m) {
        return sajt(m).catch(function () { throw new Error("Det där är inte kursens mapp. Välj mappen Webbsida."); }).then(function (w) {
          return w.getFileHandle("config.json").then(function (f) { return f.getFile(); }).then(function (f) { return f.text(); }).then(function (t) {
            var g = ""; try { g = JSON.parse(t.replace(/^\uFEFF/, "")).kurs.kod; } catch (e) { }
            if (g && kod && g !== kod) throw new Error("Mappen hör till " + g + ", inte " + kod + ". Inget är sparat.");
            return w.getDirectoryHandle("data");
          }).then(function (d) { return skriv(w, "config.json", json).then(function () { return skriv(d, "config.js", js); }); });
        });
      }).then(function () { sag("Sparat. Tryck F5 på kurssidan."); }).catch(function (e) { sag(e && e.name === "AbortError" ? "Inget är sparat." : (e && e.message) || "Det gick inte att spara. Ladda ner filerna i stället."); });
    }));
    id("ladda").addEventListener("click", om(function () { ladda("config.json", JSON.stringify(C, null, 2) + "\n", "application/json"); sag("Lägg config.json i mappen Webbsida. Ladda sedan ner config.js."); }));
    id("laddajs").addEventListener("click", om(function () { ladda("config.js", "window.KURS_CONFIG=" + JSON.stringify(C) + ";\n", "text/javascript"); sag("Lägg config.js i mappen Webbsida/data."); }));
    id("kopiera").addEventListener("click", om(function () { kopiera(JSON.stringify(C, null, 2), function () { sag("Kopierat."); }); }));
  }

  /* ---------- canvas_lankar.html ---------- */
  function lankar() {
    C = window.KURS_CONFIG; var bas = (C.kurs.bas_url || "").trim(), b = bas || location.href.replace(/[^/]*([?#].*)?$/, ""); if (!/\/$/.test(b)) b += "/";
    id("bas").textContent = bas ? "Länkarna bygger på " + b : "Webbplatsens adress är inte ifylld. Länkarna nedan pekar på den kopia du tittar på nu, och fungerar inte i Canvas. Fyll i adressen på Inställningar.";
    var L = [["Kursstart", "index.html"]];
    D.moduler.forEach(function (m) { L.push(["Modul " + m.num + " · " + m.titel, m.block + "/" + m.slug + "/" + m.sidor[0].fil]); });
    (D.avsnitt || []).forEach(function (a) { a.sidor.forEach(function (s) { L.push([a.etikett + ": " + (s.namn || s.titel), a.id + "/" + s.fil]); }); });
    (D.meny || []).forEach(function (m) { if (!L.some(function (x) { return x[1] === m.sida; })) L.push([m.text, m.sida]); });
    if (window.KURS_CONFIG.datum && L.length) L.push(["Datum", "datum.html"]);
    L.forEach(function (x) {
      var u = b + x[1], tr = el("tr"), c = el("div"); tr.appendChild(el("th", { scope: "row" }, x[0])); var a = el("a", { href: u, target: "_blank", rel: "noopener" }, u); td(tr, a);
      [["Adress", u], ["Kod", '<p><a href="' + u + '" target="_blank" rel="noopener">' + x[0] + "</a></p>"]].forEach(function (k) { var kn = el("button", { type: "button", "class": "btn secondary small", "aria-label": "Kopiera " + k[0].toLowerCase() + " till " + x[0] }, k[0]); kn.addEventListener("click", function () { kopiera(k[1], function () { sag("Kopierat: " + x[0]); }); }); c.appendChild(kn); c.appendChild(document.createTextNode(" ")); }); td(tr, c); document.querySelector("#lankar tbody").appendChild(tr);
    });
    Object.keys(C.canvas || {}).forEach(function (k) { var tr = el("tr"); tr.appendChild(el("th", { scope: "row" }, (C.canvas_etiketter || {})[k] || k)); td(tr, el("code", null, k)); td(tr, C.canvas[k] ? el("a", { href: C.canvas[k], target: "_blank", rel: "noopener" }, "Öppna") : "saknas"); document.querySelector("#till tbody").appendChild(tr); });
    if (C.canvas_villkor) { id("villkor").hidden = false; id("villkor").querySelector("p").textContent = C.canvas_villkor; }
    var t = L.map(function (x) { return x[0] + ": " + b + x[1]; }).join("\n") + "\n";
    id("kopieraalla").addEventListener("click", function () { kopiera(t, function () { sag("Hela listan är kopierad."); }); }); id("laddalista").addEventListener("click", function () { ladda("canvas_lankar.txt", t, "text/plain;charset=utf-8"); });
  }

  function start() { if (id("cfgform")) installningar(); else if (id("lankar")) lankar(); }
  /* config.json är den senaste. data/config.js används när sidan öppnas från disk. */
  function reserv() { var s = el("script", { src: "data/config.js" }); s.onload = start; s.onerror = function () { sag("data/config.js saknas. Kör node verktyg/bygg.js."); }; document.head.appendChild(s); }
  fetch("config.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (c) { window.KURS_CONFIG = c; start(); }).catch(reserv);
})();
