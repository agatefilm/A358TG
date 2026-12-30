/* Revit-övningarna, del a: modellen och verktygen. Ingen skärm här, så att node verktyg/test-revit.js kan spela igenom alla övningar.
   En modell med nivåer, typer, väggar, dörrar, fönster och rum. Alla vyer räknas fram ur den. Mått i mm. Väggarna är alltid vågräta eller lodräta. */
(function (rot, bygg) { if (typeof module !== "undefined" && module.exports) module.exports = bygg(); else rot.RV_MODELL = bygg(); })(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var E = 1;
  function kopia(o) { return JSON.parse(JSON.stringify(o)); }
  function lika(a, b, t) { return Math.abs(a[0] - b[0]) <= (t || E) && Math.abs(a[1] - b[1]) <= (t || E); }
  function hitta(L, id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }

  /* Typer som övningarna utgår från. kat: vagg, dorr eller fonster */
  var TYPER = [
    { kat: "vagg", namn: "YV 300", b: 300 }, { kat: "vagg", namn: "IV 120", b: 120 },
    { kat: "dorr", namn: "900 × 2100", b: 900, h: 2100 }, { kat: "dorr", namn: "1000 × 2100", b: 1000, h: 2100 },
    { kat: "fonster", namn: "1200 × 1200", b: 1200, h: 1200 }, { kat: "fonster", namn: "600 × 600", b: 600, h: 600 }];
  function tom() { return { niv: [{ id: "N1", namn: "Plan 1", h: 0 }, { id: "N2", namn: "Plan 2", h: 2700 }], typ: kopia(TYPER), el: [], n: 1 }; }
  function typ(M, kat, namn) { for (var i = 0; i < M.typ.length; i++) if (M.typ[i].kat === kat && M.typ[i].namn === namn) return M.typ[i]; return null; }
  function el(M, id) { return hitta(M.el, id); }
  function av(M, kat) { return M.el.filter(function (e) { return e.kat === kat; }); }

  /* ---------- väggar ---------- */
  function vag(w) { return Math.abs(w.a[1] - w.b[1]) < E; }                       /* vågrät i planen */
  function tj(M, w) { return typ(M, "vagg", w.typ).b; }
  function normal(w) { var dx = Math.sign(w.b[0] - w.a[0]), dy = Math.sign(w.b[1] - w.a[1]); return [-dy * w.sida, dx * w.sida]; }   /* mot utsidan */
  function mitt(M, w) { var n = normal(w), t = tj(M, w) / 2, k = w.ll === "e" ? -t : w.ll === "i" ? t : 0; return { a: [w.a[0] + n[0] * k, w.a[1] + n[1] * k], b: [w.b[0] + n[0] * k, w.b[1] + n[1] * k] }; }
  function pa(w, p) { var i = vag(w) ? 0 : 1, j = 1 - i, lo = Math.min(w.a[i], w.b[i]), hi = Math.max(w.a[i], w.b[i]); return Math.abs(p[j] - w.a[j]) <= E && p[i] >= lo - E && p[i] <= hi + E; }
  /* Rektangeln i planen, där hörn och anslutningar är hopfogade */
  function rekt(M, w) {
    var m = mitt(M, w), v = vag(w), i = v ? 0 : 1, j = 1 - i, t = tj(M, w) / 2, lo = Math.min(m.a[i], m.b[i]), hi = Math.max(m.a[i], m.b[i]), c = m.a[j];
    [w.a, w.b].forEach(function (p) {
      var hog = Math.abs(p[i] - Math.max(w.a[i], w.b[i])) < E;
      av(M, "vagg").forEach(function (o) {
        if (o.id === w.id || vag(o) === v || !pa(o, p)) return; var om = mitt(M, o), k = om.a[i], ot = tj(M, o) / 2, horn = lika(o.a, p) || lika(o.b, p);
        if (hog) hi = Math.max(horn ? k + ot : k, hi === m.a[i] || hi === m.b[i] ? -1e9 : hi); else lo = Math.min(horn ? k - ot : k, lo === m.a[i] || lo === m.b[i] ? 1e9 : lo);
      });
    });
    return v ? { x0: lo, x1: hi, y0: c - t, y1: c + t } : { x0: c - t, x1: c + t, y0: lo, y1: hi };
  }
  function hojder(M, w) { var z0 = hitta(M.niv, w.bas).h, n = w.topp && hitta(M.niv, w.topp); return [z0, n ? n.h : z0 + w.hojd]; }
  function nyVagg(M, a, b, o) { if (Math.abs(a[0] - b[0]) < 100 && Math.abs(a[1] - b[1]) < 100) return null; var w = { id: "e" + M.n++, kat: "vagg", a: a.slice(), b: b.slice(), typ: o.typ, ll: o.ll || "c", sida: o.sida || 1, bas: "N1", topp: o.topp || null, hojd: o.hojd || 2400 }; M.el.push(w); return w; }
  function nyRekt(M, p, q, o) { var x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), y0 = Math.min(p[1], q[1]), y1 = Math.max(p[1], q[1]); if (x1 - x0 < 300 || y1 - y0 < 300) return null; var h = [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]; return h.map(function (a, i) { return nyVagg(M, a, h[(i + 1) % 4], o); }); }
  function vaggI(M, p, tol) { var b = null; av(M, "vagg").forEach(function (w) { var r = rekt(M, w), dx = Math.max(r.x0 - p[0], 0, p[0] - r.x1), dy = Math.max(r.y0 - p[1], 0, p[1] - r.y1), d = Math.hypot(dx, dy); if (d <= tol && (!b || d < b.d)) b = { d: d, w: w }; }); return b && b.w; }
  /* Flytta en vägg i sidled. Väggar som sitter ihop med den följer med */
  function flytta(M, w, d) { var j = vag(w) ? 1 : 0, gam = kopia(w); M.el.forEach(function (o) { if (o.kat === "vagg" && o.id !== w.id && vag(o) !== vag(w)) ["a", "b"].forEach(function (k) { if (pa(gam, o[k])) o[k][j] += d; }); }); w.a[j] += d; w.b[j] += d; }

  /* ---------- dörrar och fönster ---------- */
  function lage(M, o) { var w = el(M, o.vagg), t = typ(M, o.kat, o.typ), r = rekt(M, w), v = vag(w); return { v: v, w: w, t: t, s0: o.s - t.b / 2, s1: o.s + t.b / 2, r: r, z0: hitta(M.niv, w.bas).h + (o.kat === "fonster" ? o.bh : 0), h: t.h }; }
  function ryms(M, vagg, s, b, utom) { var w = el(M, vagg), r = rekt(M, w), v = vag(w), i = v ? 0 : 1, lo = v ? r.x0 : r.y0, hi = v ? r.x1 : r.y1; av(M, "vagg").forEach(function (o) { if (o.id === w.id || vag(o) === v) return; [w.a, w.b].forEach(function (p) { if (!pa(o, p)) return; var q = rekt(M, o), q0 = i ? q.y0 : q.x0, q1 = i ? q.y1 : q.x1; if (Math.abs(p[i] - Math.max(w.a[i], w.b[i])) < E) hi = Math.min(hi, q0); else lo = Math.max(lo, q1); }); });
    if (s - b / 2 < lo - E || s + b / 2 > hi + E) return "kant"; return M.el.some(function (o) { if (o.vagg !== vagg || o.id === utom) return false; var l = lage(M, o); return s - b / 2 < l.s1 - E && s + b / 2 > l.s0 + E; }) ? "krock" : ""; }
  function nyOppning(M, kat, namn, w, s) { var t = typ(M, kat, namn), f = ryms(M, w.id, s, t.b); if (f) return { fel: f }; var o = { id: "e" + M.n++, kat: kat, vagg: w.id, typ: namn, s: s, vh: 1, vf: 1 }; if (kat === "fonster") o.bh = 900; M.el.push(o); return o; }
  function oppningI(M, p, tol) { var b = null; M.el.forEach(function (o) { if (o.kat !== "dorr" && o.kat !== "fonster") return; var l = lage(M, o), i = l.v ? 0 : 1, a = l.v ? [l.r.y0, l.r.y1] : [l.r.x0, l.r.x1], d = Math.hypot(Math.max(l.s0 - p[i], 0, p[i] - l.s1), Math.max(a[0] - p[1 - i], 0, p[1 - i] - a[1])); if (d <= tol && (!b || d < b.d)) b = { d: d, o: o }; }); return b && b.o; }

  /* ---------- rum: fyll från punkten tills väggarna tar emot ---------- */
  function rum(M, p) {
    var R = av(M, "vagg").map(function (w) { return rekt(M, w); }), X = [], Y = []; if (!R.length) return null;
    R.forEach(function (r) { X.push(r.x0, r.x1); Y.push(r.y0, r.y1); }); function s(L) { L.sort(function (a, b) { return a - b; }); return L.filter(function (x, i) { return !i || x - L[i - 1] > 0.01; }); } X = s(X); Y = s(Y);
    function cell(L, x) { if (x <= L[0] || x >= L[L.length - 1]) return -1; for (var i = 0; i < L.length - 1; i++) if (x < L[i + 1]) return i; return -1; }
    function vagg(i, j) { var cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; return R.some(function (r) { return cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1; }); }
    var i0 = cell(X, p[0]), j0 = cell(Y, p[1]); if (i0 < 0 || j0 < 0 || vagg(i0, j0)) return null; var K = [[i0, j0]], S = {}, yta = 0, C = [], k, oppet = false; S[i0 + "," + j0] = 1;
    while (K.length) { k = K.pop(); var i = k[0], j = k[1]; yta += (X[i + 1] - X[i]) * (Y[j + 1] - Y[j]); C.push([X[i], Y[j], X[i + 1], Y[j + 1]]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var a = i + d[0], b = j + d[1]; if (a < 0 || b < 0 || a >= X.length - 1 || b >= Y.length - 1) { oppet = true; return; } if (S[a + "," + b] || vagg(a, b)) return; S[a + "," + b] = 1; K.push([a, b]); }); }
    return oppet ? null : { yta: yta, celler: C };
  }
  function samma(R, p) { return R.celler.some(function (c) { return p[0] >= c[0] && p[0] <= c[2] && p[1] >= c[1] && p[1] <= c[3]; }); }

  /* ---------- tillfälliga mått för det som är markerat ---------- */
  function matt(M, id) {
    var e = el(M, id), U = []; if (!e) return U;
    if (e.kat === "vagg") {
      var v = vag(e), j = v ? 1 : 0, i = 1 - j, c = mitt(M, e), r = rekt(M, e), lo = v ? r.x0 : r.y0, hi = v ? r.x1 : r.y1, B = {};
      av(M, "vagg").forEach(function (o) { if (o.id === id || vag(o) !== v) return; var q = rekt(M, o), l2 = v ? q.x0 : q.y0, h2 = v ? q.x1 : q.y1; if (Math.min(hi, h2) - Math.max(lo, l2) < 200) return; var d = mitt(M, o).a[j] - c.a[j], k = d > 0 ? "p" : "m"; if (Math.abs(d) > E && (!B[k] || Math.abs(d) < Math.abs(B[k].d))) B[k] = { d: d, lang: Math.max(lo, l2) + (Math.min(hi, h2) - Math.max(lo, l2)) * 0.74 }; });
      ["m", "p"].forEach(function (k) { if (!B[k]) return; var q = B[k], s = q.lang, a = [], b = []; a[j] = c.a[j]; a[i] = s; b[j] = c.a[j] + q.d; b[i] = s; U.push({ a: a, b: b, v: Math.abs(q.d), d: q.d }); });
    } else if (e.kat === "dorr" || e.kat === "fonster") {
      var l = lage(M, e), ii = l.v ? 0 : 1, jj = 1 - ii, w = l.w, n = normal(w), ut = (l.v ? (n[1] > 0 ? l.r.y1 : l.r.y0) : (n[0] > 0 ? l.r.x1 : l.r.x0)) + n[jj] * 350, g = [l.v ? l.r.x0 : l.r.y0, l.v ? l.r.x1 : l.r.y1];
      [[g[0], l.s0], [l.s1, g[1]]].forEach(function (x, nr) { var a = [], b = []; a[ii] = x[0]; b[ii] = x[1]; a[jj] = b[jj] = ut; U.push({ a: a, b: b, v: x[1] - x[0], d: nr ? 1 : -1 }); });
    }
    return U;
  }

  /* ================= Sessionen: det studenten gör ================= */
  var KORT = { WA: "vagg", DR: "dorr", WN: "fonster", RM: "rum" };
  function Sess(start, opt) { opt = opt || {}; this.start = kopia(start || tom()); this.opt = opt; this.nollstall(); }
  var S = Sess.prototype;
  S.nollstall = function () { var o = this.opt; this.M = kopia(this.start); this.v = { tool: null, draw: "linje", p: null, vald: null, vy: o.vy || "plan", vt: { vagg: o.vagg || "YV 300", dorr: "900 × 2100", fonster: "1200 × 1200" }, ll: "c", topp: null, hojd: 2400 }; this.hist = []; this.rikt = [1, 0]; };
  S.spara = function () { return JSON.stringify({ M: this.M, v: this.v, h: this.hist }); };
  S.hamta = function (s) { var o = JSON.parse(s); this.M = o.M; this.v = o.v; this.hist = o.h; };
  S.minns = function () { this.hist.push(JSON.stringify(this.M)); if (this.hist.length > 40) this.hist.shift(); };
  S.vald = function () { return this.v.vald ? el(this.M, this.v.vald) : null; };
  S.verktyg = function (k) { if (this.opt.verktyg && this.opt.verktyg.indexOf(k) < 0) return { kod: "fel", fel: "ej-har", v: k }; if (this.v.vy !== "plan") return { kod: "fel", fel: "fel-vy", v: k }; this.v.tool = k; this.v.p = null; this.v.ny = null; this.v.vald = null; if (k !== "vagg") this.v.draw = "linje"; return { kod: "verktyg", v: k }; };
  S.kort = function (t) { t = t.toUpperCase(); if (KORT[t]) return this.verktyg(KORT[t]); if (t === "ZF" || t === "ZE") return { kod: "zoom" }; return { kod: "fel", fel: "okant", text: t }; };
  S.rita = function (d) { if (this.v.tool !== "vagg") return { kod: "fel", fel: "inget-verktyg" }; this.v.draw = d; this.v.p = null; return { kod: "rita", d: d }; };
  /* slutpunkt: rakt i sidled eller höjdled från startpunkten */
  S.rak = function (q) { var p = this.v.p; return Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]) ? [q[0], p[1]] : [p[0], q[1]]; };
  S.klick = function (q, tol) {
    var v = this.v, M = this.M; tol = tol === undefined ? 120 : tol; if (v.vy !== "plan") return { kod: "tomt" };
    if (v.tool === "vagg") {
      if (!v.p) { v.p = q.slice(); v.ny = null; return { kod: "start", p: q.slice() }; }
      if (v.draw === "rekt") return this.gorRekt(q); return this.gorVagg(this.rak(q), false);
    }
    if (v.tool === "dorr" || v.tool === "fonster") {
      var w = vaggI(M, q, tol); if (!w) return { kod: "fel", fel: "ingen-vagg", v: v.tool }; var s = Math.round(q[vag(w) ? 0 : 1] / 50) * 50, f = ryms(M, w.id, s, typ(M, v.tool, v.vt[v.tool]).b); if (f) return { kod: "fel", fel: f, v: v.tool }; this.minns(); var o = nyOppning(M, v.tool, v.vt[v.tool], w, s); return { kod: "oppning", id: o.id, kat: v.tool, vagg: w.id };
    }
    if (v.tool === "rum") { var R = rum(M, q); if (!R) return { kod: "fel", fel: vaggI(M, q, 0) ? "rum-vagg" : "rum-oppet" }; if (av(M, "rum").some(function (r) { return samma(R, r.p); })) return { kod: "fel", fel: "rum-finns" }; this.minns(); var r = { id: "e" + M.n++, kat: "rum", p: q.slice(), namn: "Rum", nr: String(av(M, "rum").length + 1) }; M.el.push(r); return { kod: "rum", id: r.id, yta: R.yta }; }
    var h = oppningI(M, q, tol) || vaggI(M, q, tol); if (!h) { var fanns = v.vald; v.vald = null; return { kod: fanns ? "avvald" : "tomt" }; } return this.valj(h.id);
  };
  S.gorVagg = function (q, skrivet) { var v = this.v, p = v.p; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 100) return { kod: "fel", fel: "kort" }; this.minns(); var w = nyVagg(this.M, p, q, { typ: v.vt.vagg, ll: v.ll, topp: v.topp, hojd: v.hojd }); v.p = q.slice(); this.rikt = [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])]; return { kod: "vagg", id: w.id, a: p, b: q, skrivet: !!skrivet }; };
  S.gorRekt = function (q, skrivet) { var v = this.v, p = v.p; if (Math.abs(q[0] - p[0]) < 300 || Math.abs(q[1] - p[1]) < 300) return { kod: "fel", fel: "platt" }; this.minns(); var W = nyRekt(this.M, p, q, { typ: v.vt.vagg, ll: v.ll, topp: v.topp, hojd: v.hojd }); v.p = null; v.ny = { p: p.slice(), q: q.slice(), ids: W.map(function (w) { return w.id; }) }; return { kod: "rekt", b: Math.abs(q[0] - p[0]), h: Math.abs(q[1] - p[1]), skrivet: !!skrivet }; };
  /* ett tal och Enter medan man ritar. rikt = åt vilket håll pekaren står */
  S.langd = function (n, rikt) { var v = this.v; if (v.tool !== "vagg" || !v.p) return { kod: "fel", fel: "langd-nu" }; if (!(n > 0)) return { kod: "fel", fel: "tal" }; if (v.draw === "rekt") return { kod: "fel", fel: "rekt-klick" }; var d = rikt || this.rikt; d = Math.abs(d[0]) >= Math.abs(d[1]) ? [Math.sign(d[0]) || 1, 0] : [0, Math.sign(d[1])]; return this.gorVagg([v.p[0] + d[0] * n, v.p[1] + d[1] * n], true); };
  /* de blå måtten på den rektangel som just ritades */
  S.rektmatt = function (k, n) { var r = this.v.ny, M = this.M; if (!r) return { kod: "fel", fel: "inget-valt", text: "Måttet" }; if (!(n >= 300)) return { kod: "fel", fel: "tal" }; var i = k === "b" ? 0 : 1, gam = r.q[i], ny = r.p[i] + Math.sign(r.q[i] - r.p[i]) * n; this.minns(); r.ids.forEach(function (id) { var w = el(M, id); ["a", "b"].forEach(function (z) { if (Math.abs(w[z][i] - gam) < E) w[z][i] = ny; }); }); r.q[i] = ny; r.klara = (r.klara || "") + k; return { kod: "rektmatt", k: k, v: n, b: Math.abs(r.q[0] - r.p[0]), h: Math.abs(r.q[1] - r.p[1]) }; };
  S.esc = function () { var v = this.v; v.ny = null; if (v.p) { v.p = null; return { kod: "kedjan" }; } if (v.tool) { v.tool = null; v.draw = "linje"; return { kod: "modify" }; } if (v.vald) { v.vald = null; return { kod: "avvald" }; } return { kod: "esc" }; };
  S.modify = function () { var v = this.v; if (!v.tool && !v.vald) return { kod: "tomt" }; v.ny = null; v.p = null; v.tool = null; v.draw = "linje"; v.vald = null; return { kod: "modify", knapp: true }; };
  S.valj = function (id) { if (!el(this.M, id)) return { kod: "tomt" }; this.v.tool = null; this.v.p = null; this.v.ny = null; this.v.vald = id; return { kod: "vald", id: id, kat: el(this.M, id).kat }; };
  S.mellanslag = function () { var e = this.vald(); if (!e) return { kod: "fel", fel: "inget-valt", text: "Mellanslag" }; if (e.kat === "rum") return { kod: "tomt" }; this.minns(); if (e.kat === "vagg") { var w = kopia(e), t = tj(this.M, e); if (e.ll !== "c") { /* väggen vänds runt sin linje */ void t; } e.sida = -w.sida; return { kod: "vant", id: e.id, kat: "vagg" }; } if (e.vh === 1 && e.vf === 1) e.vh = -1; else if (e.vh === -1 && e.vf === 1) e.vf = -1; else if (e.vh === -1) e.vh = 1; else { e.vf = 1; } return { kod: "vant", id: e.id, kat: e.kat }; };
  S.radera = function () { var e = this.vald(), M = this.M; if (!e) return { kod: "fel", fel: "inget-valt", text: "Delete" }; this.minns(); var B = M.el.filter(function (o) { return o.id === e.id || o.vagg === e.id; }); M.el = M.el.filter(function (o) { return B.indexOf(o) < 0; }); this.v.vald = null; return { kod: "raderat", kat: e.kat, antal: B.length - 1, id: e.id }; };
  S.angra = function () { this.v.ny = null; if (this.v.p && this.v.draw === "rekt") { this.v.p = null; return { kod: "kedjan" }; } if (!this.hist.length) return { kod: "fel", fel: "inget-angra" }; this.M = JSON.parse(this.hist.pop()); if (this.v.vald && !el(this.M, this.v.vald)) this.v.vald = null; if (this.v.p) this.v.p = null; return { kod: "angrat" }; };
  S.byt = function (namn) { var e = this.vald(), kat = e ? e.kat : this.v.tool; if (!kat || kat === "rum" || !typ(this.M, kat, namn)) return { kod: "fel", fel: "inget-valt", text: "Type Selector" }; if (!e) { this.v.vt[kat] = namn; return { kod: "typval", kat: kat, namn: namn }; } if (e.typ === namn) return { kod: "tomt" }; if (e.vagg) { var f = ryms(this.M, e.vagg, e.s, typ(this.M, kat, namn).b, e.id); if (f) return { kod: "fel", fel: f, v: kat }; } this.minns(); e.typ = namn; return { kod: "bytt", id: e.id, namn: namn, kat: kat }; };
  S.param = function (k, x) { var e = this.vald(), v = this.v; if (!e) { if (v.tool !== "vagg") return { kod: "fel", fel: "inget-valt", text: "Properties" }; if (v[k] === x) return { kod: "tomt" }; v[k] = x; return { kod: "param", k: k, x: x, forval: true }; } if (e[k] === x) return { kod: "tomt" }; if (typeof x === "number" && !(x >= 0)) return { kod: "fel", fel: "tal" }; this.minns(); if (k === "topp" && !x) { var z = hojder(this.M, e); e.hojd = z[1] - z[0]; } e[k] = x; return { kod: "param", k: k, x: x, id: e.id }; };
  S.matt = function (nr, n) { var e = this.vald(), U = e ? matt(this.M, e.id) : [], u = U[nr]; if (!u) return { kod: "fel", fel: "inget-valt", text: "Måttet" }; if (!(n > 0)) return { kod: "fel", fel: "tal" }; if (e.vagg) { var s = e.s + (nr === 0 ? n - u.v : u.v - n), f = ryms(this.M, e.vagg, s, typ(this.M, e.kat, e.typ).b, e.id); if (f) return { kod: "fel", fel: f, v: e.kat }; this.minns(); e.s = s; } else { this.minns(); flytta(this.M, e, u.d - Math.sign(u.d) * n); } return { kod: "matt", id: e.id, v: n, fran: u.v, nr: nr }; };
  S.typmatt = function (k, n) { var e = this.vald(), M = this.M; if (!e || e.kat === "rum") return { kod: "fel", fel: "inget-valt", text: "Edit Type" }; if (!(n >= 50)) return { kod: "fel", fel: "tal" }; var t = typ(M, e.kat, e.typ), g = t[k]; if (g === n) return { kod: "tomt" }; this.minns(); t[k] = n; var D = M.el.filter(function (o) { return o.kat === e.kat && o.typ === e.typ; }), tr = D.some(function (o) { return o.vagg && ryms(M, o.vagg, o.s, t.b, o.id); }); if (tr) { this.M = JSON.parse(this.hist.pop()); return { kod: "fel", fel: "typ-ryms" }; } return { kod: "typmatt", kat: e.kat, namn: e.typ, k: k, v: n, antal: D.length, id: e.id }; };
  S.dup = function (namn) { var e = this.vald(), M = this.M; namn = String(namn || "").trim(); if (!e || e.kat === "rum") return { kod: "fel", fel: "inget-valt", text: "Duplicate" }; if (!namn) return { kod: "fel", fel: "namn" }; if (typ(M, e.kat, namn)) return { kod: "fel", fel: "namn-finns", namn: namn }; this.minns(); var t = kopia(typ(M, e.kat, e.typ)); t.namn = namn; M.typ.push(t); e.typ = namn; return { kod: "nytyp", kat: e.kat, namn: namn, id: e.id }; };
  S.vyn = function (k) { if (this.v.vy === k) return { kod: "tomt" }; this.v.vy = k; if (k !== "plan") { this.v.tool = null; this.v.p = null; this.v.ny = null; } return { kod: "vy", vy: k }; };
  S.niva = function (id, h) { var n = hitta(this.M.niv, id), M = this.M; if (!n || !(h >= 0)) return { kod: "fel", fel: "tal" }; if (n.h === h) return { kod: "tomt" }; this.minns(); n.h = h; return { kod: "niva", id: id, h: h, med: av(M, "vagg").filter(function (w) { return w.topp === id; }).length, kvar: av(M, "vagg").filter(function (w) { return w.topp !== id; }).length }; };

  /* Kör en rad ur övningsfilen: samma saker som studenten gör, skrivna kort */
  S.kor = function (g) {
    if (Array.isArray(g)) return this.klick(g, 150); var m;
    if (g === "ESC") return this.esc(); if (g === "SPACE") return this.mellanslag(); if (g === "DEL") return this.radera(); if (g === "CTRL+Z") return this.angra();
    if (/^[A-Z]{2}$/.test(g)) return this.kort(g);
    if ((m = /^([→←↑↓]) ?(\d+)$/.exec(g))) return this.langd(+m[2], { "→": [1, 0], "←": [-1, 0], "↑": [0, 1], "↓": [0, -1] }[m[1]]);
    if ((m = /^rekt:([bh])=(\d+)$/.exec(g))) return this.rektmatt(m[1], +m[2]);
    if ((m = /^vy:(.+)$/.exec(g))) return this.vyn(m[1]); if ((m = /^typ:(.+)$/.exec(g))) return this.byt(m[1]); if ((m = /^rita:(.+)$/.exec(g))) return this.rita(m[1]); if ((m = /^dup:(.+)$/.exec(g))) return this.dup(m[1]);
    if ((m = /^mått(\d)?:(\d+)$/.exec(g))) return this.matt(+(m[1] || 0), +m[2]); if ((m = /^typmått:(\w)=(\d+)$/.exec(g))) return this.typmatt(m[1], +m[2]); if ((m = /^nivå:(\w+)=(\d+)$/.exec(g))) return this.niva(m[1], +m[2]);
    if ((m = /^param:(\w+)=(.*)$/.exec(g))) return this.param(m[1], /^\d+$/.test(m[2]) ? +m[2] : m[2] || null);
    throw new Error("Okänd rad i övningen: " + g);
  };

  /* ================= Rätta: vad stämmer inte? Ett fel i taget ================= */
  function ram(M) { var R = av(M, "vagg").map(function (w) { return rekt(M, w); }); if (!R.length) return null; return { x0: Math.min.apply(null, R.map(function (r) { return r.x0; })), y0: Math.min.apply(null, R.map(function (r) { return r.y0; })), x1: Math.max.apply(null, R.map(function (r) { return r.x1; })), y1: Math.max.apply(null, R.map(function (r) { return r.y1; })) }; }
  /* f: { vaggar: 4, mitt: [b, h], ytter: [b, h], inner: [b, h], typ, topp, dorrar: [bredder], fonster: [bredder], rum: true } */
  function diagnos(M, f) {
    var V = av(M, "vagg"), D = av(M, "dorr"), W = av(M, "fonster"), B = ram(M); function bredd(L, k) { return L.map(function (o) { return typ(M, k, o.typ).b; }).sort(function (a, b) { return a - b; }); }
    if (!V.length) return { kod: "tomt" };
    if (f.vaggar) {
      var x, i, j; for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) if ((lika(V[i].a, V[j].a) && lika(V[i].b, V[j].b)) || (lika(V[i].a, V[j].b) && lika(V[i].b, V[j].a))) return { kod: "dubbla", id: V[j].id };
      var los = V.filter(function (w) { return ![w.a, w.b].every(function (p) { return V.some(function (o) { return o.id !== w.id && vag(o) !== vag(w) && pa(o, p); }); }); })[0];
      if (V.length < f.vaggar) return { kod: "fa", antal: V.length, id: los && los.id }; if (los) return { kod: "glapp", id: los.id }; if (V.length > f.vaggar) return { kod: "manga", antal: V.length };
      var fel = f.typ && V.filter(function (w) { return w.typ !== f.typ; })[0]; if (fel) return { kod: "vaggtyp", id: fel.id, typ: fel.typ };
      if (f.mitt) { var m = V.map(function (w) { return mitt(M, w); }), xs = [], ys = []; m.forEach(function (q) { xs.push(q.a[0], q.b[0]); ys.push(q.a[1], q.b[1]); }); x = [Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)]; if (!lika(x, f.mitt)) return { kod: lika([x[1], x[0]], f.mitt) ? "vridet" : "storlek", b: x[0], h: x[1], vb: f.mitt[0], vh: f.mitt[1], hur: "mitt" }; }
      var mal = f.ytter || f.inner; if (mal) { var t = tj(M, V[0]), y = [B.x1 - B.x0, B.y1 - B.y0], in2 = [y[0] - 2 * t, y[1] - 2 * t], ar = f.ytter ? y : in2, andra = f.ytter ? in2 : y; if (!lika(ar, mal)) return { kod: lika(andra, mal) ? "fel-sida" : lika([y[0] - t, y[1] - t], mal) ? "mittlinje" : lika([ar[1], ar[0]], mal) ? "vridet" : "storlek", b: ar[0], h: ar[1], vb: mal[0], vh: mal[1], hur: f.ytter ? "ytter" : "inner" }; }
      var las = f.topp && V.filter(function (w) { return w.topp !== f.topp; })[0]; if (las) return { kod: "topp", id: las.id, antal: V.filter(function (w) { return w.topp !== f.topp; }).length };
    }
    if (f.dorrar) { var d = bredd(D, "dorr"); if (d.length !== f.dorrar.length) return { kod: "antal", kat: "dorr", har: d.length, vill: f.dorrar.length }; if (String(d) !== String(f.dorrar)) return { kod: "bredd", kat: "dorr", har: d, vill: f.dorrar }; }
    if (f.fonster) { var w2 = bredd(W, "fonster"); if (w2.length !== f.fonster.length) return { kod: "antal", kat: "fonster", har: w2.length, vill: f.fonster.length }; if (String(w2) !== String(f.fonster)) return { kod: "bredd", kat: "fonster", har: w2, vill: f.fonster }; }
    if (f.ratt) { var r = f.ratt.filter(function (q) { var o = el(M, q[0]); return !o || typ(M, o.kat, o.typ).b !== q[1]; })[0]; if (r) return { kod: "fel-sort", id: r[0], vill: r[1] }; }
    if (f.namn) { var nf = M.el.filter(function (o) { return o.vagg; }).map(function (o) { return typ(M, o.kat, o.typ); }).filter(function (q) { var z = /^(\d+)/.exec(q.namn); return !z || +z[1] !== q.b; })[0]; if (nf) return { kod: "namn-fel", namn: nf.namn, b: nf.b, kat: nf.kat }; }
    if (f.rum && !av(M, "rum").length) return { kod: "rum" };
    return { ok: true, yta: f.rum ? rum(M, av(M, "rum")[0].p).yta : 0 };
  }
  return { tom: tom, kopia: kopia, lika: lika, typ: typ, el: el, av: av, vag: vag, tj: tj, normal: normal, mitt: mitt, rekt: rekt, hojder: hojder, nyVagg: nyVagg, nyRekt: nyRekt, nyOppning: nyOppning, vaggI: vaggI, oppningI: oppningI, lage: lage, rum: rum, matt: matt, ram: ram, diagnos: diagnos, Sess: Sess, KORT: KORT, niv: function (M, id) { return hitta(M.niv, id); } };
});
