/* labb.js · bygg egna labbar utan att skriva kod. Kräver uttryck.js och ovningar.js.
   Allt innehåll ligger som JSON på sidan. Formatet, med exempel, finns på ovningsbibliotek.html. Inget sparas och inget skickas.

   Uppgiftstyper, fungerar i alla övningar med data-ov:
     tal       svara med ett tal, vanliga fel känns igen
     sortera   lägg varje sak i rätt grupp
     ordna     sätt stegen i rätt ordning
     klipp     välj vad som får vara kvar när tiden eller utrymmet är slut
   Komponenter, värdet i data-ov:
     labb      ingen scen, bara uppgifterna
     hitta     hitta felen i en text eller en tabell
     reglage   ändra värden, se vad som händer och nå ett mål
     verkstad  sätt ihop något av delar och få kommentarer
     program   ett förenklat programfönster med flikar, knappar, meny och kommandorad
     bild      peka ut rätt ställe i en bild eller ritning
     punkter   pröva en slutsats mot ett punktdiagram */
(function () {
  "use strict";
  var el = OV.el, tom = OV.tom, U = window.UTTRYCK, NS = "http://www.w3.org/2000/svg", uid = 0;
  /* namn ur style.css, så att diagrammen följer med i mörkt läge */
  var HB = { "#476D88": "var(--d-bla)", "#A86465": "var(--d-ros)", "#836344": "var(--d-brons)", "#576144": "var(--d-gron)", "#6EAEB9": "var(--d-mint)", "#DFBB62": "var(--d-honung)", "#152938": "var(--text)" }; function farg(c) { return c && (HB[c.toUpperCase()] || c); }
  var F = { mork: "var(--text)", gra: "var(--dampad)", kant: "var(--kant)", bla: "var(--d-bla)", ros: "var(--d-ros)", mint: "var(--d-mint)", honung: "var(--d-honung)", brons: "var(--d-brons)", gron: "var(--d-gron)", yta: "var(--yta)" };
  function sv(t, a, x) { var n = document.createElementNS(NS, t); Object.keys(a || {}).forEach(function (k) { n.setAttribute(k, a[k]); }); if (x !== undefined) n.textContent = x; return n; }
  function blanda(L) { L = L.slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; } return L; }
  function ren(h) { var d = document.createElement("div"); d.innerHTML = h; return d.textContent; }
  function kort(s, n) { s = ren(s); return s.length > (n || 50) ? s.slice(0, n || 50).trim() + " …" : s; }
  function visaKnapp(ctx, text, cb) { return el("button", { type: "button", "class": "ov-lank", text: text, onclick: cb }); }
  function not(typ, t) { return el("p", { "class": "ov-bnot visa " + typ, html: (typ === "ok" ? "✓ " : typ === "fel" ? "✗ " : "") + t }); }

  /* ================= UPPGIFTSTYPER ================= */
  /* tal: { "svar": 600, "tol": 6, "enhet": "W", "fel": [[20, "Du glömde …"]] } */
  OV.uppgiftstyp("tal", function (ctx, t, u, plats) {
    var id = "lb" + (++uid), n = 0, inp = el("input", { id: id, type: "text", inputmode: "decimal", autocomplete: "off", "class": "lb-tal" });
    var visa = visaKnapp(ctx, "Visa rätt svar", function () { inp.value = String(t.svar).replace(".", ","); ctx.ok((t.dec === undefined ? String(t.svar).replace(".", ",") : U.tal(t.svar, t.dec)) + (t.enhet ? " " + t.enhet : "") + ". " + (u.klart || "")); visa.remove(); });
    function kolla(e) {
      if (e) e.preventDefault(); if (ctx.klar()) return; var x = U.las(inp.value); if (isNaN(x)) { ctx.info("Skriv ett tal, till exempel 12,5."); return; }
      if (Math.abs(x - t.svar) <= (t.tol || 0) + 1e-9) { visa.remove(); ctx.ok(u.klart); return; }
      var kand = (t.fel || []).filter(function (f) { return Math.abs(x - f[0]) <= Math.max(t.tol || 0, Math.abs(f[0]) * 0.005) + 1e-9; })[0], k = t.svar ? x / t.svar : 0;
      ctx.fel(kand ? kand[1] : Math.abs(k - 1000) < 5 || Math.abs(k - 0.001) < 5e-6 ? "Siffrorna stämmer men storleken är fel med tusen. Titta på enheten." : k < 0 && Math.abs(k + 1) < 0.01 ? "Rätt storlek men fel tecken." : x > t.svar ? "För stort." : "För litet.");
      if (++n >= 2 && !visa.parentNode) plats.appendChild(visa);
    }
    plats.appendChild(el("form", { "class": "lb-rad", onsubmit: kolla, novalidate: true }, [el("label", { "for": id, text: t.etikett || "Ditt svar" }), inp, t.enhet ? el("span", { text: t.enhet }) : null])); ctx.kontroll("Kontrollera", kolla);
  });

  /* sortera: { "grupper": [["a","Etikett"], …], "poster": [{ "t": "…", "ratt": "a", "f": "varför", "nej": { "b": "varför inte" } }] } */
  OV.uppgiftstyp("sortera", function (ctx, s, u, plats) {
    var kvar = s.poster.length, forsta = 0, L = el("div", { "class": "lb-sort" }), rakn = el("p", { "class": "ov-liten", role: "status" });
    function status() { rakn.textContent = kvar ? kvar + " av " + s.poster.length + " kvar" : ""; }
    (s.blanda === false ? s.poster : blanda(s.poster)).forEach(function (p) {
      var id = "lb" + (++uid), provat = false, ratt = [].concat(p.ratt), svar = el("div", { "aria-live": "polite" }), rad = el("div", { "class": "lb-val", role: "group", "aria-labelledby": id });
      s.grupper.forEach(function (g) {
        rad.appendChild(el("button", { type: "button", "class": "lb-chip", "aria-pressed": "false", text: g[1], onclick: function () {
          if (kort_.classList.contains("klar")) return; var ok = ratt.indexOf(g[0]) >= 0, b = this; tom(svar);
          Array.prototype.forEach.call(rad.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          if (!ok) { provat = true; b.classList.add("fel"); svar.appendChild(not("fel", (p.nej && p.nej[g[0]]) || p.ledtrad || "Inte den. Prova en annan.")); return; }
          b.classList.add("ok"); kort_.classList.add("klar"); Array.prototype.forEach.call(rad.children, function (x) { if (x !== b) x.disabled = true; }); if (!provat) forsta++; kvar--; svar.appendChild(not("ok", p.f || "Rätt.")); status();
          if (!kvar) ctx.ok(forsta + " av " + s.poster.length + " på första försöket. " + (u.klart || ""));
        } }));
      });
      var kort_ = el("div", { "class": "lb-kort" }, [el("p", { id: id, html: p.t }), rad, svar]); L.appendChild(kort_);
    });
    plats.appendChild(L); plats.appendChild(rakn); status();
  });

  /* ordna: { "steg": ["först", "sedan", …], "varfor": ["", "måste komma efter det första eftersom …", …] } */
  OV.uppgiftstyp("ordna", function (ctx, o, u, plats) {
    var S = o.steg.map(function (t, i) { return { t: t, i: i }; }), L, forsok = 0; do { L = blanda(S); } while (S.length > 1 && L.every(function (x, i) { return x.i === i; }));
    var lista = el("ol", { "class": "lb-ordna" });
    function flytta(i, d) { var t = L[i]; L[i] = L[i + d]; L[i + d] = t; rita(i + d, d); }
    function rita(fokus, d) {
      tom(lista); L.forEach(function (x, i) {
        lista.appendChild(el("li", {}, [el("span", { html: x.t }), el("button", { type: "button", "aria-label": "Flytta upp: " + kort(x.t), disabled: i === 0 || ctx.klar(), onclick: function () { flytta(i, -1); } }, ["↑"]), el("button", { type: "button", "aria-label": "Flytta ned: " + kort(x.t), disabled: i === L.length - 1 || ctx.klar(), onclick: function () { flytta(i, 1); } }, ["↓"])]));
      });
      if (fokus !== undefined) { var k = lista.children[fokus].querySelectorAll("button"), f = d < 0 ? k[0] : k[1]; if (f.disabled) f = d < 0 ? k[1] : k[0]; f.focus({ preventScroll: true }); }
    }
    function kolla() {
      if (ctx.klar()) return; forsok++; var fel = -1; L.some(function (x, i) { if (x.i !== i) { fel = i; return true; } return false; });
      if (fel < 0) { ctx.ok(u.klart); visa.remove(); rita(); Array.prototype.forEach.call(lista.children, function (li) { li.classList.add("ok"); }); return; }
      rita(); for (var i = 0; i < fel; i++) lista.children[i].classList.add("ok"); lista.children[fel].classList.add("fel");
      ctx.fel((fel > 1 ? "De " + fel + " första ligger rätt. " : fel ? "Det första ligger rätt. " : "") + "Steg " + (fel + 1) + " ska vara ett annat. " + (forsok > 1 && o.varfor && o.varfor[fel] ? "Tänk på: " + o.varfor[fel] : "")); if (forsok >= 3 && !visa.parentNode) plats.appendChild(visa);
    }
    var visa = visaKnapp(ctx, "Visa rätt ordning", function () { L = S.slice(); kolla(); });
    plats.appendChild(lista); rita(); ctx.kontroll("Kontrollera ordningen", kolla);
  });

  /* klipp: { "grans": 45, "takt": 145, "enhet": "sekunder", "krav": { "krok": "en anledning att bry sig" }, "delar": [{ "t": "…", "roll": "krok", "f": "varför den kan strykas" }] }
     Med "takt" (ord per minut) räknas sekunder. Utan räknas ord. */
  OV.uppgiftstyp("klipp", function (ctx, k, u, plats) {
    var matt = el("p", { "class": "lb-matt", role: "status" }), L = el("div", { "class": "lb-klipp" }), B = [];
    function ord(t) { return (ren(t).match(/\S+/g) || []).length; }
    function summa() { var n = 0; k.delar.forEach(function (d, i) { if (B[i].checked) n += ord(d.t); }); return k.takt ? Math.round(n / k.takt * 60) : n; }
    var enhet = k.enhet || (k.takt ? "sekunder" : "ord");
    function visa() { var n = summa(); matt.textContent = n + " " + enhet + ". Högst " + k.grans + "."; matt.className = "lb-matt " + (n <= k.grans ? "ok" : "fel"); }
    k.delar.forEach(function (d) { var c = el("input", { type: "checkbox", onchange: visa }); c.checked = true; B.push(c); L.appendChild(el("label", {}, [c, el("span", { html: d.t })])); });
    plats.appendChild(L); plats.appendChild(matt); visa();
    ctx.kontroll("Kontrollera", function () {
      var n = summa(), kvar = k.delar.filter(function (d, i) { return B[i].checked; }), saknas = Object.keys(k.krav || {}).filter(function (r) { return !kvar.some(function (d) { return d.roll === r; }); }), onodiga = kvar.filter(function (d) { return d.f && !(k.krav || {})[d.roll]; });
      if (n <= k.grans && !saknas.length) { ctx.ok(u.klart); return; }
      ctx.fel((n > k.grans ? (n - k.grans) + " " + enhet + " för mycket. " : "") + (saknas.length ? "Nu saknas " + saknas.map(function (r) { return k.krav[r]; }).join(" och ") + ". " : "") + (n > k.grans && onodiga.length ? "”" + kort(onodiga[0].t, 40) + "” " + onodiga[0].f : ""));
    });
  });

  /* ================= KOMPONENTER ================= */
  OV.komponent("labb", null);

  /* hitta: felen i en text, ett mejl, ett AI-svar eller en tabell.
     Med "typer" väljer studenten också vad som är fel. Utan "typer" markerar hen allt misstänkt och trycker på Granska.
     underlag.id: { "stycken": [["text ", { "id": "a", "t": "klickbar text", "fel": "enhet", "f": "förklaring" }, " text"]] } eller { "kolumner": […], "rader": [[…]] } */
  OV.komponent("hitta", function (ctx) {
    var D, vald = null, hittat = {}, mark = {}, granskat = false, ytor = el("div", { "class": "lb-underlag" }), val = el("div", { "class": "lb-typer", role: "group", "aria-label": "Vad är fel?" }), alla = [];
    ctx.scen.appendChild(el("div", { "class": "pf lb-hitta" }, [ytor, val])); if (ctx.data.fotnot) ctx.scen.appendChild(el("p", { "class": "ov-liten", html: ctx.data.fotnot }));
    var T = ctx.data.typer;
    function samla() { alla = []; (D.stycken || []).forEach(function (r) { r.forEach(function (d) { if (typeof d === "object" && d) alla.push(d); }); }); (D.rader || []).forEach(function (r, i) { r.forEach(function (d, j) { alla.push(typeof d === "object" && d ? d : { id: i + "-" + j, t: String(d) }); }); }); }
    function cell(d, i, j) { if (typeof d === "object" && d) return d; return alla.filter(function (x) { return x.id === i + "-" + j; })[0]; }
    function kn(d) {
      var h = hittat[d.id], fel = !!d.fel, kl = "lb-del" + (h ? " klar" : "") + (granskat ? (fel ? (mark[d.id] ? " klar" : " missat") : mark[d.id] ? " felvald" : "") : "");
      return el("button", { type: "button", "class": kl, "data-id": d.id, disabled: ctx.klar(), "aria-pressed": String(T ? vald === d.id : !!mark[d.id]), onclick: function () { if (ctx.klar()) return; if (T) { vald = vald === d.id ? null : d.id; } else { if (granskat) { granskat = false; } mark[d.id] = !mark[d.id]; } rita(); } }, [el("span", { html: d.t === "" ? "<em>tom</em>" : d.t }), h && T ? el("small", { text: "✓ " + h }) : null]);
    }
    function rita() {
      var u = ctx.uppgift(); tom(ytor); tom(val); if (D.rubrik) ytor.appendChild(el("p", { "class": "lb-urub", html: D.rubrik }));
      (D.stycken || []).forEach(function (s) { ytor.appendChild(el("p", {}, s.map(function (d) { return typeof d === "string" ? el("span", { html: d }) : kn(d); }))); });
      if (D.rader) ytor.appendChild(el("div", { "class": "tablewrap" }, [el("table", { "class": "lb-tab" }, [el("thead", {}, [el("tr", {}, D.kolumner.map(function (k) { return el("th", { scope: "col", text: k }); }))]), el("tbody", {}, D.rader.map(function (r, i) { return el("tr", {}, r.map(function (d, j) { return el("td", {}, [kn(cell(d, i, j))]); })); }))])]));
      if (!u.mal || ctx.klar()) { val.hidden = true; return; } val.hidden = false;
      if (!T) { var antal = Object.keys(mark).filter(function (k) { return mark[k]; }).length; val.appendChild(el("p", { "class": "lb-antal", text: antal ? antal + (antal === 1 ? " markerad" : " markerade") : "Markera det som du tror är fel." })); return; }
      if (!vald) { val.appendChild(el("p", { text: "Klicka på det som du tror är fel." })); return; }
      val.appendChild(el("p", {}, [el("strong", { text: "Vad är det med ”" + kort(finn(vald).t, 40) + "”?" })])); T.forEach(function (t) { val.appendChild(el("button", { type: "button", "class": "lb-chip", text: t[1], onclick: function () { prova(t); } })); });
    }
    function finn(id) { return alla.filter(function (x) { return x.id === id; })[0]; }
    function mal() { var m = ctx.uppgift().mal; return m.hitta && m.hitta.length ? m.hitta : alla.filter(function (d) { return d.fel; }).map(function (d) { return d.id; }); }
    function prova(t) {
      var u = ctx.uppgift(), d = finn(vald), typ = [].concat(d.fel || "ok");
      if (t[0] === "ok" && typ[0] === "ok") { ctx.info("Det stämmer. " + (d.f || "") + " Leta vidare."); return; }
      if (typ.indexOf(t[0]) < 0) { ctx.fel(typ[0] === "ok" ? "Den här är rätt. " + (d.f || "") : t[0] === "ok" ? "Titta en gång till. Här är något som inte stämmer." : "Något är fel här, men inte det. " + (d.ledtrad || "")); return; }
      hittat[d.id] = t[1]; vald = null; var kvar = mal().filter(function (i) { return !hittat[i]; });
      if (!kvar.length) { ctx.ok(d.f + (u.klart ? " " + u.klart : "")); rita(); } else { rita(); ctx.info("<strong>Ja.</strong> " + d.f + (u.tystkvar ? " Finns det fler?" : " " + kvar.length + (kvar.length === 1 ? " fel kvar." : " fel kvar."))); }
    }
    function granska() {
      var u = ctx.uppgift(), M = mal(), rr = M.filter(function (i) { return mark[i]; }), extra = alla.filter(function (d) { return mark[d.id] && !d.fel; });
      if (rr.length === M.length && !extra.length) { granskat = true; ctx.ok("Du hittade alla " + M.length + ". " + (u.klart || "") + lista(M)); rita(); return; }
      ctx.fel("Du har hittat " + rr.length + " av " + M.length + "." + (extra.length ? " ”" + kort(extra[0].t, 40) + "” är inget fel" + (extra[0].f ? ": " + extra[0].f : ".") : " Leta efter fler."));
    }
    function lista(M) { return "<ul>" + M.map(function (i) { var d = finn(i); return "<li><strong>" + kort(d.t, 40).replace(/</g, "&lt;") + ":</strong> " + d.f + "</li>"; }).join("") + "</ul>"; }
    rita = OV.fokusvakt(ctx.scen, rita);
    return { start: function (u) { D = ctx.data.underlag[u.underlag || Object.keys(ctx.data.underlag)[0]]; samla(); vald = null; hittat = {}; mark = {}; granskat = false; rita(); if (!T && u.mal) ctx.kontroll("Granska det markerade", granska); }, klar: rita };
  });

  /* reglage: { "variabler": [{ "id": "U", "namn": "U-värde", "min": 0.1, "max": 1, "steg": 0.05, "varde": 0.2, "dec": 2, "enhet": "W/(m²·K)" }],
       "rakna": [{ "id": "P", "namn": "Effekt", "uttryck": "U * A * dT", "dec": 0, "enhet": "W" }],
       "bild": { "typ": "staplar", "max": 4000, "enhet": "W", "staplar": [["Din vägg", "P"], ["U = 0,2", "0.2 * A * dT"]] } eller { "typ": "kurva", "x": "ute", "y": [["Effekt", "P"]], "ymax": 4000, "ytext": "Effekt, W" } }
     Uppgift: "satt": { "U": 0.2 }, "fast": ["A"], "mal": "P < 1000", "nara": [["dT > 20", "text som visas när målet inte är nått"]] */
  OV.komponent("reglage", function (ctx) {
    var D = ctx.data, V = {}, R = {}, bank = el("div", { "class": "lb-bank" }), box = el("div", { "class": "lb-reg", role: "group", "aria-label": "Det här kan du ändra" }), fig = el("div", { "class": "lb-fig" }), tab = el("dl", { "class": "lb-svar", "aria-live": "polite" });
    D.variabler.forEach(function (v) {
      var id = "lb" + (++uid), ut = el("output", { "for": id }), inp = el("input", { id: id, type: "range", min: v.min, max: v.max, step: v.steg, oninput: function () { V[v.id] = +inp.value; ut.textContent = visa(v, V[v.id]); inp.setAttribute("aria-valuetext", ut.textContent); rita(); } });
      var las = el("span", { "class": "lb-las", text: "Låst i den här uppgiften" }), rad = el("div", { "class": "lb-vred" }, [el("div", { "class": "lb-namn" }, [el("label", { "for": id, text: v.namn }), ut]), inp, el("div", { "class": "lb-skala", "aria-hidden": "true" }, [el("span", { text: U.tal(v.min, v.dec || 0) }), el("span", { text: U.tal(v.max, v.dec || 0) })]), las]);
      R[v.id] = { v: v, satt: function (x) { V[v.id] = x; inp.value = x; ut.textContent = visa(v, x); inp.setAttribute("aria-valuetext", ut.textContent); }, las: function (l) { inp.disabled = l; rad.classList.toggle("last", l); } }; box.appendChild(rad);
    });
    function visa(v, x) { return U.tal(x, v.dec === undefined ? 0 : v.dec) + (v.enhet ? "\u00a0" + v.enhet : ""); }
    function alla(byt) { var A = Object.assign({}, D.konstanter || {}, V, byt || {}); (D.rakna || []).forEach(function (r) { A[r.id] = U.varde(r.uttryck, A); }); return A; }
    function text(x, y, t, a) { return sv("text", Object.assign({ x: x, y: y, fill: F.mork, "font-size": 16 }, a || {}), t); }
    /* Staplar som ändras av det studenten får ändra lyfts fram. Ändras alla, eller ingen, har de samma färg */
    function ror(uttryck, A) { return D.variabler.some(function (v) { if (last(v.id)) return false; var b = {}; b[v.id] = V[v.id] === v.max ? v.min : v.max; return Math.abs(U.varde(uttryck, alla(b)) - U.varde(uttryck, A)) > 1e-9; }); }
    function last(id) { return ((ctx.uppgift() || {}).fast || []).indexOf(id) >= 0; }
    function rita() {
      var A = alla(), b = D.bild, smal = fig.clientWidth > 0 && fig.clientWidth < 470, w = smal ? Math.max(240, fig.clientWidth) : 640, ritade = b && b.typ === "staplar" ? b.staplar.map(function (s) { return s[1]; }) : []; tom(fig); tom(tab);
      /* Tal som redan står på en stapel skrivs inte en gång till */
      (D.rakna || []).forEach(function (r) { if (!r.dold && ritade.indexOf(r.id) < 0) tab.appendChild(el("div", {}, [el("dt", { text: r.namn }), el("dd", { text: visa(r, A[r.id]) })])); }); tab.hidden = !tab.firstChild; if (!b) { fig.hidden = true; return; }
      if (b.typ === "staplar") {
        var h = smal ? 66 : 54, H = b.staplar.length * h, g = sv("svg", { viewBox: "0 0 " + w + " " + H, role: "img" }), max = U.varde(b.max, A), x0 = smal ? 0 : 150, W = w - x0 - 78, x = function (v) { return x0 + Math.max(0, Math.min(1, v / max)) * W; }, tal = [], R2 = b.staplar.map(function (s) { return ror(s[1], A); }), nagra = R2.indexOf(true) >= 0 && R2.indexOf(false) >= 0;
        b.staplar.forEach(function (s, i) { var v = U.varde(s[1], A), y = i * h + (smal ? 24 : 7), ho = smal ? 32 : 38; tal.push(s[0] + " " + U.tal(v, b.dec || 0)); g.appendChild(smal ? text(0, y - 8, s[0], { "font-size": 15 }) : text(x0 - 12, y + 25, s[0], { "text-anchor": "end" })); g.appendChild(sv("rect", { x: x0, y: y, width: W, height: ho, rx: 6, fill: "var(--yta-ton)" })); g.appendChild(sv("rect", { x: x0, y: y, width: Math.max(2, x(v) - x0), height: ho, rx: 6, fill: farg(s[2]) || (nagra && R2[i] ? F.ros : F.bla) })); g.appendChild(text(x(v) + 8, y + ho / 2 + 6, U.tal(v, b.dec || 0) + (v > max ? " →" : ""), { "font-weight": 700 })); });
        g.setAttribute("aria-label", tal.join(", ") + ". " + (b.enhet || "")); if (b.enhet) fig.appendChild(el("p", { "class": "lb-figtext", text: b.enhet })); fig.appendChild(g);
      } else if (b.typ === "kurva") {
        var vx = R[b.x].v, L = smal ? 44 : 64, B = 52, T = 14 + (smal ? b.y.length * 21 : 0), hh = smal ? 320 : 340, y1 = U.varde(b.ymax, A), y0 = b.ymin === undefined ? 0 : U.varde(b.ymin, A), sx = function (v) { return L + (v - vx.min) / (vx.max - vx.min) * (w - L - 16); }, sy = function (v) { return hh - B - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0) * (hh - B - T); }, s2 = sv("svg", { viewBox: "0 0 " + w + " " + hh, role: "img" }), FG = [F.ros, F.bla, F.gron, F.brons], nu = [];
        var ny = (y1 - y0) % 4 === 0 ? 4 : 5; for (var q = 0; q <= ny; q++) { var yv = y0 + (y1 - y0) * q / ny; s2.appendChild(sv("line", { x1: L, x2: w - 16, y1: sy(yv), y2: sy(yv), stroke: F.kant })); s2.appendChild(text(L - 8, sy(yv) + 5, U.tal(yv, b.dec || 0), { "text-anchor": "end", "font-size": 13 })); } for (var i = 0; i <= 4; i++) { var xv = vx.min + (vx.max - vx.min) * i / 4; s2.appendChild(text(sx(xv), hh - B + 20, U.tal(xv, vx.dec || 0), { "text-anchor": "middle", "font-size": 13 })); }
        b.y.forEach(function (y, k) { var p = []; for (var j = 0; j <= 80; j++) { var b2 = {}; b2[b.x] = vx.min + (vx.max - vx.min) * j / 80; var A2 = alla(b2), val = U.varde(y[1], A2); if (isFinite(val)) p.push(sx(A2[b.x]).toFixed(1) + "," + sy(val).toFixed(1)); } s2.appendChild(sv("polyline", { points: p.join(" "), fill: "none", stroke: farg(y[2]) || FG[k], "stroke-width": 3, "stroke-dasharray": k ? "8 5" : "none" })); var n = U.varde(y[1], A); s2.appendChild(sv("circle", { cx: sx(V[b.x]), cy: sy(n), r: 7, fill: farg(y[2]) || FG[k], stroke: F.yta, "stroke-width": 2 })); var nm = text(w - 20, (smal ? 14 : T + 18) + k * 21, "", { "text-anchor": "end", stroke: "none", "font-weight": 700, "font-size": 15 }); nm.appendChild(sv("tspan", { fill: farg(y[2]) || FG[k] }, k ? "┄ " : "━ ")); nm.appendChild(sv("tspan", { fill: F.mork }, y[0])); s2.appendChild(nm); nu.push(y[0] + " " + U.tal(n, b.dec || 0)); });
        s2.appendChild(text((L + w - 16) / 2, hh - 8, vx.namn + (vx.enhet ? ", " + vx.enhet : ""), { "text-anchor": "middle", "font-size": 14 })); if (b.ytext) { if (smal) fig.appendChild(el("p", { "class": "lb-figtext", text: b.ytext })); else s2.appendChild(sv("text", { x: 14, y: (hh - B) / 2, transform: "rotate(-90 14 " + (hh - B) / 2 + ")", "text-anchor": "middle", "font-size": 14, fill: F.mork }, b.ytext)); } s2.setAttribute("aria-label", "Kurva över " + vx.namn + ". Nu: " + nu.join(", ")); fig.appendChild(s2);
      }
    }
    bank.appendChild(box); bank.appendChild(el("div", { "class": "lb-visa" }, [fig, tab])); ctx.scen.appendChild(bank); if (D.fotnot) ctx.scen.appendChild(el("p", { "class": "ov-liten", html: D.fotnot }));
    var bredd = 0; if (window.ResizeObserver) new ResizeObserver(function () { var n = fig.clientWidth < 470 ? fig.clientWidth : 640; if (fig.clientWidth && n !== bredd) { bredd = n; if (ctx.uppgift()) rita(); } }).observe(bank);
    function kolla() { var u = ctx.uppgift(), A = alla(); if (U.varde(u.mal, A)) { ctx.ok(u.klart); return; } var n = (u.nara || []).filter(function (x) { return U.varde(x[0], A); })[0]; ctx.fel(n ? n[1] : "Målet är inte nått. Ändra och titta på siffrorna."); }
    return { start: function (u, omstart, nr) { D.variabler.forEach(function (v) { R[v.id].satt(u.satt && u.satt[v.id] !== undefined ? u.satt[v.id] : nr === 0 || omstart || V[v.id] === undefined ? v.varde : V[v.id]); R[v.id].las(last(v.id)); }); if (u.mal) ctx.kontroll("Kontrollera", kolla); rita(); } };
  });

  /* verkstad: { "falt": [{ "id": "mal", "typ": "kryss|val|text", "etikett": "Mål", "ger": "text som läggs in", "alt": [["varde", "Etikett"]], "start": true }],
       "resultat": "Rad 1 {mal}\n{kontext}", "regler": [["!mal", "Utan mål vet ingen vad som är klart."]] }
     Alla regler som är sanna visas. När ingen är sann är uppgiften klar. Regler som börjar med "tips:" stoppar inte. */
  OV.komponent("verkstad", function (ctx) {
    var V = {}, W, box = el("div", { "class": "lb-falt" }), ut = el("pre", { "class": "lb-ut", tabindex: "0", "aria-live": "polite" }), kom = el("div", { "aria-live": "polite" }), st = el("span", { "class": "ov-liten", role: "status" });
    ctx.scen.appendChild(el("div", { "class": "lb-verk" }, [box, el("div", {}, [el("strong", { text: ctx.data.resultatrubrik || "Resultat" }), ut, el("button", { type: "button", "class": "ov-btn sek", text: "Kopiera", onclick: function () { var t = ut.textContent; function ja() { st.textContent = " Kopierat."; } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ja, function () { st.textContent = " Markera texten och tryck Ctrl+C."; }); else st.textContent = " Markera texten och tryck Ctrl+C."; } }), st, kom])]));
    function bitar() { var B = {}; W.falt.forEach(function (f) { var v = V[f.id]; if (f.typ === "val") { var a = f.alt.filter(function (x) { return x[0] === v; })[0]; B[f.id] = a ? (a[2] !== undefined ? a[2] : a[1]) : ""; } else if (f.typ === "text") B[f.id] = v ? (f.ger ? f.ger.replace("{v}", v) : v) : ""; else B[f.id] = v ? f.ger || f.etikett : ""; }); return B; }
    function rita() {
      var B = bitar(), t = W.resultat.replace(/\{(\w+)\}/g, function (m, k) { return B[k] === undefined ? m : B[k]; }).split("\n").filter(function (r, i, L) { return r.trim() || (i && L[i - 1].trim()); }).join("\n").trim();
      ut.textContent = t || "Inget valt än."; tom(kom); st.textContent = ""; var stopp = 0; (W.regler || []).forEach(function (r) { if (!U.varde(r[0], V)) return; var tips = /^tips:\s*/.test(r[1]); if (!tips) stopp++; kom.appendChild(not(tips ? "ok tips" : "fel", r[1].replace(/^tips:\s*/, ""))); });
      var u = ctx.uppgift(); if (!stopp && !ctx.klar() && u && !u.a) { if (rord) ctx.ok(u.klart); } else if (stopp && !ctx.klar()) ctx.rensa();
    }
    var rord = false;
    return { start: function (u) {
      W = ctx.data.verkstader ? ctx.data.verkstader[u.verkstad] : ctx.data; rord = false; tom(box); V = {};
      W.falt.forEach(function (f) {
        var id = "lb" + (++uid), n, s = u.start && u.start[f.id] !== undefined ? u.start[f.id] : f.start; function andra(v) { V[f.id] = v; rord = true; rita(); }
        if (f.typ === "val") { V[f.id] = s || ""; n = el("select", { id: id, onchange: function () { andra(n.value); } }, [el("option", { value: "", text: "Välj …" })].concat(f.alt.map(function (a) { return el("option", { value: a[0], text: a[1] }); }))); n.value = V[f.id]; box.appendChild(el("label", { "for": id, text: f.etikett })); box.appendChild(n); }
        else if (f.typ === "text") { V[f.id] = s || ""; n = el("input", { id: id, type: "text", placeholder: f.platshallare || "", oninput: function () { andra(n.value.trim()); } }); n.value = V[f.id]; box.appendChild(el("label", { "for": id, text: f.etikett })); box.appendChild(n); }
        else { V[f.id] = !!s; n = el("input", { id: id, type: "checkbox", onchange: function () { andra(n.checked); } }); n.checked = !!s; box.appendChild(el("label", { "class": "kryss" }, [n, el("span", { html: f.etikett })])); }
      }); rita();
    } };
  });

  /* program: ett förenklat programfönster. Bygg bara det som uppgifterna behöver.
     "program": { "Namn": { "fil": "ritning.dwg", "flikar": { "Start": ["Knapp", …] }, "meny": { "namn": "Arkiv", "val": { "Spara som": "Här väljer du …" } }, "yta": "<p>html</p>", "kommandorad": "Skriv ett kommando" } }
     Uppgiftens "mal": { "typ": "flik|knapp|menyval|kommando|tangent", "svar": "Linje" eller ["L", "LINE"], "ctrl": true }. "nej": { "Knapp": "varför inte" }. "yta": html före, "yta_klar": html när det är rätt. */
  OV.komponent("program", function (ctx) {
    var P, namn, s = {}, ytor = null, logg = [], ram = el("div", { "class": "pf" }); ctx.scen.appendChild(ram);
    ctx.scen.appendChild(el("p", { "class": "ov-liten", html: ctx.data.fotnot || "Förenklad bild. Det riktiga programmet har fler flikar och knappar." }));
    function rita(fokus) {
      tom(ram); ram.appendChild(el("div", { "class": "pf-topp" }, [el("span", { "class": "pf-namn", text: P.fil || "" }), el("span", { "class": "pf-app", text: namn })]));
      if (s.meny) {
        ram.appendChild(el("div", { "class": "pf-arkiv" }, [el("div", { "class": "pf-arkivmeny" }, [el("button", { type: "button", "class": "pf-pil", "aria-label": "Tillbaka", onclick: function () { s.meny = false; rita(true); } }, ["←"])].concat(Object.keys(P.meny.val).map(function (n) { return el("button", { type: "button", "aria-pressed": String(s.val === n), onclick: function () { s.val = n; rita(); gjort("menyval", n); } }, [n]); }))), el("div", { "class": "pf-info" }, s.val ? [el("strong", { text: s.val }), el("p", { html: P.meny.val[s.val] })] : [el("p", { text: "Välj till vänster. Pilen går tillbaka." })])]));
      } else {
        var fl = el("div", { "class": "pf-flikar", role: "group", "aria-label": "Flikar" }); if (P.meny) fl.appendChild(el("button", { type: "button", "class": "ark", onclick: function () { s.meny = true; s.val = null; rita(true); gjort("flik", P.meny.namn); } }, [P.meny.namn]));
        Object.keys(P.flikar || {}).forEach(function (n) { fl.appendChild(el("button", { type: "button", "aria-selected": String(n === s.flik), "aria-pressed": String(n === s.flik), onclick: function () { s.flik = n; rita(true); gjort("flik", n); } }, [n])); });
        if (fl.children.length) ram.appendChild(fl); var kn = (P.flikar || {})[s.flik] || []; if (kn.length) ram.appendChild(el("div", { "class": "pf-band", role: "group", "aria-label": "Knappar på fliken " + s.flik }, kn.map(function (n) { return el("button", { type: "button", onclick: function () { gjort("knapp", n); } }, [n]); })));
        ram.appendChild(el("div", { "class": "pf-yta", html: ytor || P.yta || "" }));
        if (P.kommandorad) {
          var id = "lb" + (++uid), inp = el("input", { id: id, type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
          ram.appendChild(el("div", { "class": "lb-kom" }, [el("div", { "class": "lb-logg", "aria-live": "polite" }, logg.slice(-4).map(function (r) { return el("div", { text: r }); })), el("form", { onsubmit: function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v) return; logg.push("> " + v); inp.value = ""; if (!gjort("kommando", v)) rita(); var ny = ram.querySelector(".lb-kom input"); if (ny && !ctx.klar()) ny.focus({ preventScroll: true }); } }, [el("label", { "for": id, text: ctx.uppgift().fraga || P.kommandorad }), inp])]));
        }
      }
      if (fokus) { var f = ram.querySelector('.pf-pil,[aria-selected="true"]'); if (f) f.focus({ preventScroll: true }); }
    }
    function norm(x) { return String(x).trim().toLowerCase().replace(/\s+/g, " ").replace(/\s*,\s*/g, ","); }
    function gjort(typ, v) {
      var u = ctx.uppgift(), m = u.mal; if (!m || ctx.klar()) return false; var L = [].concat(m.svar);
      if (typ === m.typ && L.some(function (x) { return norm(x) === norm(v); })) { if (u.svar) logg.push(u.svar); if (u.yta_klar) ytor = u.yta_klar; ctx.ok(u.klart); s.meny = typ === "menyval" ? s.meny : false; rita(); return true; }
      var N = u.nej || {}, k = Object.keys(N).filter(function (x) { return norm(x) === norm(v); })[0]; if (k) { ctx.fel(N[k]); return false; }
      if (typ === "flik" && m.typ !== "flik") { ctx.rensa(); return false; }
      ctx.fel("Du " + (typ === "kommando" ? "skrev " : "valde ") + "”" + v.replace(/</g, "&lt;") + "”. " + (u.felhjalp || "Leta vidare. Inget går sönder.")); return false;
    }
    document.addEventListener("keydown", function (e) {
      if (!P || ctx.klar() || !ctx.uppgift() || !ctx.uppgift().mal || ctx.uppgift().mal.typ !== "tangent") return; if (!ctx.host.contains(document.activeElement) && document.activeElement !== document.body) return;
      var m = ctx.uppgift().mal, k = e.key.toLowerCase(); if (["control", "shift", "alt", "meta", "tab"].indexOf(k) >= 0) return; var ctrl = e.ctrlKey || e.metaKey;
      if ([].concat(m.svar).some(function (x) { return x.toLowerCase() === k; }) && !!m.ctrl === ctrl) { e.preventDefault(); if (ctx.uppgift().yta_klar) ytor = ctx.uppgift().yta_klar; ctx.ok(ctx.uppgift().klart); rita(); } else if (m.ctrl && !ctrl && k.length === 1) ctx.fel("Håll ned Ctrl medan du trycker på " + [].concat(m.svar)[0].toUpperCase() + "."); else if (k.length > 1 || ctrl) { if (/^f\d+$/.test(k)) e.preventDefault(); if (k !== "enter" && k !== " ") ctx.fel("Du tryckte på " + e.key + "."); }
    });
    rita = OV.fokusvakt(ctx.scen, rita);
    return { start: function (u, om, nr) { namn = u.program || Object.keys(ctx.data.program)[0]; P = ctx.data.program[namn]; if (nr === 0 || om) { logg = []; ytor = null; } if (u.yta) ytor = u.yta; s = { flik: (u.lage || {}).flik || (nr && !om && s.flik && (P.flikar || {})[s.flik] ? s.flik : Object.keys(P.flikar || {})[0]), meny: !!(u.lage || {}).meny, val: null }; rita(); }, lamna: function (u, ok) { if (!ok && u.yta_klar) ytor = u.yta_klar; } };
  }, { sida: true });

  /* bild: { "bilder": { "plan": { "src": "../../media/plan.svg", "alt": "…", "bredd": 800, "hojd": 500, "zoner": { "dorr": ["Dörren", 10, 20, 8, 6] } } } }  zon = [namn, x, y, bredd, höjd] i procent av bilden
     Uppgift: { "bild": "plan", "mal": { "peka": "dorr" } } eller { "mal": { "flera": ["a", "b"] } }. "nej": { "fonster": "varför inte" } */
  OV.komponent("bild", function (ctx) {
    var B, k = 1, hittat = {}, lista = false, ram = el("div", { "class": "lb-bild", tabindex: "0", role: "group", "aria-label": "Bilden. Går att rulla när den är förstorad." }), ark = el("div", { "class": "lb-ark" }), img = el("img"), lag = el("div", { "class": "lb-lag" }), alt = el("div", { "class": "lb-val", hidden: true, role: "group", "aria-label": "Ställen i bilden" });
    img.draggable = false; ark.appendChild(img); ark.appendChild(lag); ram.appendChild(ark);
    function zoom(n) { var cx = (ram.scrollLeft + ram.clientWidth / 2) / ark.offsetWidth, cy = (ram.scrollTop + ram.clientHeight / 2) / ark.offsetHeight; k = Math.max(1, Math.min(5, n)); ark.style.width = k * 100 + "%"; ram.scrollLeft = cx * ark.offsetWidth - ram.clientWidth / 2; ram.scrollTop = cy * ark.offsetHeight - ram.clientHeight / 2; }
    var kl = el("button", { type: "button", "class": "ov-btn sek", "aria-pressed": "false", text: "Välj i en lista", onclick: function () { lista = !lista; kl.setAttribute("aria-pressed", String(lista)); rita(); } });
    ctx.scen.appendChild(ram); ctx.scen.appendChild(el("div", { "class": "ov-nav" }, [el("button", { type: "button", "class": "ov-btn sek", "aria-label": "Förstora", text: "+", onclick: function () { zoom(k * 1.5); } }), el("button", { type: "button", "class": "ov-btn sek", "aria-label": "Förminska", text: "−", onclick: function () { zoom(k / 1.5); } }), el("button", { type: "button", "class": "ov-btn sek", text: "Hela bilden", onclick: function () { zoom(1); } }), kl])); ctx.scen.appendChild(alt);
    if (ctx.data.fotnot) ctx.scen.appendChild(el("p", { "class": "ov-liten", html: ctx.data.fotnot }));
    function rita(prick) {
      tom(lag); tom(alt); alt.hidden = !lista; Object.keys(B.zoner).forEach(function (z) { var q = B.zoner[z]; if (hittat[z]) lag.appendChild(el("span", { "class": "lb-zon", style: "left:" + q[1] + "%;top:" + q[2] + "%;width:" + q[3] + "%;height:" + q[4] + "%" })); if (lista) alt.appendChild(el("button", { type: "button", "class": "lb-chip" + (hittat[z] ? " ok" : ""), text: q[0], disabled: ctx.klar(), onclick: function () { prova(z); } })); });
      if (prick) lag.appendChild(el("span", { "class": "lb-prick", style: "left:" + prick[0] + "%;top:" + prick[1] + "%" }));
    }
    function prova(z, prick) {
      var u = ctx.uppgift(), m = u.mal; if (!m || !(m.peka || m.flera) || ctx.klar()) return; var M = m.flera || [].concat(m.peka);
      if (z && M.indexOf(z) >= 0) { hittat[z] = 1; var kvar = m.flera ? M.filter(function (x) { return !hittat[x]; }).length : 0; if (!kvar) ctx.ok(u.klart); else ctx.info("<strong>Ja.</strong> " + kvar + " kvar."); rita(); return; }
      rita(prick); ctx.fel(z ? (u.nej && u.nej[z]) || "Det där är " + B.zoner[z][0].charAt(0).toLowerCase() + B.zoner[z][0].slice(1) + "." : u.felhjalp || "Inte där. Förstora om det är svårt att se.");
    }
    img.addEventListener("click", function (e) {
      var r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100, tr = Object.keys(B.zoner).filter(function (z) { var q = B.zoner[z]; return x >= q[1] - 1 && x <= q[1] + q[3] + 1 && y >= q[2] - 1 && y <= q[2] + q[4] + 1; }).sort(function (a, b) { return B.zoner[a][3] * B.zoner[a][4] - B.zoner[b][3] * B.zoner[b][4]; }), M = [].concat((ctx.uppgift().mal || {}).peka || (ctx.uppgift().mal || {}).flera || []);
      prova(tr.filter(function (z) { return M.indexOf(z) >= 0; })[0] || tr[0], [x, y]);
    });
    return { start: function (u) { B = ctx.data.bilder[u.bild || Object.keys(ctx.data.bilder)[0]]; if (img.getAttribute("src") !== B.src) { img.src = B.src; img.alt = B.alt; img.width = B.bredd; img.height = B.hojd; } hittat = {}; zoom(1); rita(); }, klar: function () { rita(); }, lamna: function () { hittat = {}; } };
  });

  /* punkter: { "kolumner": ["Ute", "El", "Dag"], "punkter": [[-5, 32, "Vardag"], …], "diagram": { "a": { "x": "Ute", "y": "El", "xaxel": [-10, 10, 5], "yaxel": [0, 40, 10], "xtext": "…", "ytext": "…", "alt": "…" } }, "grupp": "Dag" }
     Knappen Dela upp visar grupperna med olika form och färg. Uppgift: { "diagram": "a", "mal": { "typ": "dela" } } eller vanligt flerval */
  OV.komponent("punkter", function (ctx) {
    var D = ctx.data, dela = false, fig = el("div", { "class": "lb-fig" }), info = el("p", { "class": "ov-liten", role: "status" }), G = D.grupp ? D.kolumner.indexOf(D.grupp) : -1, grupper = []; if (G >= 0) D.punkter.forEach(function (p) { if (grupper.indexOf(p[G]) < 0) grupper.push(p[G]); });
    var kn = el("button", { type: "button", "class": "ov-btn sek", "aria-pressed": "false", hidden: G < 0, onclick: function () { dela = !dela; rita(); var u = ctx.uppgift(); if (u.mal && u.mal.typ === "dela" && dela) ctx.ok(u.klart); } }), FG = [F.bla, F.ros, F.gron];
    ctx.scen.appendChild(fig); ctx.scen.appendChild(el("div", { "class": "ov-nav" }, [kn])); ctx.scen.appendChild(info); if (D.fotnot) ctx.scen.appendChild(el("p", { "class": "ov-liten", html: D.fotnot }));
    function korr(P) { var n = P.length, mx = 0, my = 0, a = 0, b = 0, c = 0; P.forEach(function (p) { mx += p[0] / n; my += p[1] / n; }); P.forEach(function (p) { a += (p[0] - mx) * (p[1] - my); b += Math.pow(p[0] - mx, 2); c += Math.pow(p[1] - my, 2); }); return b && c ? a / Math.sqrt(b * c) : NaN; }
    function form(i, x, y, f) { return i === 1 ? sv("path", { d: "M" + x + " " + (y - 7) + "l7 12h-14z", fill: f, stroke: F.yta }) : i === 2 ? sv("rect", { x: x - 5.5, y: y - 5.5, width: 11, height: 11, fill: f, stroke: F.yta }) : sv("circle", { cx: x, cy: y, r: 5.5, fill: f, stroke: F.yta }); }
    function rita() {
      var d = D.diagram[ctx.uppgift().diagram || Object.keys(D.diagram)[0]], X = D.kolumner.indexOf(d.x), Y = D.kolumner.indexOf(d.y), smal = fig.clientWidth > 0 && fig.clientWidth < 470, W = smal ? Math.max(240, fig.clientWidth) : 640, H = smal ? 320 : 400, L = 62, B = 56, T = 30, R = 14, xa = d.xaxel, ya = d.yaxel, sx = function (v) { return L + (v - xa[0]) / (xa[1] - xa[0]) * (W - L - R); }, sy = function (v) { return H - B - (v - ya[0]) / (ya[1] - ya[0]) * (H - B - T); };
      tom(fig); kn.textContent = dela ? "Visa alla tillsammans" : "Dela upp efter " + (D.grupptext || String(D.grupp).toLowerCase()); kn.setAttribute("aria-pressed", String(dela)); var g = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": d.alt || d.ytext + " mot " + d.xtext });
      for (var y = ya[0]; y <= ya[1] + 1e-9; y += ya[2]) { g.appendChild(sv("line", { x1: L, x2: W - R, y1: sy(y), y2: sy(y), stroke: F.kant })); g.appendChild(sv("text", { x: L - 9, y: sy(y) + 5, "text-anchor": "end", "font-size": 15, fill: F.mork }, U.tal(y, ya[3] || 0))); }
      for (var x = xa[0]; x <= xa[1] + 1e-9; x += xa[2]) g.appendChild(sv("text", { x: sx(x), y: H - B + 22, "text-anchor": "middle", "font-size": 15, fill: F.mork }, U.tal(x, xa[3] || 0)));
      g.appendChild(sv("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: F.mork })); g.appendChild(sv("text", { x: (L + W - R) / 2, y: H - 8, "text-anchor": "middle", "font-size": 15, fill: F.mork }, d.xtext)); g.appendChild(sv("text", { x: 16, y: (T + H - B) / 2, "text-anchor": "middle", "font-size": 15, fill: F.mork, transform: "rotate(-90 16 " + (T + H - B) / 2 + ")" }, d.ytext));
      D.punkter.forEach(function (p) { if (typeof p[X] !== "number" || typeof p[Y] !== "number") return; var i = dela ? grupper.indexOf(p[G]) : 0; g.appendChild(form(i, sx(p[X]), sy(p[Y]), dela ? FG[i] : F.mork)); });
      if (dela) grupper.forEach(function (n, i) { g.appendChild(form(i, L + 14 + i * (smal ? 100 : 130), 13, FG[i])); g.appendChild(sv("text", { x: L + 28 + i * (smal ? 100 : 130), y: 19, "font-size": 15, "font-weight": 700, fill: FG[i] }, n)); }); fig.appendChild(g);
      function r(P) { var P2 = P.map(function (p) { return [p[X], p[Y]]; }), v = korr(P2); return isNaN(v) ? "saknas" : U.tal(v, 2); } info.textContent = D.dolj_r ? "" : "Korrelation r: " + (dela ? grupper.map(function (n) { return n + " " + r(D.punkter.filter(function (p) { return p[G] === n; })); }).join(", ") : r(D.punkter)) + ". Säger hur väl punkterna följer en rät linje, inte vad som är orsak.";
    }
    var bredd = 0; if (window.ResizeObserver) new ResizeObserver(function () { var n = fig.clientWidth < 470 ? fig.clientWidth : 640; if (fig.clientWidth && n !== bredd) { bredd = n; if (ctx.uppgift()) rita(); } }).observe(ctx.scen);
    return { start: function (u, om, nr) { if (nr === 0 || u.delad !== undefined) dela = !!u.delad; rita(); } };
  });
})();
