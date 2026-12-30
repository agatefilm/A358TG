/* CAD-övningarna, del b: kommandotolken. Tar emot text och klick, ändrar ritningen och säger vad som hände. Ingen kod för sidan. Texterna på kommandoraden följer AutoCAD i förenklad form. */
(function (rot, bygg) { if (typeof module !== "undefined" && module.exports) module.exports = bygg(require("./cad_geometri.js")); else rot.CAD_TOLK = bygg(rot.CAD_GEO); })(typeof window !== "undefined" ? window : this, function (G) {
  "use strict";
  var ALIAS = { L: "LINE", LINE: "LINE", REC: "RECTANG", RECTANG: "RECTANG", RECTANGLE: "RECTANG", O: "OFFSET", OFFSET: "OFFSET", TR: "TRIM", TRIM: "TRIM", E: "ERASE", ERASE: "ERASE", U: "UNDO", UNDO: "UNDO", Z: "ZOOM", ZOOM: "ZOOM" };
  /* kommandon som finns i AutoCAD men inte här */
  var FINNS = { C: "CIRCLE", CIRCLE: "CIRCLE", PL: "PLINE", PLINE: "PLINE", F: "FILLET", FILLET: "FILLET", M: "MOVE", MOVE: "MOVE", CO: "COPY", COPY: "COPY", X: "EXPLODE", EXPLODE: "EXPLODE", EX: "EXTEND", EXTEND: "EXTEND", A: "ARC", ARC: "ARC", MI: "MIRROR", MIRROR: "MIRROR", RO: "ROTATE", ROTATE: "ROTATE", J: "JOIN", JOIN: "JOIN", LA: "LAYER", LAYER: "LAYER", H: "HATCH", HATCH: "HATCH", DLI: "DIMLINEAR", DI: "DIST", DIST: "DIST", AA: "AREA", AREA: "AREA", UNITS: "UNITS", UN: "UNITS", B: "BLOCK", BLOCK: "BLOCK", I: "INSERT", INSERT: "INSERT", S: "STRETCH", STRETCH: "STRETCH", T: "MTEXT", TEXT: "TEXT", SAVE: "SAVE", QSAVE: "QSAVE", NEW: "NEW", OPEN: "OPEN" };
  var SV = {
    tom: "Programmet är ledigt. Skriv ett kommando.",
    linje1: "Var ska linjen börja? Ange en punkt.", linje2: "Vart ska linjen gå? Ange nästa punkt, eller tryck Enter om du är klar.",
    rekt1: "Var ligger första hörnet?", rekt2: "Var ligger motsatta hörnet?",
    off1: "Hur stort avstånd?", off2: "Vilket objekt vill du kopiera? Klicka på det. Enter avslutar.", off3: "Åt vilket håll? Klicka på den sidan.",
    trim: "Klicka på den bit som ska bort. Enter avslutar.", era: "Klicka på det som ska raderas. Enter raderar.", zoom: "Hur vill du zooma? Skriv E för att visa allt."
  };
  function Tolk(tillatna) { this.till = tillatna || ["LINE", "RECTANG", "OFFSET", "TRIM", "ERASE", "UNDO", "ZOOM"]; this.nollstall(); }
  var T = Tolk.prototype;
  T.nollstall = function () { this.obj = []; this.nid = 1; this.cmd = null; this.d = {}; this.sen = null; this.avst = null; this.hist = []; this.start = null; this.logg = []; };
  T.spara = function () { return JSON.stringify({ o: this.obj, n: this.nid, c: this.cmd, d: this.d, s: this.sen, a: this.avst, h: this.hist, t: this.start, l: this.logg.slice(-60) }); };
  T.hamta = function (s) { s = JSON.parse(s); this.obj = s.o; this.nid = s.n; this.cmd = s.c; this.d = s.d; this.sen = s.s; this.avst = s.a; this.hist = s.h; this.start = s.t; this.logg = s.l; };
  T.vill = function () { var c = this.cmd, d = this.d; if (!c) return "kommando"; if (c === "LINE" || c === "RECTANG") return "punkt"; if (c === "OFFSET") return d.s === 1 ? "tal" : d.s === 2 ? "objekt" : "sida"; if (c === "ZOOM") return "val"; return "objekt"; };
  T.lage = function () { var c = this.cmd, d = this.d; if (!c) return "tom"; return c === "LINE" ? (d.p.length ? "linje2" : "linje1") : c === "RECTANG" ? (d.p ? "rekt2" : "rekt1") : c === "OFFSET" ? "off" + d.s : c === "TRIM" ? "trim" : c === "ERASE" ? "era" : "zoom"; };
  T.prompt = function () {
    var c = this.cmd, d = this.d;
    switch (this.lage()) {
      case "tom": return "Type a command:";
      case "linje1": return "Specify first point:";
      case "linje2": return d.p.length > 2 ? "Specify next point or [Close Undo]:" : "Specify next point or [Undo]:";
      case "rekt1": return "Specify first corner point:";
      case "rekt2": return "Specify other corner point:";
      case "off1": return "Specify offset distance" + (this.avst ? " <" + this.avst + ">" : "") + ":";
      case "off2": return "Select object to offset or [Exit Undo] <Exit>:";
      case "off3": return "Specify point on side to offset:";
      case "trim": return "Select object to trim:";
      case "era": return "Select objects:";
      default: return c + " [All Extents Window] <real time>:";
    }
  };
  T.svenska = function () { return SV[this.lage()]; };
  T.sista = function () { return this.cmd === "LINE" && this.d.p.length ? this.d.p[this.d.p.length - 1] : this.cmd === "RECTANG" && this.d.p ? this.d.p : null; };
  T.lagg = function (o) { o.id = this.nid++; this.obj.push(o); return o; };
  T.fel = function (f, x) { var e = { kod: "fel", fel: f }; for (var k in x) e[k] = x[k]; var en = { okant: "Unknown command \"" + (x && x.text) + "\".", "mitt-i": "Point or option keyword required.", "bara-tal": "Point or option keyword required.", "decimal": "Invalid point.", "punkt": "Invalid point.", "tal": "Requires numeric distance.", "ej-har": "", "inget-objekt": "No object found.", "ryms": "Cannot offset that object.", "sida": "" }[f]; if (en) this.logg.push(en); return e; };
  T.borja = function (c) { this.cmd = c; this.sen = c; this.start = JSON.stringify(this.obj); this.d = c === "LINE" ? { p: [], id: [] } : c === "OFFSET" ? { s: 1, u: [] } : c === "TRIM" ? { u: [] } : c === "ERASE" ? { v: [] } : {}; return { kod: "start", cmd: c }; };
  T.sluta = function (hur) { var c = this.cmd; if (c && this.start !== null && this.start !== JSON.stringify(this.obj)) this.hist.push(this.start); this.cmd = null; this.d = {}; this.start = null; return { kod: hur || "slut", cmd: c }; };
  T.esc = function () { if (!this.cmd) return { kod: "esc", cmd: null }; this.logg.push("*Cancel*"); return this.sluta("esc"); };
  T.angra = function () { if (this.cmd) return this.fel("mitt-i", { cmd: this.cmd }); if (!this.hist.length) { this.logg.push("Nothing to undo"); return { kod: "inget-angra" }; } this.obj = JSON.parse(this.hist.pop()); this.logg.push("UNDO"); return { kod: "angrat" }; };

  /* "3000,0"  "@3000,0"  "@3000<90"  "#0,0". Komma skiljer x och y, punkt är decimaltecken. */
  T.punkt = function (s) {
    var r = this.sista(), t = s.replace(/\s/g, ""), rel = t[0] === "@", abs = t[0] === "#", k = rel || abs ? t.slice(1) : t, m, N = "[-+]?\\d*\\.?\\d+";
    if ((m = new RegExp("^(" + N + ")<(" + N + ")$").exec(k))) { var v = m[2] * Math.PI / 180, b = rel || !r ? (r || [0, 0]) : [0, 0]; if (!rel) b = [0, 0]; return { p: G.P(b[0] + m[1] * Math.cos(v), b[1] + m[1] * Math.sin(v)), rel: rel }; }
    if ((m = new RegExp("^(" + N + "),(" + N + ")$").exec(k))) { var q = [+m[1], +m[2]]; return { p: rel && r ? G.P(r[0] + q[0], r[1] + q[1]) : G.P(q[0], q[1]), rel: rel, tal: q, bas: r }; }
    if (new RegExp("^" + N + "$").test(k)) return { tal1: +k, rel: rel };
    if (/^[-+\d.,]+$/.test(k) && (k.match(/,/g) || []).length > 1) return { fel: "decimal" };
    return { fel: /[a-zåäö]/i.test(k) ? "ord" : "punkt" };
  };
  /* text och Enter. x.rikt = punkt som pekaren står på, för att kunna skriva bara längden */
  T.svar = function (text, x) {
    var s = String(text === undefined ? "" : text).trim(), S = s.toUpperCase(), c = this.cmd, d = this.d; x = x || {};
    this.logg.push(this.prompt() + " " + s);
    if (!c) {
      if (!S) { if (!this.sen) return { kod: "tomt" }; return this.kor(this.sen, true); }
      if (/^[@#]?[-+]?[\d.]/.test(S)) return this.fel("inget-kommando", { text: s });
      if (ALIAS[S]) return this.kor(ALIAS[S]);
      if (FINNS[S]) return this.fel("ej-har", { cmd: FINNS[S], text: s });
      return this.fel("okant", { text: s });
    }
    if (c === "ZOOM") { this.sluta(); return S === "E" || S === "EXTENTS" || S === "A" || S === "ALL" ? { kod: "zoom" } : { kod: "slut", cmd: c }; }
    if (!S) return this.enter();
    if (c === "LINE" && (S === "U" || S === "UNDO")) { if (!d.p.length) return this.fel("inget"); d.p.pop(); if (d.id.length) { var b = d.id.pop(); this.obj = this.obj.filter(function (o) { return o.id !== b; }); } return { kod: "backat" }; }
    if (c === "LINE" && (S === "C" || S === "CLOSE")) { if (d.p.length < 3) return this.fel("for-fa"); this.linje(d.p[d.p.length - 1], d.p[0]); this.sluta(); return { kod: "slutit", cmd: c }; }
    if ((c === "OFFSET" || c === "TRIM") && (S === "U" || S === "UNDO")) { if (!d.u.length) return this.fel("inget"); this.obj = JSON.parse(d.u.pop()); if (c === "OFFSET") d.s = 2; return { kod: "backat" }; }
    if (c === "OFFSET" && d.s === 2 && (S === "E" || S === "EXIT")) return this.sluta();
    if (c === "OFFSET" && d.s === 1) { var t = s.replace(/\s/g, ""); if (/^\d+,\d+$/.test(t)) return this.fel("decimal", { text: s }); if (!/^\d*\.?\d+$/.test(t)) return ALIAS[S] || FINNS[S] ? this.fel("mitt-i", { cmd: c, nytt: ALIAS[S] || FINNS[S] }) : this.fel("tal", { text: s }); if (+t <= 0) return this.fel("tal", { text: s }); this.avst = +t; d.s = 2; return { kod: "avstand", d: +t }; }
    var p = this.punkt(s);
    if (p.fel === "ord") return ALIAS[S] || FINNS[S] ? this.fel("mitt-i", { cmd: c, nytt: ALIAS[S] || FINNS[S] }) : this.fel("punkt", { text: s });
    if (p.fel) return this.fel(p.fel, { text: s });
    if (p.tal1 !== undefined) {
      var bas = this.sista(); if (c !== "LINE" || !bas || !x.rikt || G.avst(bas, x.rikt) < 1) return this.fel("bara-tal", { text: s, n: p.tal1 });
      var l = G.avst(bas, x.rikt); p = { p: G.P(bas[0] + (x.rikt[0] - bas[0]) / l * p.tal1, bas[1] + (x.rikt[1] - bas[1]) / l * p.tal1), rel: true };
    }
    return this.klick(p.p, { tol: 1, text: s, rel: p.rel, tal: p.tal, bas: p.bas });
  };
  T.kor = function (c, igen) { if (this.till.indexOf(c) < 0) return this.fel("ej-har", { cmd: c, text: c }); if (c === "UNDO") return this.angra(); var e = this.borja(c); if (igen) e.igen = true; return e; };
  T.enter = function () {
    var c = this.cmd, d = this.d;
    if (c === "LINE") { return d.p.length ? this.sluta() : this.sluta(); }
    if (c === "RECTANG") return this.fel("punkt", { text: "" });
    if (c === "OFFSET") { if (d.s === 1) { if (!this.avst) return this.fel("tal", { text: "" }); d.s = 2; return { kod: "avstand", d: this.avst, samma: true }; } if (d.s === 3) return this.fel("sida-kravs"); return this.sluta(); }
    if (c === "ERASE") { var v = d.v; if (v.length) this.obj = this.obj.filter(function (o) { return v.indexOf(o.id) < 0; }); this.sluta(); return { kod: "raderat", antal: v.length, id: v }; }
    return this.sluta();
  };
  T.linje = function (a, b) { var o = this.lagg({ typ: "linje", sluten: false, p: [a, b] }); this.d.id.push(o.id); return o; };
  /* ett klick, eller en punkt som skrevs in. x.tol = träffyta i mm */
  T.klick = function (p, x) {
    var c = this.cmd, d = this.d, e, h; x = x || {}; p = G.P(p[0], p[1]);
    function med(o) { o.p = o.p || p; o.text = x.text; o.rel = x.rel; o.tal = x.tal; o.bas = x.bas; return o; }
    if (!c) return { kod: "klick-tomt", p: p };
    if (c === "LINE") { if (d.p.length) { if (G.lika(p, d.p[d.p.length - 1], 0.01)) return this.fel("samma-punkt"); this.linje(d.p[d.p.length - 1], p); } d.p.push(p); return med({ kod: "punkt", nr: d.p.length }); }
    if (c === "RECTANG") { if (!d.p) { d.p = p; return med({ kod: "punkt", nr: 1 }); } if (Math.abs(p[0] - d.p[0]) < 0.01 || Math.abs(p[1] - d.p[1]) < 0.01) return this.fel("platt", { text: x.text }); var a = d.p; e = this.lagg({ typ: "pl", sluten: true, p: [a, G.P(p[0], a[1]), p, G.P(a[0], p[1])] }); this.sluta(); return med({ kod: "punkt", nr: 2, rekt: e.id, cmdslut: true }); }
    if (c === "OFFSET" && d.s === 3) {
      var o = this.obj.filter(function (q) { return q.id === d.o; })[0], f = G.forskjut(o, this.avst, p); if (f.fel) return this.fel(f.fel, { d: this.avst });
      d.u.push(JSON.stringify(this.obj)); e = this.lagg(f.obj); d.s = 2; return { kod: "offset", ny: e.id, av: o.id, inat: f.inat, p: p };
    }
    if (c === "ZOOM") return this.fel("punkt");
    h = G.hitta(this.obj, p, x.tol === undefined ? 1 : x.tol); if (!h) return this.fel("inget-objekt", { p: p, text: x.text });
    if (c === "OFFSET") { if (d.s === 1) return this.fel("tal", { text: "" }); d.o = h.o.id; d.s = 3; return { kod: "valt", id: h.o.id, p: h.p }; }
    if (c === "ERASE") { if (d.v.indexOf(h.o.id) < 0) d.v.push(h.o.id); return { kod: "valt", id: h.o.id, p: h.p, antal: d.v.length }; }
    var k = G.klipp(this.obj, h.o, h.u); if (k.fel) return this.fel(k.fel);
    d.u.push(JSON.stringify(this.obj)); var i = this.obj.indexOf(h.o), jag = this; this.obj.splice(i, 1); k.kvar.forEach(function (q) { jag.lagg(q); });
    return { kod: "klippt", bort: k.bort, hela: !!k.hela, p: h.p };
  };
  Tolk.ALIAS = ALIAS; Tolk.FINNS = FINNS; return Tolk;
});
