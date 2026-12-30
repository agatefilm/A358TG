/* CAD-övningarna, del a: geometri. Linjer och polylinjer i mm, OFFSET, TRIM och jämförelse mot facit. Ingen kod för sidan, så att den går att testa för sig (verktyg/test-cad.js). */
(function (rot, bygg) { if (typeof module !== "undefined" && module.exports) module.exports = bygg(); else rot.CAD_GEO = bygg(); })(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var TOL = 1; /* mm */
  function r3(x) { return Math.round(x * 1000) / 1000 + 0; }
  function P(x, y) { return [r3(x), r3(y)]; }
  function avst(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function lika(a, b, t) { return avst(a, b) <= (t === undefined ? TOL : t); }
  /* objekt: {id, p:[[x,y],...], sluten:bool, typ:"linje"|"pl"} */
  function bitar(o) { var L = [], n = o.p.length, i; for (i = 0; i < n - 1; i++) L.push([o.p[i], o.p[i + 1]]); if (o.sluten) L.push([o.p[n - 1], o.p[0]]); return L; }
  function narmast(p, s) { var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], q = dx * dx + dy * dy, t = q ? ((p[0] - s[0][0]) * dx + (p[1] - s[0][1]) * dy) / q : 0; t = Math.max(0, Math.min(1, t)); var k = [s[0][0] + t * dx, s[0][1] + t * dy]; return { t: t, p: k, d: avst(p, k) }; }
  function traff(o, p) { var b = null; bitar(o).forEach(function (s, i) { var n = narmast(p, s); if (!b || n.d < b.d - 1e-9) b = { d: n.d, u: i + n.t, i: i, p: n.p }; }); return b; }
  /* närmaste objekt inom tol */
  function hitta(L, p, tol) { var b = null; L.forEach(function (o) { var t = traff(o, p); if (t.d <= tol && (!b || t.d < b.d - 1e-9)) b = { d: t.d, u: t.u, o: o, p: t.p }; }); return b; }
  function yta(p) { var s = 0; p.forEach(function (a, i) { var b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2; }
  function inne(pkt, p) { var x = pkt[0], y = pkt[1], i, j, k = false; for (i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; }
  function ram(L) { var x = [], y = []; L.forEach(function (o) { o.p.forEach(function (q) { x.push(q[0]); y.push(q[1]); }); }); if (!x.length) return null; return { x0: Math.min.apply(0, x), y0: Math.min.apply(0, y), x1: Math.max.apply(0, x), y1: Math.max.apply(0, y) }; }
  function kors(a, b) { return a[0] * b[1] - a[1] * b[0]; }
  function rikt(s) { var l = avst(s[0], s[1]) || 1; return [(s[1][0] - s[0][0]) / l, (s[1][1] - s[0][1]) / l]; }

  /* ---------- OFFSET ---------- */
  function forskjut(o, d, sida) {
    var B = bitar(o), n = o.p.length, v; /* v = 1 åt vänster i ritriktningen, -1 åt höger */
    if (o.sluten) v = (inne(sida, o.p) ? 1 : -1) * (yta(o.p) > 0 ? 1 : -1);
    else { var t = traff(o, sida), s = B[t.i], k = kors(rikt(s), [sida[0] - s[0][0], sida[1] - s[0][1]]); if (Math.abs(k) < 1e-6) return { fel: "sida" }; v = k > 0 ? 1 : -1; }
    if (hitta([o], sida, 1e-3)) return { fel: "sida" };
    var F = B.map(function (s) { var r = rikt(s), nx = -r[1] * d * v, ny = r[0] * d * v; return [[s[0][0] + nx, s[0][1] + ny], [s[1][0] + nx, s[1][1] + ny]]; });
    function mote(a, b) { var ra = rikt(a), rb = rikt(b), q = kors(ra, rb); if (Math.abs(q) < 1e-9) return b[0]; var t = kors([b[0][0] - a[0][0], b[0][1] - a[0][1]], rb) / q; return [a[0][0] + ra[0] * t, a[0][1] + ra[1] * t]; }
    var ny = [], i;
    for (i = 0; i < n; i++) { if (o.sluten) ny.push(mote(F[(i + n - 1) % n], F[i])); else ny.push(i === 0 ? F[0][0] : i === n - 1 ? F[n - 2][1] : mote(F[i - 1], F[i])); }
    var res = { typ: o.typ, sluten: o.sluten, p: ny.map(function (q) { return P(q[0], q[1]); }) };
    var ok = bitar(res).every(function (s, j) { var a = rikt(B[j]), b = rikt(s); return avst(s[0], s[1]) > 1e-3 && a[0] * b[0] + a[1] * b[1] > 0.5; });
    return ok ? { obj: res, inat: !!o.sluten && inne(sida, o.p) } : { fel: "ryms" };
  }

  /* ---------- TRIM ---------- */
  function skarning(s, t) { /* parametrar längs s där t korsar, rör vid eller börjar överlappa */
    var a = [s[1][0] - s[0][0], s[1][1] - s[0][1]], b = [t[1][0] - t[0][0], t[1][1] - t[0][1]], c = [t[0][0] - s[0][0], t[0][1] - s[0][1]], q = kors(a, b), la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
    if (!la || !lb) return [];
    if (Math.abs(q) < 1e-6 * la * lb) { if (Math.abs(kors(c, a)) / la > 0.01) return []; return [t[0], t[1]].map(function (p) { return ((p[0] - s[0][0]) * a[0] + (p[1] - s[0][1]) * a[1]) / (la * la); }).filter(function (u) { return u >= 0 && u <= 1; }); }
    var u = kors(c, b) / q, w = kors(c, a) / q, eu = 0.01 / la, ew = 0.01 / lb; return u >= -eu && u <= 1 + eu && w >= -ew && w <= 1 + ew ? [Math.max(0, Math.min(1, u))] : [];
  }
  function pa(o, u) { var B = bitar(o), i = Math.min(B.length - 1, Math.floor(u + 1e-12)), t = u - i; return P(B[i][0][0] + (B[i][1][0] - B[i][0][0]) * t, B[i][0][1] + (B[i][1][1] - B[i][0][1]) * t); }
  function del(o, a, b) { var N = bitar(o).length, p = [pa(o, a % N === 0 && a === N ? N : a)], i, u; for (i = Math.floor(a) + 1; i < b - 1e-9; i++) p.push(P(o.p[i % o.p.length][0], o.p[i % o.p.length][1])); u = b > N ? b - N : b; p.push(pa(o, u)); return p.filter(function (q, j) { return !j || !lika(q, p[j - 1], 0.01); }); }
  function klipp(L, o, u) {
    var B = bitar(o), N = B.length, C = [];
    L.forEach(function (x) { if (x === o) return; bitar(x).forEach(function (t) { B.forEach(function (s, i) { skarning(s, t).forEach(function (k) { C.push(i + k); }); }); }); });
    C.sort(function (a, b) { return a - b; });
    function sammaPkt(a, b) { return lika(pa(o, a), pa(o, b), 0.05); }
    C = C.filter(function (c, i) { return !i || !sammaPkt(c, C[i - 1]); });
    function ny(p) { return { typ: o.typ === "linje" ? "linje" : "pl", sluten: false, p: p }; }
    if (o.sluten) {
      if (C.length > 1 && sammaPkt(C[0], C[C.length - 1])) C.pop();
      if (C.length < 2) return C.length ? { fel: "en-kant" } : { bort: o.p.concat([o.p[0]]), kvar: [], hela: true };
      var hi = C.filter(function (c) { return c > u + 1e-9; })[0], lo = C.filter(function (c) { return c <= u + 1e-9; }).pop();
      if (hi === undefined) hi = C[0] + N; if (lo === undefined) lo = C[C.length - 1] - N;
      if (lo < 0) { lo += N; hi += N; }
      return { bort: del(o, lo, hi), kvar: [ny(del(o, hi >= N ? hi - N : hi, hi >= N ? lo : lo + N))] };
    }
    C = C.filter(function (c) { return !lika(pa(o, c), o.p[0], 0.05) && !lika(pa(o, c), o.p[o.p.length - 1], 0.05); });
    if (!C.length) return { bort: o.p.slice(), kvar: [], hela: true };
    var l = 0, h = N; C.forEach(function (c) { if (c <= u) l = c; }); C.slice().reverse().forEach(function (c) { if (c > u) h = c; });
    var K = []; if (l > 0) K.push(ny(del(o, 0, l))); if (h < N) K.push(ny(del(o, h, N))); return { bort: del(o, l, h), kvar: K };
  }

  /* ---------- facit och jämförelse ---------- */
  function innanfor(p, d) { var r = forskjut({ typ: "pl", sluten: true, p: p }, d, mitt(p)); return r.obj.p; }
  function mitt(p) { var x0 = p[0], k = [[1, 1], [1, -1], [-1, 1], [-1, -1]], i, q; for (i = 0; i < 4; i++) { q = [x0[0] + k[i][0], x0[1] + k[i][1]]; if (inne(q, p)) return q; } return p[0]; }
  /* form: {ytter:[[x,y],...], vagg:mm, oppning:[[x,y],[x,y]] på ytterkonturen} eller {linjer:[[x1,y1,x2,y2],...]} */
  function facit(f) {
    if (f.linjer) return f.linjer.map(function (l) { return [[l[0], l[1]], [l[2], l[3]]]; });
    var y = { p: f.ytter, sluten: true }, L = bitar(y);
    if (!f.vagg) return L;
    var inre = { p: innanfor(f.ytter, f.vagg), sluten: true }, I = bitar(inre); L = L.concat(I);
    if (f.oppning) {
      var a = f.oppning[0], b = f.oppning[1], t = traff(y, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), r = rikt(bitar(y)[t.i]), v = yta(f.ytter) > 0 ? 1 : -1, nx = [-r[1] * v * f.vagg, r[0] * v * f.vagg];
      var a2 = P(a[0] + nx[0], a[1] + nx[1]), b2 = P(b[0] + nx[0], b[1] + nx[1]);
      L = minus(minus(L, [a, b]), [a2, b2]).concat([[a, a2], [b, b2]]);
    }
    return L;
  }
  function nyckel(s) { if (Math.abs(s[0][1] - s[1][1]) <= TOL) return "h"; if (Math.abs(s[0][0] - s[1][0]) <= TOL) return "v"; return "s"; }
  function spann(s) { var h = nyckel(s) === "h" ? 0 : 1; return { r: h ? "v" : "h", c: (s[0][1 - h] + s[1][1 - h]) / 2, a: Math.min(s[0][h], s[1][h]), b: Math.max(s[0][h], s[1][h]) }; }
  function till(sp) { return sp.r === "h" ? [P(sp.a, sp.c), P(sp.b, sp.c)] : [P(sp.c, sp.a), P(sp.c, sp.b)]; }
  function minus(L, s) { var q = spann(s), U = []; L.forEach(function (x) { if (nyckel(x) === "s") { U.push(x); return; } var w = spann(x); if (w.r !== q.r || Math.abs(w.c - q.c) > TOL || w.b <= q.a + TOL || w.a >= q.b - TOL) { U.push(x); return; } if (q.a - w.a > TOL) U.push(till({ r: w.r, c: w.c, a: w.a, b: q.a })); if (w.b - q.b > TOL) U.push(till({ r: w.r, c: w.c, a: q.b, b: w.b })); }); return U; }
  function minusAlla(L, M) { M.forEach(function (m) { L = minus(L, m); }); return L; }
  function langd(L) { return L.reduce(function (s, x) { return s + avst(x[0], x[1]); }, 0); }
  function alla(O) { var L = []; O.forEach(function (o) { L = L.concat(bitar(o).filter(function (s) { return avst(s[0], s[1]) > 0.01; })); }); return L; }
  function dubbla(L) { var D = [], i, j; for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) { if (nyckel(L[i]) === "s" || nyckel(L[j]) === "s") continue; var a = spann(L[i]), b = spann(L[j]); if (a.r === b.r && Math.abs(a.c - b.c) <= TOL) { var lo = Math.max(a.a, b.a), hi = Math.min(a.b, b.b); if (hi - lo > TOL) D.push(till({ r: a.r, c: a.c, a: lo, b: hi })); } } return D; }
  function jamfor(O, F) { var L = alla(O), sn = L.filter(function (s) { return nyckel(s) === "s"; }), R = L.filter(function (s) { return nyckel(s) !== "s"; }); var snF = F.filter(function (s) { return nyckel(s) === "s"; }), RF = F.filter(function (s) { return nyckel(s) !== "s"; });
    function harSned(s, M) { return M.some(function (m) { return (lika(m[0], s[0]) && lika(m[1], s[1])) || (lika(m[0], s[1]) && lika(m[1], s[0])); }); }
    var u = { saknas: minusAlla(RF, R).concat(snF.filter(function (s) { return !harSned(s, sn); })), extra: minusAlla(R, RF).concat(sn.filter(function (s) { return !harSned(s, snF); })), sneda: sn.filter(function (s) { return !harSned(s, snF); }), dubbla: dubbla(L) }; u.ok = !u.saknas.length && !u.extra.length && !u.dubbla.length; return u; }

  /* Vad är fel, i den ordning det är klokt att rätta? Ger en lista med {kod, ...mått}. */
  function diagnos(O, f) {
    var F = facit(f), J = jamfor(O, F), D = []; J.D = D; if (J.ok) return J;
    var L = alla(O), R = ram(O); if (!L.length) { D.push({ kod: "tomt" }); return J; }
    if (J.sneda.length) D.push({ kod: "sned", antal: J.sneda.length, visa: J.sneda });
    if (f.ytter) {
      var M = ram([{ p: f.ytter }]), b = M.x1 - M.x0, h = M.y1 - M.y0, B = R.x1 - R.x0, H = R.y1 - R.y0, w = f.vagg || 0;
      if (w && Math.abs(B - b - 2 * w) <= TOL && Math.abs(H - h - 2 * w) <= TOL && Math.abs(R.x0 - M.x0 + w) <= TOL) D.push({ kod: "utanfor", b: B, h: H });
      else if (Math.abs(B - b) > TOL || Math.abs(H - h) > TOL) D.push({ kod: "ytter", b: B, h: H, vb: b, vh: h });
      else if (Math.abs(R.x0 - M.x0) > TOL || Math.abs(R.y0 - M.y0) > TOL) D.push({ kod: "plats", x: R.x0, y: R.y0 });
      else if (w) {
        /* väggtjocklek: finns en lång vågrät och lodrät linje på annat avstånd än w? */
        var kand = {}; L.forEach(function (s) { if (nyckel(s) === "s") return; var q = spann(s), l = q.b - q.a, d = q.r === "h" ? [q.c - M.y0, M.y1 - q.c] : [q.c - M.x0, M.x1 - q.c]; if (l < 0.55 * (q.r === "h" ? b : h)) return; var m = Math.min(d[0], d[1]); if (m > TOL) { var k = Math.round(m); kand[k] = (kand[k] || 0) + 1; } });
        var fel = Object.keys(kand).filter(function (k) { return Math.abs(k - w) > TOL && k < Math.min(b, h) / 2; }), ratt = Object.keys(kand).filter(function (k) { return Math.abs(k - w) <= TOL; });
        if (fel.length) D.push({ kod: "tjocklek", d: +fel[0], v: w }); else if (!ratt.length) D.push({ kod: "ingen-vagg", v: w });
        else {
          var I = innanfor(f.ytter, w), inreRam = ram([{ p: I }]);
          var horn = J.extra.filter(function (s) { return avst(s[0], s[1]) <= w + TOL && !iOppning(s, f) && !(f.oppning && tvars(s, f)); });
          if (horn.length) D.push({ kod: "horn", antal: horn.length, visa: horn });
          if (f.oppning) {
            var smyg = J.saknas.filter(function (s) { return iOppning(s, f) && Math.abs(avst(s[0], s[1]) - w) <= TOL; }), bandR = J.extra.filter(function (s) { return iOppning(s, f); });
            var smygFel = L.filter(function (s) { return nyckel(s) !== "s" && Math.abs(avst(s[0], s[1]) - w) <= TOL && tvars(s, f); });
            if (smygFel.length && smyg.length) D.push({ kod: "fel-plats", visa: smygFel, smyg: smygFel.map(function (s) { return spann(s).c; }).sort(function (x, y) { return x - y; }) });
            else if (smyg.length) D.push({ kod: "smyg", antal: smyg.length });
            else if (bandR.length) D.push({ kod: "oklippt", antal: bandR.length, visa: bandR });
          }
          if (inreRam && J.saknas.some(function (s) { return !iOppning(s, f); })) D.push({ kod: "glapp" });
        }
      }
    }
    if (J.dubbla.length) D.push({ kod: "dubbla", antal: J.dubbla.length, visa: J.dubbla });
    if (!D.length) D.push({ kod: J.extra.length && !J.saknas.length ? "extra" : J.saknas.length && !J.extra.length ? "saknas" : "annat", visa: J.extra });
    return J;
  }
  function oppYta(f) { var a = f.oppning[0], b = f.oppning[1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = traff({ p: f.ytter, sluten: true }, m), r = rikt(bitar({ p: f.ytter, sluten: true })[t.i]), v = yta(f.ytter) > 0 ? 1 : -1; return ram([{ p: [a, b, [a[0] - r[1] * v * f.vagg, a[1] + r[0] * v * f.vagg], [b[0] - r[1] * v * f.vagg, b[1] + r[0] * v * f.vagg]] }]); }
  function iOppning(s, f) { if (!f.oppning) return false; var y = oppYta(f), m = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2]; return m[0] >= y.x0 - TOL && m[0] <= y.x1 + TOL && m[1] >= y.y0 - TOL && m[1] <= y.y1 + TOL; }
  /* kort linje tvärs över samma vägg som öppningen, men på fel ställe */
  function tvars(s, f) { var y = oppYta(f), h = y.x1 - y.x0 > y.y1 - y.y0, q = spann(s); if (q.r !== (h ? "v" : "h")) return false; var lo = h ? y.y0 : y.x0, hi = h ? y.y1 : y.x1; if (Math.abs(q.a - lo) > TOL || Math.abs(q.b - hi) > TOL) return false; return Math.abs(q.c - (h ? y.x0 : y.y0)) > TOL && Math.abs(q.c - (h ? y.x1 : y.y1)) > TOL && !horn(q, f, h); }
  function horn(q, f, h) { var M = ram([{ p: f.ytter }]), lo = h ? M.x0 : M.y0, hi = h ? M.x1 : M.y1; return q.c - lo <= f.vagg + TOL || hi - q.c <= f.vagg + TOL; }
  return { TOL: TOL, P: P, avst: avst, lika: lika, bitar: bitar, narmast: narmast, traff: traff, hitta: hitta, yta: yta, inne: inne, ram: ram, forskjut: forskjut, klipp: klipp, skarning: skarning, innanfor: innanfor, facit: facit, jamfor: jamfor, diagnos: diagnos, langd: langd, alla: alla, spann: spann, nyckel: nyckel };
});
