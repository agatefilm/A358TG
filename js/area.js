/* Övningen "Area från planritning" på aktivitetssidan i Modul 3. Räkningen ligger i area_karna.js och måtten i data/area_matt.js. Framsteg sparas bara i webbläsaren. */
(function () {
  "use strict";
  var K = window.AREA_KARNA, M = window.AREA_MATT; if (!K || !M) return;
  var F = { mork: "#152838", vagg: "#D5DBE0", bla: "#476D88", dov: "#5B6973", linje: "#A9480F", ytA: "#DCE7EE", ytB: "#F4E6C4" }, uid = 0;
  var TYP = { las: "Läsfel", grans: "Gränsfel", rakna: "Räknefel" };
  var NYCKEL = "kurs:area:" + location.pathname + ":" + (window.KURS_VAL || ""), S = { klar: {}, fel: { las: 0, grans: 0, rakna: 0 }, logg: [] };
  try { var o = JSON.parse(localStorage.getItem(NYCKEL) || "null"); if (o && o.fel) S = { klar: o.klar || {}, fel: { las: +o.fel.las || 0, grans: +o.fel.grans || 0, rakna: +o.fel.rakna || 0 }, logg: Array.isArray(o.logg) ? o.logg.slice(-10) : [] }; } catch (e) {}
  function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(S)); } catch (e) {} visaFel(); visaKlar(); }

  /* ---------- små byggstenar ---------- */
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function knapp(t, cb, c) { var b = el("button", c || "pv-val", t); b.type = "button"; b.addEventListener("click", cb); return b; }
  function huvud(t, cb) { return knapp(t, cb, "btn small ar-kolla"); }
  function status() { var s = el("div", "pv-se ar-se"); s.setAttribute("role", "status"); s.setAttribute("aria-live", "polite"); return s; }
  function sag(s, sort, html) { s.className = "pv-se ar-se" + (sort ? " " + sort : ""); s.innerHTML = html; }
  function lagg(e) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
  function rad(namn, L, val, cb) {
    var g = el("div", "pv-rad"), t = el("span", "pv-etikett", namn), id = "ar" + (++uid); t.id = id; g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", id); g.appendChild(t);
    L.forEach(function (q) { var b = knapp(q[1], function () { g.querySelectorAll("button").forEach(function (z) { z.setAttribute("aria-pressed", z === b ? "true" : "false"); }); cb(q[0]); }); b.setAttribute("aria-pressed", q[0] === val ? "true" : "false"); g.appendChild(b); });
    return g;
  }
  function reglage(namn, min, max, steg, v, text, cb) {
    var g = el("div", "pv-reglage"), id = "ar" + (++uid), l = el("label", null, namn + " "), u = el("output"), i = el("input"), mi = knapp("−", function () { satt(+i.value - steg); }), pl = knapp("+", function () { satt(+i.value + steg); }), r = el("div", "ar-dra");
    l.htmlFor = id; u.htmlFor = id; i.id = id; i.type = "range"; i.min = min; i.max = max; i.step = steg; i.value = v; mi.setAttribute("aria-label", namn + " minska"); pl.setAttribute("aria-label", namn + " öka");
    function vis() { u.textContent = text(+i.value); i.setAttribute("aria-valuetext", text(+i.value)); }
    function satt(x) { i.value = x; vis(); cb(+i.value); }
    i.addEventListener("input", function () { vis(); cb(+i.value); }); lagg(l, u); lagg(r, mi, i, pl); lagg(g, l, r); vis(); g.satt = satt; g.varde = function () { return +i.value; }; return g;
  }
  function steg(ut, nr, titel, last) { var d = el("section", "ar-steg"), h = el("h3", null, "Steg " + nr + ". " + titel); lagg(d, h); d.hidden = !!last; ut.appendChild(d); d.oppna = function () { if (d.hidden) { d.hidden = false; } }; return d; }
  var sett = {};
  function rakna(typ, nyckel) { if (sett[nyckel]) return; sett[nyckel] = 1; S.fel[typ]++; spara(); }
  function klart(id) { if (!S.klar[id]) { S.klar[id] = 1; spara(); } }

  /* ---------- ritning ---------- */
  function smal() { return window.innerWidth < 640; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function pt(P, t) { return P.map(function (p) { var q = t(p); return r1(q[0]) + "," + r1(q[1]); }).join(" "); }
  function text(x, y, s, a) { return '<text x="' + r1(x) + '" y="' + r1(y) + '" ' + (a || "") + ">" + esc(s) + "</text>"; }
  function lin(x1, y1, x2, y2, a) { return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" ' + a + "/>"; }
  var TUNN = 'stroke="' + F.mork + '" stroke-width="1.2"', SNED = 'stroke="' + F.mork + '" stroke-width="2.4"';
  function tick(x, y) { return lin(x - 5, y + 5, x + 5, y - 5, SNED); }
  /* Måttlinje med hjälplinjer. Siffran står ovanför linjen, eller till vänster när den är lodrät */
  function matt(x1, y1, x2, y2, s, fran) {
    var vag = Math.abs(y1 - y2) < 0.1, o = lin(x1, y1, x2, y2, TUNN) + tick(x1, y1) + tick(x2, y2), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (fran !== undefined) o += vag ? lin(x1, fran, x1, y1 + (y1 > fran ? 6 : -6), TUNN) + lin(x2, fran, x2, y2 + (y1 > fran ? 6 : -6), TUNN) : lin(fran, y1, x1 + (x1 > fran ? 6 : -6), y1, TUNN) + lin(fran, y2, x2 + (x1 > fran ? 6 : -6), y2, TUNN);
    return o + (vag ? text(mx, my - 6, s, 'text-anchor="middle"') : text(0, 0, s, 'text-anchor="middle" transform="translate(' + r1(mx - 6) + " " + r1(my) + ') rotate(-90)"'));
  }
  /* Tjockleken på en lodrät vägg: måttlinjen dras ut åt sidan så att siffran får plats */
  function tjock(x1, x2, y, s) { return lin(x1 - 10, y, x2 + 46, y, TUNN) + tick(x1, y) + tick(x2, y) + text(x2 + 28, y - 6, s, 'text-anchor="middle"'); }
  function rumytor(H) { var r = K.ram(K.innanfor(H.ytter, H.vagg)), x = r.x, U = []; H.inner.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (w) { U.push({ x: x, y: r.y, b: w.x - x, h: r.h }); x = w.x + w.b; }); U.push({ x: x, y: r.y, b: r.x + r.b - x, h: r.h }); return U; }
  function svg(W, H, fs, namn, inre) { var id = "ars" + (++uid); return '<svg viewBox="0 0 ' + W + " " + Math.round(H) + '" role="img" aria-labelledby="' + id + '" font-family="Arial,Helvetica,sans-serif" font-size="' + fs + '" fill="' + F.mork + '"><title id="' + id + '">' + esc(namn) + '</title><defs><pattern id="' + id + 'm" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="' + F.ytA + '"/><line x1="0" y1="0" x2="0" y2="9" stroke="' + F.bla + '" stroke-width="2"/></pattern><pattern id="' + id + 'n" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="11" height="11" fill="' + F.ytB + '"/><line x1="0" y1="0" x2="0" y2="11" stroke="#836344" stroke-width="1.6"/></pattern><pattern id="' + id + 'h" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0L10 10M10 0L0 10" stroke="#754646" stroke-width="1.3"/></pattern></defs>' + inre.replace(/url\(#(m|n|h)\)/g, "url(#" + id + "$1)") + "</svg>"; }
  /* Plan över ett hus. o: linje (mm in från utsidan), med (ytor som ingår), delar, helhal, snittlinje */
  function plan(H, o) {
    o = o || {}; var W = smal() ? 400 : o.W || 660, fs = smal() ? 17 : 16, r = K.ram(H.ytter), hal = K.hal(H.ytter), mv = 54, mh = hal ? 54 : 16, mt = hal ? 40 : 14, mb = 46, k = Math.min((W - mv - mh) / r.b, 430 / r.h), bw = r.b * k, x0 = mv + (W - mv - mh - bw) / 2, y0 = mt, t = function (p) { return [x0 + (p[0] - r.x) * k, y0 + (p[1] - r.y) * k]; }, Hh = y0 + r.h * k + mb, inne = K.innanfor(H.ytter, H.vagg), g = "", X = function (x) { return t([x, 0])[0]; }, Y = function (y) { return t([0, y])[1]; };
    function yta(id) { return o.med && o.med[id] ? "url(#m)" : null; }
    g += '<path data-yta="yttervagg" fill-rule="evenodd" d="M' + pt(H.ytter, t).replace(/ /g, "L") + "ZM" + pt(inne, t).replace(/ /g, "L") + 'Z" fill="' + (yta("yttervagg") || F.vagg) + '"/>';
    if (H.inner.length) rumytor(H).forEach(function (q, i) { g += '<rect data-yta="rum' + (i + 1) + '" x="' + r1(X(q.x)) + '" y="' + r1(Y(q.y)) + '" width="' + r1(q.b * k) + '" height="' + r1(q.h * k) + '" fill="' + (yta("rum" + (i + 1)) || "#fff") + '"/>'; }); else g += '<polygon points="' + pt(inne, t) + '" fill="#fff"/>';
    if (o.linje !== undefined && o.linje !== null && !o.delar && !o.helhal && o.yta !== false) g += '<polygon points="' + pt(K.innanfor(H.ytter, o.linje), t) + '" fill="url(#m)" opacity=".75" pointer-events="none"/>';
    H.inner.forEach(function (w) { g += '<rect data-yta="innervagg" x="' + r1(X(w.x)) + '" y="' + r1(Y(w.y)) + '" width="' + r1(w.b * k) + '" height="' + r1(w.h * k) + '" fill="' + (yta("innervagg") || (o.linje !== undefined && o.linje !== null && o.yta !== false ? "none" : F.vagg)) + '" stroke="' + F.mork + '" stroke-width="2.4"/>'; });
    if (o.delar) o.delar.forEach(function (d, i) { g += '<polygon points="' + pt(d.form, t) + '" fill="url(#' + (i ? "n" : "m") + ')"/>'; });
    if (o.helhal) { var q = K.ram(o.helhal.form), hh = o.helhal.hal; g += '<polygon points="' + pt(o.helhal.form, t) + '" fill="url(#m)"/><rect x="' + r1(X(hh.x)) + '" y="' + r1(Y(hh.y)) + '" width="' + r1(hh.b * k) + '" height="' + r1(hh.h * k) + '" fill="url(#h)"/><rect x="' + r1(X(q.x)) + '" y="' + r1(Y(q.y)) + '" width="' + r1(q.b * k) + '" height="' + r1(q.h * k) + '" fill="none" stroke="' + F.linje + '" stroke-width="2.5" stroke-dasharray="9 5"/>'; }
    g += '<g fill="none" stroke="' + F.mork + '" stroke-width="3" pointer-events="none"><polygon points="' + pt(H.ytter, t) + '"/><polygon points="' + pt(inne, t) + '"/></g>';
    if (o.linje !== undefined && o.linje !== null) g += '<polygon points="' + pt(K.innanfor(H.ytter, o.linje), t) + '" fill="none" stroke="' + F.linje + '" stroke-width="4" pointer-events="none"/>';
    /* mått */
    var B = r.y + r.h, R = r.x + r.b, yb = Y(B) + 30, xl = X(r.x) - 26;
    if (!hal) g += matt(X(r.x), yb, X(R), yb, K.mm(r.b), Y(B) + 4) + matt(xl, Y(r.y), xl, Y(B), K.mm(r.h), X(r.x) - 4);
    else {
      var ned = hal.y > r.y, hog = hal.x > r.x, xs = hog ? [r.x, hal.x, R] : [r.x, hal.x + hal.b, R], ys = ned ? [r.y, hal.y, B] : [r.y, hal.y + hal.h, B], y1 = ned ? yb : Y(r.y) - 16, y2 = ned ? Y(r.y) - 16 : yb, xk = hog ? X(R) + 34 : xl, xt = hog ? xl : X(R) + 34;
      g += matt(X(xs[0]), y1, X(xs[1]), y1, K.mm(xs[1] - xs[0]), ned ? Y(B) + 4 : Y(r.y) - 4) + matt(X(xs[1]), y1, X(xs[2]), y1, K.mm(xs[2] - xs[1]), ned ? Y(B) + 4 : Y(r.y) - 4) + matt(X(r.x), y2, X(R), y2, K.mm(r.b), ned ? Y(r.y) - 4 : Y(B) + 4);
      g += matt(xk, Y(ys[0]), xk, Y(ys[1]), K.mm(ys[1] - ys[0]), hog ? X(R) + 4 : X(r.x) - 4) + matt(xk, Y(ys[1]), xk, Y(ys[2]), K.mm(ys[2] - ys[1]), hog ? X(R) + 4 : X(r.x) - 4) + matt(xt, Y(r.y), xt, Y(B), K.mm(r.h), hog ? X(r.x) - 4 : X(R) + 4);
    }
    var kant = H.ytter.map(function (p, i) { return [p, H.ytter[(i + 1) % H.ytter.length]]; }).filter(function (e) { return e[0][0] === r.x && e[1][0] === r.x; })[0], ym = Y(kant[0][1] * 0.7 + kant[1][1] * 0.3);
    if (o.matt !== false) { g += tjock(X(r.x), X(r.x + H.vagg), ym, K.mm(H.vagg)); H.inner.forEach(function (w) { g += tjock(X(w.x), X(w.x + w.b), ym, K.mm(w.b)); }); }
    if (H.inner.length) rumytor(H).forEach(function (q, i) { g += '<text pointer-events="none" x="' + r1(X(q.x + q.b / 2)) + '" y="' + r1(Y(q.y + q.h * 0.42)) + '" text-anchor="middle" stroke="#fff" stroke-width="5" paint-order="stroke">' + esc(H.rum[i] || "Rum " + (i + 1)) + "</text>"; });
    if (o.delar) o.delar.forEach(function (d, i) { var q = d.ram, c = [q.x + q.b / 2, q.y + q.h / 2]; if (!d.rektangel && hal) c = [hal.x > r.x ? q.x + q.b * 0.22 : q.x + q.b * 0.78, q.y + q.h / 2]; g += '<text pointer-events="none" x="' + r1(X(c[0])) + '" y="' + r1(Y(c[1]) + 10) + '" text-anchor="middle" font-size="28" font-weight="bold" stroke="#fff" stroke-width="7" paint-order="stroke">' + "AB"[i] + "</text>"; });
    if (o.snitt) { var a = o.snitt; g += a.r === "lod" ? lin(X(a.p), Y(r.y) - 8, X(a.p), Y(B) + 8, 'stroke="' + F.linje + '" stroke-width="4" stroke-dasharray="12 6"') + '<circle cx="' + r1(X(a.p)) + '" cy="' + r1(Y(r.y + r.h / 2)) + '" r="11" fill="' + F.linje + '" stroke="#fff" stroke-width="3"/>' : lin(X(r.x) - 8, Y(a.p), X(R) + 8, Y(a.p), 'stroke="' + F.linje + '" stroke-width="4" stroke-dasharray="12 6"') + '<circle cx="' + r1(X(r.x + r.b / 2)) + '" cy="' + r1(Y(a.p)) + '" r="11" fill="' + F.linje + '" stroke="#fff" stroke-width="3"/>'; }
    return { svg: svg(W, Hh, fs, o.namn || "Plan", g), W: W, tillMm: function (x, y) { return [r.x + (x - x0) / k, r.y + (y - y0) / k]; } };
  }
  function bild(rita) { var y = el("div", "pv-bild ar-bild"), sen; y.rita = function () { sen = rita(); y.innerHTML = sen.svg; y.plan = sen; if (y.efter) y.efter(); }; y.rita(); BILDER.push(y); return y; }
  var BILDER = [], var_ = smal(); window.addEventListener("resize", function () { if (smal() !== var_) { var_ = smal(); BILDER.forEach(function (b) { if (b.isConnected) b.rita(); }); } });
  function dra(y, cb) { /* dra i bilden med mus eller finger. Reglaget gör samma sak från tangentbordet */
    function p(e) { var s = y.querySelector("svg").getBoundingClientRect(), z = y.plan.W / s.width; cb(y.plan.tillMm((e.clientX - s.left) * z, (e.clientY - s.top) * z)); }
    y.classList.add("ar-dras"); y.addEventListener("pointerdown", function (e) { if (y.last && y.last()) return; y.drar = true; try { y.setPointerCapture(e.pointerId); } catch (f) {} p(e); }); y.addEventListener("pointermove", function (e) { if (y.drar) p(e); }); ["pointerup", "pointercancel"].forEach(function (n) { y.addEventListener(n, function () { y.drar = false; }); });
  }

  /* ---------- svarsfält med diagnos ---------- */
  /* q: id, etikett, enhet, ratt, fel (lista), tol, losning, vidRatt, visa (talformat) */
  function falt(q) {
    var d = el("div", "ar-falt"), id = "ar" + (++uid), l = el("label", null, q.etikett), i = el("input"), s = status(), n = 0, facit = null, tal = q.visa || function (v) { return K.tal(v); };
    l.htmlFor = id; i.id = id; i.type = "text"; i.setAttribute("inputmode", "decimal"); i.autocomplete = "off"; i.className = "ar-in";
    function fel(t, v) { rakna(t.typ, q.id + ":" + v); if (t.aven) rakna(t.aven, q.id + ":" + v + ":2"); sag(s, "fel", "<p><strong>" + TYP[t.typ] + ".</strong> " + esc(t.text) + "</p>"); }
    function kolla() {
      var v = K.las(i.value); if (isNaN(v)) { sag(s, "", "<p>Skriv ett tal, till exempel " + (q.enhet === "mm" ? "5400" : "24,50") + ".</p>"); i.focus(); return; }
      var r = K.diagnos(v, q.ratt, q.fel, q.tol || M.tolerans); i.setAttribute("aria-invalid", r.ratt ? "false" : "true");
      if (r.ratt) { sag(s, "ok", "<p><strong>Rätt.</strong> " + (q.losning || "") + "</p>"); d.classList.add("klar"); if (facit) facit.hidden = true; if (q.vidRatt) q.vidRatt(v, s); return; }
      n++; if (n >= 2) facit.hidden = false;
      if (r.fel && r.fel.length > 1) {
        sag(s, "fel", "<p><strong>Det finns " + (r.fel.length === 2 ? "två" : "flera") + " sätt att få " + tal(v) + ".</strong> Hur gjorde du?</p>"); var g = el("div", "pv-rad"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Hur gjorde du?");
        r.fel.forEach(function (t) { g.appendChild(knapp(t.hur, function () { fel(t, v); i.focus(); })); }); g.appendChild(knapp("Något annat", function () { okant(v, r.fel[0].varde > q.ratt); })); s.appendChild(g); return;
      }
      if (r.fel) fel(r.fel[0], v); else okant(v, r.stort);
    }
    function okant(v, stort) { sag(s, "fel", "<p><strong>" + tal(v) + " är för " + (stort ? "stort" : "litet") + "</strong>, och jag ser inte vilket steg som brast. Gå igenom dem i ordning:</p><ol><li>Är måtten rätt avlästa, och i meter?</li><li>Går gränsen där den ska?</li><li>Är allt med exakt en gång?</li></ol>"); }
    i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); kolla(); } });
    facit = knapp("Visa lösningen", function () { sag(s, "", "<p><strong>" + tal(q.ratt) + " " + q.enhet + ".</strong> " + (q.losning || "") + "</p>"); facit.hidden = true; if (q.vidVisa) q.vidVisa(); else if (q.vidRatt) q.vidRatt(null, s); }); facit.hidden = true;
    var tn = 0, tips = q.tips ? knapp("Ledtråd", function () { sag(s, "", "<p><strong>Ledtråd " + (tn + 1) + " av " + q.tips.length + ".</strong> " + q.tips[tn] + "</p>"); if (tn < q.tips.length - 1) tn++; }) : null;
    lagg(d, l, lagg(el("div", "ar-rad"), i, el("span", "ar-enhet", q.enhet), huvud("Kontrollera", kolla), tips, facit), s); d.falt = i; return d;
  }
  /* Rimlighet först: uppskatta innan du räknar */
  function gissa(ut, H, vad, tak, text_) {
    var d = el("div", "ar-falt"), id = "ar" + (++uid), l = el("label", null, text_), i = el("input"), s = status(), g = { v: null }; l.htmlFor = id; i.id = id; i.type = "text"; i.setAttribute("inputmode", "decimal"); i.autocomplete = "off"; i.className = "ar-in";
    function ok() { var v = K.las(i.value); if (isNaN(v) || v <= 0) { sag(s, "", "<p>Skriv en gissning i hela kvadratmeter.</p>"); return; } if (v > tak * 1.02) { sag(s, "fel", "<p>Kan det stämma? Hela ytan ryms i en rektangel på " + K.tal(tak, 0) + " m². Gissa igen.</p>"); return; } g.v = v; sag(s, "ok", "<p>Din gissning, " + K.tal(v, 0) + " m², är sparad. Du jämför när du har räknat.</p>"); if (g.klar) g.klar(); }
    i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ok(); } }); lagg(d, l, lagg(el("div", "ar-rad"), i, el("span", "ar-enhet", "m²"), huvud("Spara gissningen", ok)), s); ut.appendChild(d);
    g.jamfor = function (ratt) { if (g.v === null) return ""; var p = Math.round(Math.abs(g.v - ratt) / ratt * 100); return " Du gissade " + K.tal(g.v, 0) + " m², " + (p <= 10 ? "nära nog för att fånga ett grovt fel." : p + " procent ifrån. Vad missade du i uppskattningen?"); }; return g;
  }
  function valj(ut, L, etikett, bygg) {
    var inre = el("div"), r = rad(etikett, L.map(function (h, i) { return [i, h.namn]; }), 0, function (i) { inre.textContent = ""; bygg(inre, L[i], i, nasta(i)); });
    function nasta(i) { return function (s) { if (i + 1 >= L.length) return; s.appendChild(knapp("Ta " + L[i + 1].namn + " →", function () { r.querySelectorAll("button")[i + 1].click(); r.scrollIntoView({ block: "center" }); r.querySelectorAll("button")[i + 1].focus(); })); }; }
    lagg(ut, r, inre); bygg(inre, L[0], 0, nasta(0));
  }
  /* Bilden till vänster och stegen till höger på bred skärm, så att ritningen syns medan man räknar */
  function tva(d, y, hint) { var v = lagg(el("div", "ar-fig"), y, el("p", "hint", hint)), h = el("div", "ar-stegen"); d.appendChild(lagg(el("div", "ar-tva"), v, h)); return h; }

  /* Löst exempel: bilden till vänster, ett steg i taget till höger */
  function genomgang(ut, T, ritaSteg) {
    var i = 0, y = bild(function () { return ritaSteg(i); }), d = el("div"), h = el("h4", "ar-exh"), p = el("p", "ar-ext"), ba = knapp("← Tillbaka", function () { i--; vis(); }), fr = knapp("Nästa →", function () { i++; vis(); }); d.setAttribute("role", "status");
    function vis() { h.textContent = (i + 1) + " av " + T.length + ". " + T[i][0]; p.innerHTML = T[i][1]; ba.disabled = i === 0; fr.disabled = i === T.length - 1; y.rita(); }
    lagg(d, h, p); ut.appendChild(lagg(el("div", "ar-tva ar-ex"), lagg(el("div"), y), lagg(el("div"), d, lagg(el("div", "pv-rad"), ba, fr)))); vis();
  }

  /* ---------- A. Vad räknas med? ---------- */
  var OVN = {};
  OVN.A = function (ut) {
    var H = M.A, f = K.facit(H), Y = [["yttervagg", "Ytterväggen"], ["innervagg", "Innerväggen"], ["rum1", H.rum[0]], ["rum2", H.rum[1]]], R = { BTA: ["yttervagg", "innervagg", "rum1", "rum2"], BOA: ["innervagg", "rum1", "rum2"], RUM: ["rum1", "rum2"] }, NAMN = { BTA: "BTA", BOA: "BOA", RUM: "Summa rumsareor" }, vad = "BTA", med = {}, gjort = {}, forsok = {};
    var a = steg(ut, 1, "Markera det som räknas"), st = status(), lista = el("div", "pv-rad ar-ytor"), y = bild(function () { return plan(H, { med: med, matt: false, namn: "Plan över ett hus med yttervägg, en innervägg och två rum. " + Y.map(function (q) { return q[1] + (med[q[0]] ? " är markerad" : " är inte markerad"); }).join(", ") + "." }); });
    lista.setAttribute("role", "group"); lista.setAttribute("aria-label", "Ytor i planen");
    var kn = {}; Y.forEach(function (q) { kn[q[0]] = knapp(q[1], function () { vand(q[0]); }); kn[q[0]].setAttribute("aria-pressed", "false"); lista.appendChild(kn[q[0]]); });
    function vand(id) { med[id] = !med[id]; kn[id].setAttribute("aria-pressed", med[id] ? "true" : "false"); y.rita(); sag(st, "", ""); }
    y.addEventListener("click", function (e) { var id = e.target.getAttribute && e.target.getAttribute("data-yta"); if (id) vand(id); });
    var klar = el("p", "ar-klar"); klar.setAttribute("role", "status");
    lagg(a, el("p", null, "Välj ett begrepp. Klicka sedan på de ytor som ska räknas med, i planen eller på knapparna."), rad("Begrepp", [["BTA", "BTA"], ["BOA", "BOA"], ["RUM", "Summa rumsareor"]], "BTA", function (v) { vad = v; med = {}; Y.forEach(function (q) { kn[q[0]].setAttribute("aria-pressed", "false"); }); y.rita(); sag(st, "", ""); }), y, lista);
    var VARFOR = { yttervagg: { med: "Ytterväggen räknas med i BTA, som mäts till utsidan.", BOA: "Ytterväggen ska inte vara med. BOA mäts till insidan.", RUM: "Ytterväggen är inte golv i något rum." }, innervagg: { med: "Innerväggen ska vara med. " + "I BOA räknas innerväggar inom bostaden, och i BTA räknas allt innanför utsidan.", RUM: "Innerväggen är inte golv i något rum." }, rum: { med: "Alla rum ska vara med." } };
    lagg(a, lagg(el("p"), huvud("Kontrollera", function () {
      var ska = R[vad], T = []; Y.forEach(function (q) { var i = ska.indexOf(q[0]) > -1, m = !!med[q[0]]; if (i === m) return; var v = VARFOR[q[0].replace(/\d/, "")]; T.push(i ? v.med : v[vad]); }); T = T.filter(function (x, i) { return T.indexOf(x) === i; });
      if (!T.length) { gjort[vad] = 1; var n = Object.keys(gjort).length; sag(st, "ok", "<p><strong>Rätt.</strong> " + { BTA: "Allt innanför utsidan räknas: ytterväggar, innerväggar och rum.", BOA: "Rummen och innerväggen räknas, men inte ytterväggen.", RUM: "Bara golvet i rummen. Används här för att jämföra med BOA." }[vad] + "</p>"); klar.textContent = n < 3 ? "Klart: " + Object.keys(gjort).map(function (k) { return NAMN[k]; }).join(", ") + ". " + (3 - n) + " kvar." : "Alla tre är klara."; if (n === 3) b.oppna(); return; }
      forsok[vad] = (forsok[vad] || 0) + 1; rakna("grans", "A:" + vad + ":" + forsok[vad]); sag(st, "fel", "<p><strong>Gränsfel.</strong></p><ul>" + T.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>");
    })), st, klar);
    var b = steg(ut, 2, "Flytta mätlinjen", true), o = 0, gis = el("div"), dr = el("div"); dr.hidden = true;
    lagg(b, el("p", null, "Ytterväggen är bara " + H.vagg + " mm tjock. Gissa först: hur mycket skiljer BTA och BOA i det här huset?"), rad("Gissa", [[1, "ungefär 1 m²"], [3, "ungefär 3 m²"], [9, "ungefär 9 m²"]], null, function (v) { sag(gs, "", "<p>Du gissade " + v + " m². Dra linjen från utsidan till insidan och se vad som händer.</p>"); gis.v = v; dr.hidden = false; }));
    var gs = status(), sl = status(), y2 = bild(function () { return plan(H, { linje: o, matt: false, namn: "Samma plan med en mätlinje " + o + " mm in från ytterväggens utsida. Arean innanför är " + K.tal(K.m2(K.yta(K.innanfor(H.ytter, o)))) + " kvadratmeter." }); });
    var rg = reglage("Mätlinjens läge i väggen:", 0, H.vagg, 10, 0, function (v) { return v === 0 ? "utsidan" : v === H.vagg ? "insidan" : v === H.vagg / 2 ? "väggens mitt" : v + " mm in"; }, function (v) { o = v; y2.rita(); vis(); }), nadd = {};
    function vis() {
      var A = K.m2(K.yta(K.innanfor(H.ytter, o))), t = "Här mäter du till ett ställe inne i väggen. Ingen av areorna i övningen mäts dit."; if (o === 0) t = "Det här är <strong>BTA</strong>."; if (o === H.vagg) t = "Det här är <strong>BOA</strong>, så länge innerväggen får vara kvar."; if (o === H.vagg / 2) t = "Mitt i väggen. Varken BTA eller BOA mäts hit.";
      nadd[o] = 1; if (o === H.vagg && gis.v) { t += " Skillnaden mot BTA är " + K.tal(f.BTA) + " − " + K.tal(f.BOA) + " = " + K.tal(f.BTA - f.BOA) + " m². " + (gis.v === 9 ? "Bra gissat." : "Större än du trodde? Väggen är tunn men lång: den går runt hela huset."); klart("A"); }
      sag(sl, "", '<p class="ar-stor">' + K.tal(A) + " m²</p><p>" + t + "</p>");
    }
    lagg(dr, y2, rg, rad("Hoppa till", [[0, "Utsidan"], [H.vagg / 2, "Mitten"], [H.vagg, "Insidan"]], null, function (v) { rg.satt(v); }), sl); lagg(b, gs, dr); vis();
  };

  /* ---------- B. Rektangulärt hus ---------- */
  OVN.Bex = function (ut) {
    var H = M.Bex, f = K.facit(H), r = K.ram(H.ytter), v = H.vagg, w = H.inner[0], L = K.meter, iL = r.b - 2 * v, iB = r.h - 2 * v;
    var T = [
      ["Läs ritningen", null, "Huset är " + K.mm(r.b) + " × " + K.mm(r.h) + " utvändigt. Ytterväggen är " + v + " och innerväggen " + w.b + ". Måtten är i millimeter, så i meter blir det " + L(r.b) + " och " + L(r.h) + "."],
      ["Uppskatta", null, L(r.b).replace(/,0$/, "") + " × " + L(r.h).replace(/,0$/, "") + " är ungefär " + Math.round(f.BTA) + " m². BOA måste bli mindre än så, eftersom väggarna ska bort."],
      ["Välj gräns för BTA", 0, "BTA mäts till utsidan. Måtten på ritningen går redan dit, så inget ska dras av: " + L(r.b) + " · " + L(r.h) + " = <strong>" + K.tal(f.BTA) + " m²</strong>."],
      ["Välj gräns för BOA", v, "BOA mäts till insidan. Det sitter en vägg i varje ände, så väggen ska bort två gånger på längden och två gånger på bredden."],
      ["Räkna BOA", v, "Längd: " + L(r.b) + " − 2 · " + L(v) + " = " + L(iL) + " m. Bredd: " + L(r.h) + " − 2 · " + L(v) + " = " + L(iB) + " m. BOA: " + L(iL) + " · " + L(iB) + " = <strong>" + K.tal(f.BOA) + " m²</strong>. Innerväggen är kvar."],
      ["Räkna rummen", v, "Innerväggen tar " + L(w.b) + " · " + L(w.h) + " = " + K.tal(K.m2(w.b * w.h)) + " m². Rummens golv är " + K.tal(f.BOA) + " − " + K.tal(K.m2(w.b * w.h)) + " = <strong>" + K.tal(f.RUM) + " m²</strong>."],
      ["Rimligt?", v, "BTA " + K.tal(f.BTA) + ", BOA " + K.tal(f.BOA) + ", rummen " + K.tal(f.RUM) + ". Ordningen ska alltid vara den: störst utvändigt, minst golv. Och BOA ligger under uppskattningen, som väntat."]
    ];
    genomgang(ut, T.map(function (q) { return [q[0], q[2]]; }), function (i) { return plan(H, { W: 500, linje: T[i][1], namn: "Exempelhuset, " + K.mm(r.b) + " gånger " + K.mm(r.h) + " utvändigt, yttervägg " + v + ", innervägg " + w.b + "." + (T[i][1] === null ? "" : T[i][1] ? " Mätlinjen går vid ytterväggens insida." : " Mätlinjen går vid ytterväggens utsida.") }); });
  };
  function lasMatt(ut, H, id, hjalp, vidare) {   /* steg: hitta rätt mått */
    var r = K.ram(H.ytter), Q = [["Husets längd, utvändigt", r.b], ["Husets bredd, utvändigt", r.h], ["Ytterväggens tjocklek", H.vagg]].concat(H.inner.length ? [["Innerväggens tjocklek", H.inner[0].b]] : []), g = el("div", "ar-las"), s = status(), n = 0;
    var I = Q.map(function (q, i) { var l = el("label", null, q[0]), x = el("input"), a = "ar" + (++uid); l.htmlFor = a; x.id = a; x.type = "text"; x.setAttribute("inputmode", "numeric"); x.autocomplete = "off"; x.className = "ar-in"; if (hjalp && i === 0) { x.value = q[1]; x.readOnly = true; } lagg(g, lagg(el("div", "ar-lasf"), l, lagg(el("span", "ar-rad"), x, el("span", "ar-enhet", "mm")))); return x; });
    function kolla() {
      var T = []; Q.forEach(function (q, i) { var v = K.las(I[i].value), fel = Math.abs(v - q[1]) > 0.5; I[i].setAttribute("aria-invalid", fel ? "true" : "false"); if (!fel) return; if (isNaN(v)) { T.push("<strong>" + q[0] + ":</strong> fyll i måttet."); return; } rakna("las", id + ":las:" + i + ":" + v); var o = Q.filter(function (z) { return z[1] === v; })[0]; T.push("<strong>" + q[0] + ":</strong> " + (o ? v + " är " + o[0].charAt(0).toLowerCase() + o[0].slice(1) + "." : Math.abs(v * 1000 - q[1]) < 0.5 ? "rätt mått, men skriv det i millimeter, som på ritningen." : "följ måttlinjen till de två snedstrecken och se vad de pekar på.")); });
      if (T.length) { n++; sag(s, "fel", "<ul><li>" + T.join("</li><li>") + "</li></ul>"); if (n > 1) vs.hidden = false; } else { sag(s, "ok", "<p><strong>Rätt avläst.</strong></p>"); vs.hidden = true; vidare(); }
    }
    var vs = knapp("Visa måtten", function () { Q.forEach(function (q, i) { I[i].value = q[1]; }); kolla(); }); vs.hidden = true; g.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); kolla(); } });
    lagg(ut, g, lagg(el("div", "pv-rad"), huvud("Kontrollera måtten", kolla), vs), s);
  }
  function valjGrans(ut, H, id, y, vidare) {   /* steg: var går mätlinjen för BOA? */
    var o = null, iv = null, s = status(), n = 0, inn = H.inner.length > 0;
    lagg(ut, rad("Mätlinje", [[0, "Utsidan"], [H.vagg / 2, "Mitten"], [H.vagg, "Insidan"]], null, function (v) { o = v; y.linje = v; y.rita(); sag(s, "", ""); }), inn ? rad("Innerväggen", [[true, "Räknas med"], [false, "Dras av"]], null, function (v) { iv = v; sag(s, "", ""); }) : null);
    lagg(ut, lagg(el("p"), huvud("Kontrollera gränsen", function () {
      if (o === null || (inn && iv === null)) { sag(s, "", "<p>Välj " + (o === null ? "var mätlinjen går" : "vad som händer med innerväggen") + " först.</p>"); return; }
      var T = []; if (o === 0) T.push("Utsidan ger BTA. BOA mäts till ytterväggarnas insida."); if (o === H.vagg / 2) T.push("Varken BTA eller BOA mäts till väggens mitt. BOA mäts till insidan."); if (inn && !iv) T.push("Drar du av innerväggen får du summan av rummen. I BOA räknas innerväggar inom bostaden med.");
      if (T.length) { n++; rakna("grans", id + ":grans:" + n); sag(s, "fel", "<p><strong>Gränsfel.</strong> " + T.join(" ") + "</p>"); return; }
      sag(s, "ok", "<p><strong>Rätt gräns.</strong> BOA mäts till insidan" + (inn ? ", och innerväggen är kvar." : ".") + "</p>"); vidare();
    })), s);
  }
  OVN.B = function (ut) {
    valj(ut, M.B, "Välj hus", function (d, H, nr, nasta) {
      var f = K.facit(H), r = K.ram(H.ytter), v = H.vagg, L = K.meter, id = "B" + nr, iL = r.b - 2 * v, iB = r.h - 2 * v, iv = K.innervagg(H), w = H.inner[0], y = bild(function () { return plan(H, { W: 500, linje: y ? y.linje : null, namn: H.namn + ": rektangulärt hus, " + K.mm(r.b) + " gånger " + K.mm(r.h) + " utvändigt. Yttervägg " + v + ". En innervägg, " + w.b + " tjock, går tvärs över hela husets inre bredd." }); });
      d = tva(d, y, "Bara de mått som behövs för arean är utsatta. Alla mått är i mm.");
      var a = steg(d, 1, "Uppskatta"), g = gissa(a, H, "BOA", f.BTA, "Ungefär hur stor är BOA?"), b = steg(d, 2, "Läs ritningen", true), c = steg(d, 3, "Välj gräns för BOA", true), e = steg(d, 4, "Räkna", true), kl = {};
      g.klar = function () { b.oppna(); }; lasMatt(b, H, id, H.hjalp, function () { c.oppna(); }); valjGrans(c, H, id, y, function () { e.oppna(); });
      if (H.hjalp) {   /* delvis löst: fyll i luckorna */
        var lu = el("div", "ar-lucka"), ls = status(), G = [["Inre längd", r.b, iL], ["Inre bredd", r.h, iB]].map(function (q) { var p = el("div", "ar-lrad"), x = el("input", "ar-in"), z = el("input", "ar-in"); [[x, "väggens tjocklek i meter"], [z, "resultat i meter"]].forEach(function (k) { k[0].type = "text"; k[0].setAttribute("inputmode", "decimal"); k[0].autocomplete = "off"; k[0].setAttribute("aria-label", q[0] + ", " + k[1]); }); lagg(p, el("strong", null, q[0] + ":"), el("span", null, L(q[1]) + " − 2 ·"), x, el("span", null, "="), z, el("span", null, "m")); lu.appendChild(p); return [q, x, z]; });
        lagg(e, el("p", null, "Börja med de inre måtten. Fyll i luckorna."), lu, lagg(el("p"), huvud("Kontrollera luckorna", function () {
          var T = []; G.forEach(function (q) { var a1 = K.las(q[1].value), a2 = K.las(q[2].value), n = q[0][0], ute = q[0][1] / 1000, inne = q[0][2] / 1000, t = v / 1000; q[1].setAttribute("aria-invalid", Math.abs(a1 - t) > 1e-6 ? "true" : "false"); q[2].setAttribute("aria-invalid", Math.abs(a2 - inne) > 1e-6 ? "true" : "false");
            if (isNaN(a1) || isNaN(a2)) { T.push(n + ": fyll i båda luckorna."); return; } if (Math.abs(a1 - v) < 1e-6) { rakna("las", id + ":l1" + n); T.push(n + ": " + v + " mm är " + L(v) + " m."); } else if (Math.abs(a1 - t) > 1e-6) { rakna("las", id + ":l2" + n + a1); T.push(n + ": här ska ytterväggens tjocklek stå, i meter."); } else if (Math.abs(a2 - (ute - t)) < 1e-6) { rakna("rakna", id + ":l3" + n); T.push(n + ": du drog av väggen en gång. Det står 2 · " + L(v) + ", alltså " + L(2 * v) + "."); } else if (Math.abs(a2 - inne) > 1e-6) { rakna("rakna", id + ":l4" + n + a2); T.push(n + ": räkna " + L(q[0][1]) + " − " + L(2 * v) + " en gång till."); } });
          if (T.length) sag(ls, "fel", "<ul><li>" + T.join("</li><li>") + "</li></ul>"); else sag(ls, "ok", "<p><strong>Rätt.</strong> Använd dem när du räknar BOA.</p>");
        })), ls);
      }
      function klarFor(k) { return function (tal, s) { kl[k] = 1; if (k === "BOA" && tal !== null) s.firstChild.insertAdjacentText("beforeend", g.jamfor(f.BOA)); if (kl.BTA && kl.BOA && kl.RUM) { klart("B"); sag(sl, "ok", "<p><strong>" + esc(H.namn) + " är klart.</strong> " + (nr === 0 && M.B.length > 1 ? "I nästa hus är stegen desamma, men utan hjälp." : "Nu kan du gå vidare till C.") + "</p>"); nasta(sl); } }; }
      var sl = status();
      lagg(e, falt({ id: id + ":BTA", etikett: "BTA", enhet: "m²", ratt: f.BTA, fel: K.felen(H, "BTA"), losning: L(r.b) + " · " + L(r.h) + " = " + K.tal(f.BTA) + " m².", vidRatt: klarFor("BTA") }), falt({ id: id + ":BOA", etikett: "BOA", enhet: "m²", ratt: f.BOA, fel: K.felen(H, "BOA"), losning: L(iL) + " · " + L(iB) + " = " + K.tal(f.BOA) + " m².", vidRatt: klarFor("BOA") }), falt({ id: id + ":RUM", etikett: "Summa rumsareor", enhet: "m²", ratt: f.RUM, fel: K.felen(H, "RUM"), losning: K.tal(f.BOA) + " − " + L(w.b) + " · " + L(w.h) + " = " + K.tal(f.BOA) + " − " + K.tal(K.m2(iv)) + " = " + K.tal(f.RUM) + " m².", vidRatt: klarFor("RUM") }), sl);
    });
  };

  /* ---------- C. L-format hus ---------- */
  OVN.C = function (ut) {
    valj(ut, M.C, "Välj hus", function (d, H, nr, nasta) {
      var f = K.facit(H), r = K.ram(H.ytter), hu = K.hal(H.ytter), v = H.vagg, L = K.meter, id = "C" + nr, inne = K.innanfor(H.ytter, v), ri = K.ram(inne), hi = K.hal(inne), satt = "delar", rikt = "lod", pos = Math.round((ri.x + ri.b * (hi.x > ri.x ? 0.35 : 0.7)) / 50) * 50, last = false, gjort = {}, klarBOA = false;
      var y = bild(function () { var o = { W: 500, linje: y && y.linje !== undefined ? y.linje : null, namn: H.namn + ": L-format hus, " + K.mm(r.b) + " gånger " + K.mm(r.h) + " utvändigt, där ett hörn på " + K.mm(hu.b) + " gånger " + K.mm(hu.h) + " saknas. Yttervägg " + v + ", inga innerväggar." }; if (y && y.lage === "delar") { o.delar = K.dela(inne, rikt, pos); o.snitt = { r: rikt, p: pos }; o.linje = v; } if (y && y.lage === "hela") { o.helhal = { form: inne, hal: hi }; o.linje = v; } return plan(H, o); });
      d = tva(d, y, "Alla mått är i mm. Ytterväggen är lika tjock runt hela huset.");
      var a = steg(d, 1, "Uppskatta och räkna BTA"), g = gissa(a, H, "BOA", K.m2(r.b * r.h), "Ungefär hur stor är BOA?"), bt = el("div"), c = steg(d, 2, "Välj gräns för BOA", true), e = steg(d, 3, "Dela upp formen", true), m = steg(d, 4, "Räkna BOA", true); bt.hidden = true;
      g.klar = function () { bt.hidden = false; };
      lagg(bt, falt({ id: id + ":BTA", etikett: "BTA", enhet: "m²", ratt: f.BTA, fel: K.felen(H, "BTA"), losning: "Till exempel " + L(r.b) + " · " + L(r.h) + " − " + L(hu.b) + " · " + L(hu.h) + " = " + K.tal(f.BTA) + " m².", vidRatt: function () { c.oppna(); } })); a.appendChild(bt);
      valjGrans(c, H, id, y, function () { e.oppna(); y.lage = "delar"; y.rita(); visaSatt(); });
      /* steg 3: egen uppdelning */
      var ruta = el("div"), sr = rad("Sätt", [["delar", "Dela upp i delar"], ["hela", "Hela minus hörnet"]], "delar", function (s) { satt = s; last = false; y.lage = s; y.rita(); visaSatt(); });
      lagg(e, el("p", null, "Det finns två sätt, och båda är rätt. Välj ett nu. Du provar det andra sedan."), sr, ruta);
      y.last = function () { return y.lage !== "delar" || last; }; dra(y, function (p) { if (y.lage !== "delar") return; flytta(rikt === "lod" ? p[0] : p[1]); });
      var rg = null; function flytta(x) { var lo = rikt === "lod" ? ri.x : ri.y, hi_ = lo + (rikt === "lod" ? ri.b : ri.h); pos = Math.max(lo + 100, Math.min(hi_ - 100, Math.round(x / 50) * 50)); if (rg) rg.satt(pos); }
      function visaSatt() {
        ruta.textContent = ""; m.hidden = true; mr.textContent = ""; var s = status();
        if (satt === "hela") { lagg(ruta, el("p", null, "Den streckade rektangeln är hela ytan, på insidan. Det rutade hörnet finns inte och ska dras av.")); mata([["Hela rektangeln", ri.b, ri.h], ["Hörnet som saknas", hi.b, hi.h]], "−"); return; }
        function bygg() {
          var lo = rikt === "lod" ? ri.x : ri.y, le = rikt === "lod" ? ri.b : ri.h; rg = reglage("Linjens läge:", lo + 100, lo + le - 100, 50, pos, function (x) { return K.mm(x - (rikt === "lod" ? r.x : r.y)) + " mm från husets utsida " + (rikt === "lod" ? "till vänster" : "upptill"); }, function (x) { pos = x; y.rita(); sag(s, "", ""); }); return rg;
        }
        var hall = el("div"); lagg(ruta, el("p", null, "Dra linjen i planen, eller använd reglaget, så att båda delarna blir rektanglar."), rad("Riktning", [["lod", "Lodrät linje"], ["vag", "Vågrät linje"]], rikt, function (q) { rikt = q; pos = Math.round((q === "lod" ? ri.x + ri.b * 0.5 : ri.y + ri.h * 0.5) / 50) * 50; if (pos === (q === "lod" ? hi.horn[0] : hi.horn[1])) pos += 500; hall.textContent = ""; hall.appendChild(bygg()); y.rita(); sag(s, "", ""); }), hall); hall.appendChild(bygg());
        var kk = huvud("Kontrollera uppdelningen", function () {
          var D = K.dela(inne, rikt, pos), sned = D.filter(function (q) { return !q.rektangel; }); if (sned.length) { sag(s, "fel", "<p><strong>Inte än.</strong> Del " + "AB"[D.indexOf(sned[0])] + " är fortfarande L-formad. Linjen måste gå genom innerhörnet, annars finns det inte en längd och en bredd att gånga.</p>"); return; }
          sag(s, "ok", "<p><strong>Två rektanglar.</strong> Nu har varje del en längd och en bredd.</p>"); last = true; ruta.querySelectorAll("button, input").forEach(function (b) { b.disabled = b !== om; }); om.hidden = false; mata(D.map(function (q, i) { return ["Del " + "AB"[i], q.ram.b, q.ram.h]; }), "+");
        }); var om = knapp("Dra om linjen", function () { last = false; visaSatt(); y.rita(); }); om.hidden = true; lagg(ruta, lagg(el("div", "pv-rad"), kk, om), s);
      }
      /* steg 4: mått på delarna och summan */
      var mr = el("div"); m.appendChild(mr);
      function mata(D, tecken) {
        m.oppna(); mr.textContent = ""; var s = status(), g2 = el("div", "ar-las"), I = D.map(function (q) { var p = el("div", "ar-lasf"), x = el("input", "ar-in"), z = el("input", "ar-in"); [[x, "första sidan i meter"], [z, "andra sidan i meter"]].forEach(function (k) { k[0].type = "text"; k[0].setAttribute("inputmode", "decimal"); k[0].autocomplete = "off"; k[0].setAttribute("aria-label", q[0] + ", " + k[1]); }); lagg(p, el("span", "ar-lab", q[0]), lagg(el("span", "ar-rad"), x, el("span", null, "×"), z, el("span", "ar-enhet", "m"))); g2.appendChild(p); return [x, z]; });
        function niva(x) { return x >= 100 ? x : x * 1000; }
        function sida(x, q) { var A = [q[1], q[2]]; for (var i = 0; i < 2; i++) { if (Math.abs(x - A[i] - 2 * v) < 1) return "är måttet till utsidan. Dra av väggen i båda ändar."; if (Math.abs(x - A[i] - v) < 1) return "är " + v + " mm för långt. Är väggen avdragen överallt där den ska?"; if (Math.abs(x - A[i] + v) < 1) return "är " + v + " mm för kort. Vid innerhörnet flyttas båda väggarna lika mycket, så där ändras inte måttet."; } return "stämmer inte. Vilken sida av delen är det du mäter?"; }
        lagg(mr, el("p", null, "Räkna fram sidorna på insidan. Skriv dem i meter."), g2, lagg(el("p"), huvud("Kontrollera sidorna", function () {
          var T = []; D.forEach(function (q, i) { var a1 = K.las(I[i][0].value), a2 = K.las(I[i][1].value); if (isNaN(a1) || isNaN(a2)) { T.push("<strong>" + q[0] + ":</strong> fyll i båda sidorna."); return; } a1 = niva(a1); a2 = niva(a2); if ((Math.abs(a1 - q[1]) < 1 && Math.abs(a2 - q[2]) < 1) || (Math.abs(a1 - q[2]) < 1 && Math.abs(a2 - q[1]) < 1)) return; [a1, a2].forEach(function (x, j) { if (Math.abs(x - q[1]) < 1 || Math.abs(x - q[2]) < 1) return; rakna("rakna", id + ":" + satt + i + ":" + x); T.push("<strong>" + q[0] + ":</strong> " + L(x) + " " + sida(x, q)); }); if (Math.abs(a1 - a2) < 1) T.push("<strong>" + q[0] + ":</strong> du har skrivit samma sida två gånger."); });
          if (T.length) sag(s, "fel", "<ul><li>" + T.join("</li><li>") + "</li></ul>"); else sag(s, "ok", "<p><strong>Sidorna stämmer.</strong> Räkna ut delarna och " + (tecken === "+" ? "lägg ihop dem." : "dra av hörnet.") + "</p>");
        })), s);
        var ql = status(), annat = satt === "delar" ? ["hela", "Hela minus hörnet"] : ["delar", "Dela upp i delar"], nu = satt;
        lagg(mr, falt({ id: id + ":BOA:" + satt, etikett: "BOA", enhet: "m²", ratt: f.BOA, fel: K.felen(H, "BOA"), losning: D.map(function (q) { return L(q[1]) + " · " + L(q[2]); }).join(" " + (tecken === "+" ? "+" : "−") + " ") + " = " + D.map(function (q) { return K.tal(K.m2(q[1] * q[2])); }).join(" " + (tecken === "+" ? "+" : "−") + " ") + " = " + K.tal(f.BOA) + " m².", vidRatt: function (tal, s2) {
          gjort[nu] = 1; if (tal !== null && !klarBOA) s2.firstChild.insertAdjacentText("beforeend", g.jamfor(f.BOA)); klarBOA = true; klart("C"); ql.textContent = "";
          if (gjort.delar && gjort.hela) sag(ql, "ok", "<p><strong>Samma svar på båda sätten.</strong> När du är osäker på en area är det en bra kontroll: räkna om den på det andra sättet.</p>"), nasta(ql); else { sag(ql, "", "<p>Lös nu samma hus på det andra sättet. Du ska få samma svar.</p>"); ql.appendChild(knapp(annat[1] + " →", function () { sr.querySelectorAll("button").forEach(function (b) { if (b.textContent === annat[1]) b.click(); }); sr.scrollIntoView({ block: "center" }); })); }
        } }), ql);
      }
    });
  };

  /* ---------- D. Vindsrum med snedtak ---------- */
  function sektion(D, S0, hojd) {
    var W = 430, fs = 17, t = 260, k = (W - 74) / (D.bredd + 2 * t), x0 = 52 + t * k, tn = Math.tan(D.lutning * Math.PI / 180), cs = Math.cos(D.lutning * Math.PI / 180), topp = S0.nock + t / cs, y0 = 18 + topp * k, X = function (x) { return x0 + x * k; }, Y = function (z) { return y0 - z * k; }, B = D.bredd, g = "", ut = [[-t, 0], [-t, D.stod - t * tn + t / cs], [B / 2, topp], [B + t, D.stod - t * tn + t / cs], [B + t, 0]], inn = [[0, 0], [0, D.stod], [B / 2, S0.nock], [B, D.stod], [B, 0]], T = function (p) { return [X(p[0]), Y(p[1])]; };
    g += '<path fill-rule="evenodd" d="M' + pt(ut, T).replace(/ /g, "L") + "ZM" + pt(inn, T).replace(/ /g, "L") + 'Z" fill="' + F.vagg + '"/><rect x="' + r1(X(-t)) + '" y="' + r1(Y(0)) + '" width="' + r1((B + 2 * t) * k) + '" height="' + r1(220 * k) + '" fill="' + F.vagg + '" stroke="' + F.mork + '" stroke-width="3"/>';
    g += '<rect x="' + r1(X(S0.kant)) + '" y="' + r1(Y(0) - 12) + '" width="' + r1(S0.bredd * k) + '" height="12" fill="url(#m)"/><g fill="none" stroke="' + F.mork + '" stroke-width="3"><polygon points="' + pt(ut, T) + '"/><polygon points="' + pt(inn, T) + '"/></g>';
    var syns = hojd < S0.nock; if (syns) { [S0.linje, B - S0.linje].forEach(function (x) { g += '<circle cx="' + r1(X(x)) + '" cy="' + r1(Y(hojd)) + '" r="6" fill="' + F.linje + '"/>' + lin(X(x), Y(hojd), X(x), Y(0), 'stroke="' + F.linje + '" stroke-width="1.6" stroke-dasharray="3 5"'); }); }
    g += lin(X(-t) - 4, Y(hojd), X(B + t) + 4, Y(hojd), 'stroke="' + F.linje + '" stroke-width="3.5"') + '<circle cx="' + r1(X(B / 2)) + '" cy="' + r1(Y(hojd)) + '" r="11" fill="' + F.linje + '" stroke="#fff" stroke-width="3"/>' + '<text x="' + r1(X(B / 2)) + '" y="' + r1(Y(hojd) - 16) + '" text-anchor="middle" font-weight="bold" fill="' + F.linje + '" stroke="#fff" stroke-width="5" paint-order="stroke">höjd ' + hojd + "</text>";
    [S0.kant, B - S0.kant].forEach(function (x) { g += lin(X(x), Y(0) - 26, X(x), Y(0) + 6, 'stroke="' + F.mork + '" stroke-width="4"'); });
    var xs = X(-t) - 18; g += lin(xs, Y(0), xs, Y(D.stod), TUNN) + tick(xs, Y(0)) + tick(xs, Y(D.stod)) + lin(xs - 6, Y(D.stod), X(0), Y(D.stod), TUNN) + lin(xs - 6, Y(0), X(-t), Y(0), TUNN) + text(0, 0, D.stod, 'text-anchor="middle" transform="translate(' + r1(xs - 6) + " " + r1(Y(D.stod / 2)) + ') rotate(-90)"');
    g += '<path d="M' + r1(X(B - 700)) + " " + r1(Y(D.stod)) + "A" + r1(700 * k) + " " + r1(700 * k) + " 0 0 1 " + r1(X(B - 700 * cs)) + " " + r1(Y(D.stod + 700 * cs * tn)) + '" fill="none" ' + TUNN + "/>" + lin(X(B), Y(D.stod), X(B - 900), Y(D.stod), TUNN) + text(X(B - 980), Y(D.stod) - 4, D.lutning + "°", 'text-anchor="end"');
    var yb = Y(0) + 220 * k + 28; g += matt(X(0), yb, X(B), yb, K.mm(B), Y(0) + 220 * k + 3);
    return { svg: svg(W, yb + 12, fs, "Sektion genom vindsrummet. Rummet är " + K.mm(B) + " brett, höjden är " + D.stod + " vid väggarna och taket lutar " + D.lutning + " grader. Höjdlinjen ligger på " + hojd + ".", g), W: W, tillMm: function (x, y) { return [(x - x0) / k, (y0 - y) / k]; } };
  }
  function vindsplan(D, S0, hojd) {
    var W = 430, fs = 17, t = 260, k = Math.min((W - 74) / (D.bredd + 2 * t), 400 / (D.langd + 2 * t)), x0 = 52 + t * k + Math.max(0, (W - 74 - (D.bredd + 2 * t) * k) / 2), y0 = 14 + t * k, X = function (x) { return x0 + x * k; }, Y = function (y) { return y0 + y * k; }, B = D.bredd, Le = D.langd, g = "", R = function (x, y, b, h, a) { return '<rect x="' + r1(X(x)) + '" y="' + r1(Y(y)) + '" width="' + r1(b * k) + '" height="' + r1(h * k) + '" ' + a + "/>"; };
    g += R(-t, -t, B + 2 * t, Le + 2 * t, 'fill="' + F.vagg + '" stroke="' + F.mork + '" stroke-width="3"') + R(0, 0, B, Le, 'fill="#fff" stroke="' + F.mork + '" stroke-width="3"') + (S0.bredd > 0 ? R(S0.kant, 0, S0.bredd, Le, 'fill="url(#m)" stroke="' + F.mork + '" stroke-width="4"') : "");
    if (hojd < S0.nock) [S0.linje, B - S0.linje].forEach(function (x, i) { g += lin(X(x), Y(0), X(x), Y(Le), 'stroke="' + F.linje + '" stroke-width="3" stroke-dasharray="16 5 3 5"'); });
    g += '<text x="' + r1(X(B / 2)) + '" y="' + r1(Y(Le * 0.45)) + '" text-anchor="middle" stroke="#fff" stroke-width="6" paint-order="stroke">Mätvärd del</text>';
    if (hojd < S0.nock) g += '<text text-anchor="middle" transform="translate(' + r1(X(S0.linje) + 22) + " " + r1(Y(Le * 0.45)) + ') rotate(-90)" fill="' + F.linje + '" font-weight="bold" stroke="#fff" stroke-width="6" paint-order="stroke">höjd ' + hojd + "</text>";
    var yb = Y(Le + t) + 28, xl = X(-t) - 22; g += matt(X(0), yb, X(B), yb, K.mm(B), Y(Le) + 3) + matt(xl, Y(0), xl, Y(Le), K.mm(Le), X(0) - 3);
    return { svg: svg(W, yb + 12, fs, "Plan över vindsrummet, " + K.mm(B) + " gånger " + K.mm(Le) + " invändigt. Den skrafferade delen är det som räknas med det valda läget på gränsen.", g), W: W, tillMm: function () { return [0, 0]; } };
  }
  /* Hörnet i förstoring: triangeln under taket. visa: vilka mått som är uträknade */
  function hornbild(D, f, visa) {
    var R = M.snedtak, W = 400, fs = 17, t = 260, lu = D.lutning * Math.PI / 180, tn = Math.tan(lu), cs = Math.cos(lu), xa = -540, xb = Math.max(f.linje + 560, 1150), k = (W - 12) / (xb - xa), topp = Math.max(R.hojd + 330, D.stod + 700), x0 = 6 - xa * k, y0 = 10 + topp * k, X = function (x) { return x0 + x * k; }, Y = function (z) { return y0 - z * k; }, T = function (p) { return [X(p[0]), Y(p[1])]; }, g = "", li = f.linje, z = function (x) { return D.stod + x * tn; }, id = "h" + (++uid);
    g += '<clipPath id="' + id + '"><rect x="0" y="0" width="' + W + '" height="' + r1(Y(-200)) + '"/></clipPath><g clip-path="url(#' + id + ')">';
    g += '<polygon points="' + pt([[0, 0], [0, D.stod], [xb, z(xb)], [xb, 0]], T) + '" fill="#fff"/>';
    g += '<polygon points="' + pt([[-t, 0], [-t, D.stod - t * tn + t / cs], [xb, z(xb) + t / cs], [xb, z(xb)], [0, D.stod], [0, 0]], T) + '" fill="' + F.vagg + '" stroke="' + F.mork + '" stroke-width="3"/><rect x="' + r1(X(-t)) + '" y="' + r1(Y(0)) + '" width="' + r1((xb + t) * k) + '" height="' + r1(140 * k) + '" fill="' + F.vagg + '" stroke="' + F.mork + '" stroke-width="3"/>';
    g += '<polygon points="' + pt([[0, D.stod], [li, D.stod], [li, R.hojd]], T) + '" fill="' + F.ytB + '" stroke="#836344" stroke-width="2.5" stroke-linejoin="round"/>' + '<path d="M' + r1(X(li) - 11) + " " + r1(Y(D.stod)) + "v-11h11" + '" fill="none" stroke="#836344" stroke-width="1.6"/></g>';
    g += lin(X(0), Y(R.hojd), X(xb), Y(R.hojd), 'stroke="' + F.linje + '" stroke-width="3" stroke-dasharray="14 5 3 5"') + '<text x="' + r1(X(xb) - 4) + '" y="' + r1(Y(R.hojd) + 20) + '" text-anchor="end" font-weight="bold" fill="' + F.linje + '">höjd ' + R.hojd + "</text>" + lin(X(li), Y(D.stod), X(li), Y(0), 'stroke="' + F.linje + '" stroke-width="1.6" stroke-dasharray="3 5"');
    function m(s, ok) { return ok ? K.mm(s) : "?"; } var vit = 'font-weight="bold" stroke="#fff" stroke-width="5" paint-order="stroke"';
    g += text(X(li) + 8, Y((D.stod + R.hojd) / 2) + 6, m(R.hojd - D.stod, visa.stig) + " upp", vit) + text(X(li / 2), Y(D.stod) + 20, m(li, visa.in_) + " in", 'text-anchor="middle" ' + vit);
    var xs = X(-t) - 16; g += lin(xs, Y(0), xs, Y(D.stod), TUNN) + tick(xs, Y(0)) + tick(xs, Y(D.stod)) + lin(xs - 6, Y(D.stod), X(0), Y(D.stod), TUNN) + lin(xs - 6, Y(0), X(-t), Y(0), TUNN) + text(0, 0, D.stod, 'text-anchor="middle" transform="translate(' + r1(xs - 6) + " " + r1(Y(D.stod / 2)) + ') rotate(-90)"');
    var h1 = Y(-140) + 32, h2 = h1 + 34, vx = f.fri < 0 ? f.fri : f.kant;
    g += matt(X(vx), h1, X(li), h1, K.mm(R.utanfor), Y(0) + 3) + (f.kant > 0 ? matt(X(0), h1, X(f.kant), h1, m(f.kant, visa.kant), Y(0) + 3) : "") + matt(X(0), h2, X(li), h2, m(li, visa.in_), Y(0) + 3);
    if (visa.kant) g += lin(X(f.kant), Y(0) + 2, X(f.kant), Y(330), 'stroke="' + F.mork + '" stroke-width="5"') + text(X(f.kant) + 8, Y(210), "gräns", vit);
    return { svg: svg(W, h2 + 12, fs, "Hörnet där taket möter väggen, i förstoring. Väggen är " + D.stod + " hög och taket lutar " + D.lutning + " grader. En rätvinklig triangel visar hur mycket taket stiger, " + (visa.stig ? K.mm(R.hojd - D.stod) : "okänt") + ", och hur långt in från väggen det är, " + (visa.in_ ? K.mm(li) : "okänt") + ". Gränsen ligger " + (visa.kant ? K.mm(f.kant) : "okänt långt") + " från väggen.", g), W: W, tillMm: function () { return [0, 0]; } };
  }
  function lutning(D) { return D.lutning === 45 ? "45 grader betyder lika långt in som upp." : "Dela höjden med tan(" + D.lutning + "°), så får du hur långt in det är."; }
  OVN.Dex = function (ut) {
    var D = M.Dex, R = M.snedtak, f = K.snedtak(D, R), L = K.meter, st = R.hojd - D.stod, li = f.linje;
    var T = [
      ["Läs ritningen", "Rummet är " + K.mm(D.langd) + " långt och " + K.mm(D.bredd) + " brett. Väggen är " + K.mm(D.stod) + " hög där taket börjar, och taket lutar " + D.lutning + " grader."],
      ["Hur mycket ska taket stiga?", "Du letar efter stället där rumshöjden är " + K.mm(R.hojd) + ". Väggen står för de första " + K.mm(D.stod) + ". Taket ska stiga resten: " + K.mm(R.hojd) + " − " + K.mm(D.stod) + " = <strong>" + K.mm(st) + "</strong>."],
      ["Hur långt in är det?", lutning(D) + " Taket stiger " + K.mm(st) + ", alltså är du <strong>" + K.mm(li) + "</strong> in från väggen. Det är samma sak som lutningen 1:1 i övningen om taklutning."],
      ["Flytta gränsen", "Gränsen går " + K.mm(R.utanfor) + " utåt därifrån, mot väggen. Avståndet till väggen blir då kortare: " + K.mm(li) + " − " + K.mm(R.utanfor) + " = <strong>" + K.mm(f.kant) + "</strong>."],
      ["Hur bred är ytan som räknas?", "Taket är snett på båda sidor, så en remsa på " + K.mm(f.kant) + " faller bort längs varje vägg: " + K.mm(D.bredd) + " − 2 · " + K.mm(f.kant) + " = <strong>" + K.mm(f.bredd) + "</strong>."],
      ["Räkna arean", "Längd gånger bredd, i meter: " + L(D.langd) + " · " + L(f.bredd) + " = <strong>" + K.tal(f.BOA) + " m²</strong>."],
      ["Rimligt?", "Hela golvet är " + L(D.langd) + " · " + L(D.bredd) + " = " + K.tal(K.m2(D.langd * D.bredd)) + " m². Svaret ska vara lite mindre, och det är det."]
    ];
    genomgang(ut, T, function (i) { return i === 0 || i === 4 ? sektion(D, f, R.hojd) : i > 4 ? vindsplan(D, f, R.hojd) : hornbild(D, f, { stig: i >= 1, in_: i >= 2, kant: i >= 3 }); });
  };
  OVN.D = function (ut) {
    valj(ut, M.D, "Välj vind", function (d, D, nr, nasta) {
      var R = M.snedtak, f = K.snedtak(D, R), id = "D" + nr, L = K.meter, hojd = Math.max(1500, D.stod + 100), flytt = 0, inat = false, last = false, nu = function () { return K.snedtak(D, R, hojd, inat ? -flytt : flytt); };
      var ys = bild(function () { return sektion(D, nu(), hojd); }), yp = bild(function () { return vindsplan(D, nu(), hojd); }), par = lagg(el("div", "ar-par"), lagg(el("div"), el("p", "ar-bt", "Sektion"), ys), lagg(el("div"), el("p", "ar-bt", "Plan"), yp)); function rita() { ys.rita(); yp.rita(); }
      lagg(d, par, el("p", "hint", "Måtten är invändiga och i mm. Den skrafferade ytan är den som räknas med dina val."));
      var a = steg(d, 1, "Uppskatta"), g = gissa(a, null, "BOA", K.m2(D.langd * D.bredd), "Ungefär hur stor blir BOA?"), b = steg(d, 2, "Ställ in gränsen", true), c = steg(d, 3, "Räkna", true), s = status(), n = 0; g.klar = function () { b.oppna(); };
      var rh = reglage("Höjdlinje:", D.stod, Math.min(3000, Math.floor(f.nock / 50) * 50 - 100), 50, hojd, function (v) { return v + " mm över golvet"; }, function (v) { hojd = v; rita(); sag(s, "", ""); }), rf = reglage("Flytta gränsen från höjdlinjen:", 0, 900, 50, 0, function (v) { return v + " mm"; }, function (v) { flytt = v; rita(); sag(s, "", ""); });
      ys.last = function () { return last; }; dra(ys, function (p) { rh.satt(Math.round(p[1] / 50) * 50); });
      lagg(b, el("p", null, "Dra höjdlinjen i sektionen, eller använd reglaget, till den höjd som regeln utgår från. Flytta sedan gränsen åt rätt håll."), rh, rad("Åt vilket håll", [["ut", "Utåt, mot väggen"], ["in", "Inåt, mot rummets mitt"]], "ut", function (v) { inat = v === "in"; rita(); sag(s, "", ""); }), rf, lagg(el("p"), huvud("Kontrollera gränsen", function () {
        var T = []; if (hojd !== R.hojd) T.push(hojd >= 1000 && hojd <= 1300 ? "Det är ungefär på den höjden planens snitt ligger. Snittet bestämmer vad som ritas, men mätregeln utgår från rumshöjden 1,90 m." : "Regeln utgår från rumshöjden 1,90 m. Din linje ligger på " + L(hojd) + "."); if (flytt !== R.utanfor) T.push(flytt === 0 ? "Gränsen går inte vid höjdlinjen, utan 0,60 m därifrån." : "Gränsen ska flyttas 0,60 m, inte " + L(flytt) + "."); if (flytt && inat) T.push("Fel håll. Gränsen flyttas utåt, mot väggen, så att lite av den lägre delen räknas med.");
        if (T.length) { n++; rakna("grans", id + ":grans:" + n); sag(s, "fel", "<p><strong>Gränsfel.</strong> " + T.join(" ") + "</p>"); return; }
        last = true; sag(s, "ok", "<p><strong>Rätt gräns.</strong> " + (f.fri < 0 ? "Här nådde den fram till väggen, och där stannar den." : "Den ligger mellan höjdlinjen och väggen.") + " Räkna nu ut var den hamnar.</p>"); b.querySelectorAll(".pv-reglage button, .pv-reglage input, .pv-rad button").forEach(function (q) { q.disabled = true; }); c.oppna();
      })), s);
      /* steg 3: med full hjälp ett litet steg i taget, sedan allt färre steg */
      var u = R.utanfor, li = f.linje, st = R.hojd - D.stod, hj = D.hjalp || 0, visa = { stig: false, in_: false, kant: false }, yh = bild(function () { return hornbild(D, f, visa); }), fig = lagg(el("div"), el("p", "ar-bt", "Hörnet i förstoring"), yh, el("p", "hint", "Frågetecknen är måtten du räknar fram.")), ko = lagg(el("div", "ar-tva ar-ex"), fig, el("div")), fh = ko.lastChild;
      function q(typ, v, t) { return { typ: typ, varde: v, text: t, hur: "" }; }
      function mmfalt(namn, nyckel, ratt, tips, F0, los, efter) { return falt({ id: id + ":" + nyckel, etikett: namn, enhet: "mm", ratt: ratt, tol: 1, tips: tips, visa: function (v) { return K.mm(v); }, losning: los, vidRatt: efter, fel: F0.filter(function (x, i) { return Math.abs(x.varde - ratt) > 2 && F0.findIndex(function (z) { return Math.abs(z.varde - x.varde) < 2; }) === i; }) }); }
      function ser(k) { return function () { visa[k] = true; if (k === "in_") visa.stig = true; if (k === "kant") visa.stig = visa.in_ = true; yh.rita(); oppna(); }; }
      var STIG = "Rumshöjden ska vara " + K.mm(R.hojd) + ". Väggen är redan " + K.mm(D.stod) + ".", UPPG = {
        stig: function () { return mmfalt("Hur mycket ska taket stiga från väggens överkant?", "stig", st, [STIG, K.mm(R.hojd) + " − " + K.mm(D.stod) + " = ?"], [q("rakna", R.hojd, "Det är hela höjden från golvet. Väggen är redan " + K.mm(D.stod) + " hög, så taket ska bara stiga resten."), q("rakna", D.stod, "Det är väggens höjd. Hur mycket fattas upp till " + K.mm(R.hojd) + "?"), q("rakna", R.hojd + D.stod, "Du lade ihop höjderna. Här söker du skillnaden mellan dem.")], K.mm(R.hojd) + " − " + K.mm(D.stod) + " = " + K.mm(st) + " mm.", ser("stig")); },
        in_: function () { return mmfalt("Hur långt in från väggen är det?", "in", li, [lutning(D), "Titta på triangeln. De två sidorna vid den räta vinkeln är lika långa."], [q("las", li / Math.cos(D.lutning * Math.PI / 180), "Du mätte längs taket. Här behövs avståndet längs golvet, alltså den vågräta sidan i triangeln."), q("las", R.hojd, "Det är höjden över golvet. Här söker du ett avstånd längs golvet."), q("rakna", D.stod, "Det är väggens höjd. Titta på den vågräta sidan i triangeln.")], lutning(D) + " " + K.mm(st) + " upp ger " + K.mm(li) + " in.", ser("in_")); },
        kant: function () { return mmfalt("Hur långt från väggen går gränsen?", "kant", f.kant, hj === 2 ? ["Du är " + K.mm(li) + " från väggen och ska gå " + u + " tillbaka mot den.", "Gränsen flyttas mot väggen, så avståndet blir kortare: dra av."] : ["Börja med höjden. " + STIG + " Hur mycket ska taket stiga?", lutning(D), "Flytta sedan gränsen " + u + " mot väggen. Avståndet blir kortare."].concat(f.fri < 0 ? ["Räcker avståndet? Gränsen kan aldrig hamna på andra sidan väggen."] : []), [q("grans", li, "Det är avståndet till höjdlinjen. Gränsen ligger " + u + " närmare väggen."), q("grans", li + u, "Du lade till " + u + ". Gränsen flyttas mot väggen, så avståndet blir kortare."), q("las", R.hojd, "Det är höjden, inte ett avstånd längs golvet."), q("rakna", D.stod, "Det är väggens höjd. Hur mycket ska taket stiga för att nå " + K.mm(R.hojd) + "?")].concat(f.fri < 0 ? [-f.fri, f.fri].map(function (x) { return q("grans", x, "Räkningen stämmer, men då har gränsen hamnat på andra sidan väggen. Var stannar den?"); }) : []), (hj === 2 ? "" : K.mm(R.hojd) + " − " + K.mm(D.stod) + " = " + K.mm(st) + " upp, alltså " + K.mm(li) + " in. ") + (f.fri < 0 ? K.mm(li) + " är mindre än " + u + ", så gränsen stannar vid väggen: 0 mm." : K.mm(li) + " − " + u + " = " + K.mm(f.kant) + " mm."), ser("kant")); },
        bredd: function () { return mmfalt("Hur bred är ytan som räknas?", "bredd", f.bredd, ["Rummet är " + K.mm(D.bredd) + " brett. Vad faller bort längs varje vägg?", "Remsan finns på båda sidor, så den dras av två gånger."], [q("rakna", D.bredd - f.kant, "Du drog av remsan på en sida. Taket är snett på båda sidor."), q("grans", D.bredd - 2 * li, "Du räknade från höjdlinjen. Gränsen ligger " + u + " närmare väggen på båda sidor."), q("grans", D.bredd, "Det är hela rummets bredd.")], K.mm(D.bredd) + " − 2 · " + K.mm(f.kant) + " = " + K.mm(f.bredd) + " mm.", function () { oppna(); }); },
        boa: function () { return falt({ id: id + ":BOA", etikett: "BOA", enhet: "m²", ratt: f.BOA, tips: (hj ? [] : ["Hur bred är ytan som räknas? Rummets bredd minus remsan på båda sidor."]).concat(["Räkna om till meter först: " + K.mm(D.langd) + " mm är " + L(D.langd) + " m.", "Längd gånger bredden som räknas."]), fel: K.felenSned(D, R), losning: L(D.langd) + " · " + L(f.bredd) + " = " + K.tal(f.BOA) + " m².", vidRatt: function (tal, s2) { if (tal !== null) s2.firstChild.insertAdjacentText("beforeend", g.jamfor(f.BOA)); klart("D"); nasta(s2); } }); }
      }, KE = [["kant", "boa"], ["kant", "bredd", "boa"], ["stig", "in_", "kant", "bredd", "boa"]][hj], nr2 = 0;
      function oppna() { if (nr2 < KE.length) fh.appendChild(UPPG[KE[nr2++]]()); }
      lagg(c, el("p", null, [ "Nu utan delsteg. Ledtrådar finns om du kör fast.", "Samma räkning som i Vind 1, men du håller reda på mellanstegen själv.", "Ta ett litet steg i taget. Varje svar fylls i på bilden, och nästa fråga kommer när den förra är löst."][hj]), ko);
      if (!hj) { fig.hidden = true; var vf = knapp("Visa hjälpfiguren", function () { fig.hidden = false; vf.hidden = true; ko.classList.remove("ar-utan"); }); ko.classList.add("ar-utan"); c.insertBefore(vf, ko); }
      oppna();
    });
  };

  /* ---------- E. Utanför webben ---------- */
  OVN.E = function (ut) {
    var P = M.E[window.KURS_VAL || "ingen"] || M.E.ingen, pl = el("figure", "ar-plats"); if (P.bild) { var im = el("img"); im.src = P.bild; im.alt = P.alt || "Planritning till uppgiften"; pl.appendChild(im); } else lagg(pl, el("p", null, "Ritningen får du i Canvas eller på lektionen.")); ut.appendChild(pl);
    var fm = el("div", "ar-las"), I = {}, s = status(), ORS = { las: "Läsfel: jag tog fel mått, enhet eller skala", grans: "Gränsfel: jag mätte till fel ställe, eller tog med eller bort fel yta", rakna: "Räknefel: delarna eller uträkningen blev fel", program: "Programmets inställning: det mäter till ett annat ställe än jag" };
    [["hand", "Din uträkning för hand"], ["prog", "Värdet i AutoCAD eller Revit"]].forEach(function (q) { var l = el("label", null, q[1]), x = el("input", "ar-in"), a = "ar" + (++uid); l.htmlFor = a; x.id = a; x.type = "text"; x.setAttribute("inputmode", "decimal"); x.autocomplete = "off"; I[q[0]] = x; lagg(fm, lagg(el("div", "ar-lasf"), l, lagg(el("span", "ar-rad"), x, el("span", "ar-enhet", "m²")))); });
    var fr = el("div"), val = null, ta = el("textarea"), tl = el("label", null, "Förklara skillnaden med en mening"); fr.hidden = true; ta.id = "ar" + (++uid); ta.rows = 2; tl.htmlFor = ta.id; var gr = rad("Orsak", Object.keys(ORS).map(function (k) { return [k, ORS[k]]; }), null, function (v) { val = v; }); gr.classList.add("ar-ors");
    function tal2() { var a = K.las(I.hand.value), b = K.las(I.prog.value); if (isNaN(a) || isNaN(b)) { sag(s, "", "<p>Fyll i båda värdena.</p>"); return null; } return [a, b]; }
    var tb = el("div");
    function rita() { tb.textContent = ""; if (!S.logg.length) return; var t = el("table", "data"), h = '<caption>Dina jämförelser</caption><thead><tr><th scope="col">Hand</th><th scope="col">Program</th><th scope="col">Skillnad</th><th scope="col">Orsak</th></tr></thead><tbody>'; S.logg.forEach(function (q) { h += "<tr><td>" + K.tal(+q.a) + "</td><td>" + K.tal(+q.b) + "</td><td>" + K.tal(Math.abs(q.a - q.b)) + "</td><td>" + esc(ORS[q.o] ? ORS[q.o].split(":")[0] : "Ingen skillnad") + (q.t ? ". " + esc(q.t) : "") + "</td></tr>"; }); t.innerHTML = h + "</tbody>"; lagg(tb, lagg(el("div", "tablewrap"), t), knapp("Rensa jämförelserna", function () { S.logg = []; spara(); rita(); })); }
    function lagra(q) { S.logg.push(q); S.logg = S.logg.slice(-10); if (S.fel[q.o] !== undefined) S.fel[q.o]++; S.klar.E = 1; spara(); rita(); }
    lagg(ut, fm, lagg(el("p"), huvud("Jämför", function () { var q = tal2(); if (!q) return; var sk = Math.abs(q[0] - q[1]), st = Math.max(q[0], q[1]) / Math.min(q[0], q[1]); if (sk <= M.tolerans + 1e-9) { fr.hidden = true; sag(s, "ok", "<p><strong>De stämmer överens.</strong> Skillnaden är " + K.tal(sk) + " m².</p>"); lagra({ a: q[0], b: q[1], o: "" }); return; } sag(s, "fel", "<p><strong>De skiljer " + K.tal(sk) + " m².</strong> " + (st > 500 ? "Skillnaden är mer än 500 gånger. Titta på enheten först: AutoCAD svarar i mm² när ritningen är i mm. " : "") + "Ta reda på varför innan du litar på något av dem. Programmet kan också ha fel.</p>"); fr.hidden = false; })), s, lagg(fr, gr, tl, ta, lagg(el("p"), huvud("Spara förklaringen", function () { var q = tal2(); if (!q) return; if (!val || ta.value.trim().length < 10) { sag(s, "", "<p>Välj en orsak och skriv en mening om vad som hände.</p>"); return; } lagra({ a: q[0], b: q[1], o: val, t: ta.value.trim().slice(0, 300) }); fr.hidden = true; ta.value = ""; sag(s, "ok", "<p><strong>Sparat.</strong> Räkna om till dess att du kan förklara hela skillnaden.</p>"); }))), tb); rita();
  };

  /* ---------- sammanfattning ---------- */
  var felrot = document.querySelector("[data-area=\"fel\"]"), RAD = { las: ["Läsfel", "Fel mått, enhet eller skala", "Säg högt vad varje måttlinje mäter innan du räknar.", "#area-b", "Gör steg 2 i B igen"], grans: ["Gränsfel", "Mätt till fel ställe, eller fel ytor med", "Rita gränsen på ritningen innan du skriver ett enda tal.", "#area-a", "Gör A igen"], rakna: ["Räknefel", "Rätt gräns, men fel uträkning", "Räkna arean på två sätt och jämför.", "#area-c", "Lös C på båda sätten"] };
  function visaFel() { if (!felrot) return; var n = S.fel.las + S.fel.grans + S.fel.rakna, mest = ["las", "grans", "rakna"].sort(function (a, b) { return S.fel[b] - S.fel[a]; })[0], h = '<div class="tablewrap"><table class="data"><caption>Dina fel hittills</caption><thead><tr><th scope="col">Sort</th><th scope="col">Antal</th><th scope="col">Vad det är</th><th scope="col">Prova</th></tr></thead><tbody>'; ["las", "grans", "rakna"].forEach(function (k) { h += '<tr><th scope="row">' + RAD[k][0] + "</th><td>" + S.fel[k] + "</td><td>" + RAD[k][1] + "</td><td>" + RAD[k][2] + "</td></tr>"; }); h += "</tbody></table></div><p>" + (n === 0 ? "Inga fel ännu. Tabellen fylls när du övar." : S.fel[mest] * 2 > n && n > 2 ? "De flesta av dina fel är <strong>" + RAD[mest][0].toLowerCase() + '</strong>. <a href="' + RAD[mest][3] + '">' + RAD[mest][4] + "</a>." : "Felen är av olika sort. Titta på vilken som kommer tillbaka när du gör nästa hus.") + "</p>"; felrot.innerHTML = h; if (n) felrot.appendChild(knapp("Nollställ övningen", function () { S = { klar: {}, fel: { las: 0, grans: 0, rakna: 0 }, logg: S.logg }; sett = {}; spara(); })); }
  function visaKlar() { document.querySelectorAll(".ar-nav a[data-del]").forEach(function (a) { var k = !!S.klar[a.getAttribute("data-del")], m = a.querySelector(".ar-ok"); if (k && !m) { m = el("span", "ar-ok", " ✓"); m.appendChild(el("span", "ar-dold", " klar")); a.appendChild(m); } else if (!k && m) m.remove(); }); }
  document.querySelectorAll("[data-area]").forEach(function (n) { var k = n.getAttribute("data-area"); if (OVN[k]) { n.textContent = ""; OVN[k](n); } }); visaFel(); visaKlar();
})();
