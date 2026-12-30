/* ovningar.js · gemensam guide för stegvisa övningar
   En övning består av delar (till exempel Testa dig själv, Från noll, Utmaning)
   och varje del av små uppgifter. Allt innehåll ligger som JSON på sidan:
     <div class="ov" data-ov="programkoll"><script type="application/json">{…}</script></div>
   Komponenter registreras med OV.komponent(namn, fabrik), extra uppgiftstyper med
   OV.uppgiftstyp(namn, funktion), se labb.js. Inget sparas och
   inget skickas. Fungerar utan server (file://). Dataformat: se README.md.

   Allt som hör till en uppgift ligger i ett och samma kort, uppifrån och ned:
     1 frågan   2 verktyget (scen)   3 svaret   4 raden med knappen och återkopplingen
   Det finns bara en huvudknapp, och den sitter alltid på samma plats. Den kontrollerar först
   och går vidare när svaret är rätt. En komponent eller uppgiftstyp som behöver kontrolleras
   anropar ctx.kontroll("Kontrollera", funktion) och gör aldrig en egen kontrollknapp.
   Verktyg som rättar medan man arbetar registreras med { sida: true }. Då står frågan bredvid
   verktyget när det finns plats, så att den syns hela tiden. */
(function () {
  "use strict";
  var K = {}, VAL = {}, TYP = {}; // K = komponenter (scenen bredvid), TYP = extra uppgiftstyper (sortera, ordna …)
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else if (v !== null && v !== false && v !== undefined) n.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function tom(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }

  /* ---------- Guiden: delar, uppgifter, ledtrådar och återkoppling ---------- */
  function guide(host, data, fabrik, sida) {
    var del = null, nr = 0, klar = false, fel = 0, visad = 0, resultat = [], overtygad = [], bytt = false, prov = null, klartid = 0;
    var delval = el("div", { "class": "ov-delar", role: "group", "aria-label": "Välj del", hidden: data.delar.length < 2 });
    var prick = el("div", { "class": "ov-prickar", "aria-hidden": "true" });
    var rakn = el("p", { "class": "ov-rakn" });
    var rubrik = el("h3", { "class": "ov-rubrik", tabindex: "-1" });
    var text = el("div", { "class": "ov-text" });
    var val = el("div", { "class": "ov-val" });
    var tips = el("div", { "class": "ov-tips", "aria-live": "polite" });
    var fb = el("div", { "class": "ov-fb", role: "status", "aria-live": "polite" });
    var bTips = el("button", { type: "button", "class": "ov-lank", text: "Ledtråd", onclick: ledtrad });
    var bOm = el("button", { type: "button", "class": "ov-lank", text: "Börja om", onclick: function () { starta(nr, true); } });
    var bHopp = el("button", { type: "button", "class": "ov-lank", text: "Hoppa över", onclick: function () { resultat[nr] = resultat[nr] || "hopp"; vidare(); } });
    /* En enda huvudknapp: kontrollera först, gå vidare sedan. Pausen hindrar att ett dubbelklick hoppar över förklaringen */
    var bGor = el("button", { type: "button", "class": "ov-btn ov-gor", onclick: function () { if (klar) { if (Date.now() - klartid > 350) vidare(); } else if (prov) prov(); } });
    var huvud = el("div", { "class": "ov-huvud" }, [el("div", { "class": "ov-steg" }, [prick, rakn]), rubrik, text]);
    var fot = el("div", { "class": "ov-fot" }, [bGor, fb, el("div", { "class": "ov-lankar" }, [bTips, bOm, bHopp]), tips]);
    var scen = el("div", { "class": "ov-scen" });
    var spalt = el("div", { "class": "ov-spalt" }, [huvud, scen, val, fot]);
    var panel = el("div", { "class": "ov-uppgift" }, [spalt]);
    var slut = el("div", { "class": "ov-uppgift ov-slut", hidden: true, tabindex: "-1" });
    host.appendChild(delval); host.appendChild(panel); host.appendChild(slut);

    /* Bredvid eller under? Frågan står bredvid verktyget bara när båda får plats */
    if (data.layout === "under") sida = false; if (data.layout === "sida") sida = true;
    function placera() {
      var bred = !!(fabrik && sida && host.clientWidth >= 820); if (bred === panel.classList.contains("sida")) return;
      panel.classList.toggle("sida", bred); if (bred) panel.appendChild(scen); else spalt.insertBefore(scen, val);
    }
    if (window.ResizeObserver) new ResizeObserver(placera).observe(host); else window.addEventListener("resize", placera);

    var ctx = {
      host: host, scen: scen, data: data, el: el, tom: tom,
      uppgift: function () { return del.uppgifter[nr]; },
      del: function () { return del; },
      klar: function () { return klar; },
      kontroll: function (namn, fn) { prov = fn; prov.namn = namn || "Kontrollera"; knapp(); },
      ok: function (msg) { if (klar) return; klar = true; klartid = Date.now(); if (!resultat[nr]) resultat[nr] = fel || visad ? "med" : "ratt"; visaFb("ok", "Rätt.", (msg || "").replace(/^Rätt\.\s*/, "")); bTips.hidden = bHopp.hidden = true; if (komp && komp.klar) komp.klar(del.uppgifter[nr]); knapp(); if (prov && document.activeElement && document.activeElement.tagName === "INPUT" && spalt.contains(document.activeElement)) bGor.focus({ preventScroll: true }); },
      fel: function (msg) { if (klar) return; fel++; visaFb("fel", "Inte ännu.", msg); if (del.diagnos && fel >= 1 && !del.uppgifter[nr].a) bHopp.hidden = false; },
      info: function (msg) { if (!klar) visaFb("info", "", msg); },
      rensa: function () { if (!klar) visaFb("", "", ""); }
    };
    var komp = fabrik ? fabrik(ctx) : null;
    if (!komp) scen.hidden = true;

    function visaFb(typ, ord, msg) {
      fb.className = "ov-fb" + (typ ? " visa " + typ : ""); fot.className = "ov-fot" + (typ ? " " + typ : ""); fb.innerHTML = (ord ? "<strong>" + ord + "</strong> " : "") + (msg || "");
      if (typ) requestAnimationFrame(function () { var m = fot.getBoundingClientRect(); if (m.height && (m.bottom > window.innerHeight || m.top < 60) && fot.scrollIntoView) fot.scrollIntoView({ block: "nearest", behavior: window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });
    }
    function knapp() {
      bGor.hidden = !klar && !prov; bGor.classList.toggle("vidare", klar);
      bGor.textContent = !klar ? (prov ? prov.namn : "") : nr < del.uppgifter.length - 1 ? "Nästa uppgift →" : del.diagnos ? "Se resultatet →" : "Avsluta →";
    }

    data.delar.forEach(function (d) {
      delval.appendChild(el("button", { type: "button", "aria-pressed": "false", onclick: function () { valjDel(d, true); } }, [el("strong", { text: d.namn }), el("span", { text: d.info || "" })]));
    });
    function valjDel(d, fokus) {
      del = d; resultat = []; overtygad = []; bytt = true;
      Array.prototype.forEach.call(delval.children, function (b, i) { b.setAttribute("aria-pressed", String(data.delar[i] === d)); });
      panel.hidden = false; panel.classList.remove("avslutad"); slut.hidden = true; if (komp) scen.hidden = false;
      starta(0, fokus);
    }
    function starta(i, fokus) {
      var omstart = i === nr && !bytt; nr = i; klar = false; fel = 0; visad = 0; bytt = false; prov = null;
      var u = del.uppgifter[nr];
      tom(prick); del.uppgifter.forEach(function (_, k) { prick.appendChild(el("span", { "class": k < nr ? "gjord" : k === nr ? "nu" : "" })); });
      rakn.textContent = del.namn + " · " + (nr + 1) + " av " + del.uppgifter.length;
      rubrik.textContent = u.titel; text.innerHTML = u.text || "";
      visaFb("", "", ""); tom(tips); tom(val); val.hidden = false;
      bTips.hidden = !!del.diagnos || !(u.tips && u.tips.length); bTips.textContent = "Ledtråd"; bTips.disabled = false;
      bHopp.hidden = false;
      var extra = Object.keys(TYP).filter(function (k) { return u[k] !== undefined; });
      bOm.hidden = !!(u.a || u.bygg || u.skriv || extra.length) || !komp;
      if (u.a) flerval(u);
      if (u.bygg) byggsvar(u);
      if (u.skriv) skrivdel(u);
      extra.forEach(function (k) { TYP[k](ctx, u[k], u, val); });
      if (komp && komp.start) komp.start(u, omstart, nr, del);
      if (u.las) { klar = true; resultat[nr] = "ratt"; bOm.hidden = true; bHopp.hidden = true; }
      val.hidden = !val.firstChild; knapp();
      if (fokus) rubrik.focus();
    }
    function vidare() { if (komp && komp.lamna) komp.lamna(del.uppgifter[nr], klar); if (nr < del.uppgifter.length - 1) starta(nr + 1, true); else avsluta(); }
    function ledtrad() {
      var t = del.uppgifter[nr].tips || []; if (visad >= t.length) return;
      tips.appendChild(el("p", { html: "<strong>" + (t.length > 1 && visad === t.length - 1 ? "Så gör du:" : "Ledtråd:") + "</strong> " + t[visad] }));
      visad++; if (visad >= t.length) bTips.disabled = true; else if (visad === t.length - 1) bTips.textContent = "Visa hur";
    }

    /* Flerval: varje fel får sin förklaring, och rätt svar går alltid att se */
    function flerval(u) {
      var valt = -1, tro = "", fragar = !!u.saker, rad = null;
      function svara(i) {
        var o = u.a[i], k = knappar[i]; k.setAttribute("aria-pressed", "true");
        if (o.ok) { k.classList.add("ok"); ctx.ok(o.f); if (tro === "gissar" && !fel) visaFb("ok", "Du gissade rätt.", "Läs ändå varför. " + o.f.replace(/^Rätt\.\s*/, "")); if (komp && komp.svarat) komp.svarat(u, o); }
        else {
          k.classList.add("fel"); k.disabled = true; ctx.fel((tro === "helt" && !fel ? "Du var helt säker, så det här är värt att läsa två gånger. " : "") + o.f); if (tro === "helt" && fel === 1) overtygad.push(u.titel);
          if (knappar.filter(function (b) { return b.disabled; }).length === 1) val.appendChild(visaRatt);
        }
      }
      var knappar = u.a.map(function (o, i) {
        return el("button", { type: "button", "class": "ov-alt", "aria-pressed": "false", html: o.t, onclick: function () {
          if (klar) return;
          if (!fragar) { svara(i); return; }
          valt = i; knappar.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === i)); }); rad.hidden = false;
        } });
      });
      var visaRatt = el("button", { type: "button", "class": "ov-lank", text: "Visa rätt svar", onclick: function () {
        visad++; u.a.forEach(function (o, i) { if (o.ok) { knappar[i].classList.add("ok"); knappar[i].setAttribute("aria-pressed", "true"); ctx.ok(o.f); visaFb("info", "Så här är det.", o.f.replace(/^Rätt\.\s*/, "")); } });
        visaRatt.remove(); if (komp && komp.svarat) komp.svarat(u, null);
      } });
      knappar.forEach(function (b) { val.appendChild(b); });
      /* "saker": true. Frågan kommer när ett svar är valt, och svaret på den lämnar in. */
      if (fragar) {
        rad = el("div", { "class": "ov-saker", role: "group", "aria-label": "Hur säker är du?", hidden: true }, [el("strong", { text: "Hur säker är du?" })].concat([["gissar", "Jag gissar"], ["ganska", "Ganska säker"], ["helt", "Helt säker"]].map(function (x) {
          return el("button", { type: "button", "class": "ov-btn sek", text: x[1], onclick: function () { tro = x[0]; fragar = false; rad.remove(); svara(valt); if (!klar) rubrik.focus({ preventScroll: true }); } });
        })));
        val.appendChild(el("div", { role: "status" }, [rad]));
      }
    }

    /* Bygga ett svar av delar: välj en formulering per del, varje val förklaras */
    function byggsvar(u) {
      var valda = u.bygg.map(function () { return null; }), rutor = [], id = "ov-b" + Math.random().toString(36).slice(2, 8);
      u.bygg.forEach(function (b, i) {
        var fs = el("fieldset", { "class": "ov-bygg" }, [el("legend", { text: b.etikett })]);
        b.a.forEach(function (o, k) { fs.appendChild(el("label", {}, [el("input", { type: "radio", name: id + i, onchange: function () { valda[i] = k; not.className = "ov-bnot"; not.textContent = ""; } }), el("span", { html: o.t })])); });
        var not = el("p", { "class": "ov-bnot" }); fs.appendChild(not); rutor.push(not); val.appendChild(fs);
      });
      ctx.kontroll("Kontrollera", function () {
        if (valda.indexOf(null) >= 0) { ctx.info("Välj en formulering i varje del först."); return; }
        var bra = 0; u.bygg.forEach(function (b, i) { var o = b.a[valda[i]]; if (o.ok) bra++; rutor[i].className = "ov-bnot visa " + (o.ok ? "ok" : "fel"); rutor[i].textContent = (o.ok ? "✓ " : "✗ ") + o.f; });
        if (bra === u.bygg.length) { val.appendChild(el("div", { "class": "ov-exempel", html: "<strong>Din slutsats</strong><p>" + u.bygg.map(function (b, i) { return b.a[valda[i]].t; }).join(" ") + "</p>" })); ctx.ok(u.klart); }
        else ctx.fel(bra + " av " + u.bygg.length + " delar håller. Läs förklaringen under varje del och ändra.");
      });
    }

    /* Skriva själv: ingen automatisk poäng, i stället kriterier och exempelsvar */
    function skrivdel(u) {
      var s = u.skriv, id = "ov-s" + Math.random().toString(36).slice(2, 8), krav = s.minst || 80;
      var ta = el("textarea", { id: id, rows: s.rader || 6, placeholder: s.platshallare || "" });
      var status = el("span", { "class": "ov-liten", role: "status" });
      ctx.kontroll("Jämför med exempelsvar", function () {
        if (ta.value.trim().length < krav) { ctx.info("Skriv minst ett par meningar först. Då ser du skillnaden mellan din text och exemplet."); ta.focus(); return; }
        lista.hidden = false; ctx.ok(""); visaFb("info", "Granska din egen text.", "Den rättas inte automatiskt. Kryssa bara i det du kan peka på.");
      });
      var kop = el("button", { type: "button", "class": "ov-lank", text: "Kopiera min text", onclick: function () {
        var t = ta.value; function ja() { status.textContent = " Kopierad."; } function nej() { ta.select(); status.textContent = " Markerad. Tryck Ctrl+C."; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ja, nej); else nej();
      } });
      var lista = el("div", { "class": "ov-granska", hidden: true }, [el("p", { html: "<strong>Finns det här i din text?</strong>" })].concat(s.kriterier.map(function (k, i) {
        return el("label", {}, [el("input", { type: "checkbox" }), el("span", { html: k })]);
      })).concat([el("div", { "class": "ov-exempel", html: "<strong>Exempelsvar</strong><p>" + s.exempel + "</p>" }), el("p", { "class": "ov-liten", text: "Exempelsvaret är ett av flera möjliga. Din text kan vara lika bra med andra ord." })]));
      val.appendChild(el("label", { "for": id, text: s.etikett || "Din text" })); val.appendChild(ta);
      val.appendChild(el("div", { "class": "ov-nav" }, [kop, status])); val.appendChild(lista);
    }

    function avsluta() {
      var n = del.uppgifter.length, r = resultat.filter(function (x) { return x === "ratt"; }).length, i = data.delar.indexOf(del), hem = null, html;
      tom(slut); if (komp && data.behallScen) panel.classList.add("avslutad"); else panel.hidden = true; slut.hidden = false;
      if (del.diagnos) {
        var alla = r === n;
        html = "<h3 class='ov-rubrik'>" + (alla ? "Du klarade alla " + n + " direkt" : "Du klarade " + r + " av " + n + " direkt") + "</h3><p>" + (alla ? del.klarat : del.traning) + "</p>";
        if (!alla) { var lista = del.uppgifter.filter(function (_, k) { return resultat[k] !== "ratt"; }).map(function (u) { return "<li>" + u.titel + "</li>"; }).join(""); html += "<p>Det här behöver du träna på:</p><ul>" + lista + "</ul>"; }
        hem = data.delar.filter(function (d) { return d.id === (alla ? del.tillOm : del.tillAnnars); })[0];
      } else {
        html = "<h3 class='ov-rubrik'>" + (del.slutrubrik || "Klart") + "</h3>" + (del.slut || "");
        hem = data.delar[i + 1];
      }
      if (overtygad.length) html += "<p><strong>Du var helt säker men svarade fel på:</strong> " + overtygad.join(", ") + ". Svara på det igen om en vecka. Sådana fel kommer gärna tillbaka.</p>";
      slut.innerHTML = html;
      var nav = el("div", { "class": "ov-nav" });
      if (hem) nav.appendChild(el("button", { type: "button", "class": "ov-btn", text: "Gå till " + hem.namn + " →", onclick: function () { valjDel(hem, true); } }));
      nav.appendChild(el("button", { type: "button", "class": "ov-btn sek", text: "Gör om " + del.namn, onclick: function () { valjDel(del, true); } }));
      slut.appendChild(nav); slut.focus();
    }
    placera(); valjDel(data.delar[0], false);
    ctx.valjDel = valjDel; host.ovCtx = ctx;
    return ctx;
  }

  function starta() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-ov]"), function (h) {
      if (h.getAttribute("data-klar")) return; h.setAttribute("data-klar", "1");
      var s = h.querySelector('script[type="application/json"]'), d;
      try { d = JSON.parse(s.textContent); } catch (e) { h.appendChild(el("p", { text: "Övningens innehåll kunde inte läsas (fel i JSON)." })); return; }
      Array.prototype.forEach.call(h.querySelectorAll("noscript,.ov-utan"), function (n) { n.remove(); });
      var typ = h.getAttribute("data-ov"); guide(h, d, K[typ], (VAL[typ] || {}).sida);
    });
  }
  /* Behåll tangentbordsfokus när en komponent ritas om: hitta samma knapp igen */
  function fokusvakt(scen, rita) {
    return function () {
      var a = document.activeElement, inne = a && a !== scen && scen.contains(a), id, txt, tag;
      if (inne) { id = a.getAttribute("data-id") || a.getAttribute("data-plats"); txt = (a.textContent || "").trim().slice(0, 12); tag = a.tagName; }
      var ut = rita.apply(this, arguments);
      if (inne && !scen.contains(document.activeElement)) {
        var L = Array.prototype.slice.call(scen.querySelectorAll("button:not(:disabled),input,select,textarea,[tabindex='0']")).filter(function (n) { return n.offsetParent; });
        var ny = L.filter(function (n) { return id && (n.getAttribute("data-id") === id || n.getAttribute("data-plats") === id); })[0] || L.filter(function (n) { return n.tagName === tag && txt && (n.textContent || "").trim().slice(0, 12) === txt; })[0];
        if (!ny) { scen.setAttribute("tabindex", "-1"); ny = scen; }
        ny.focus({ preventScroll: true });
      }
      return ut;
    };
  }
  window.OV = { fokusvakt: fokusvakt, komponent: function (n, f, v) { K[n] = f; VAL[n] = v || {}; }, uppgiftstyp: function (n, f) { TYP[n] = f; }, el: el, tom: tom, starta: starta };
  // Vänta tills alla skript med defer har körts, annars kan komponenten saknas vid långsam uppkoppling
  if (document.readyState === "complete") starta(); else { document.addEventListener("DOMContentLoaded", starta); window.addEventListener("load", starta); }
})();
