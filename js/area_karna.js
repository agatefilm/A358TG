/* Räknekärnan i övningen "Area från planritning": area, facit, felvärden och diagnos. Ingen kod för sidan, så att den går att testa för sig. */
(function (rot, bygg) { if (typeof module !== "undefined" && module.exports) module.exports = bygg(); else rot.AREA_KARNA = bygg(); })(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  function m2(mm2) { return mm2 / 1e6; }
  function runda(x, n) { var p = Math.pow(10, n === undefined ? 6 : n); return Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * p) / p; }
  /* 69.56 blir "69,56" */
  function tal(x, n) { return runda(x, n === undefined ? 2 : n).toFixed(n === undefined ? 2 : n).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d),)/g, "\u00a0"); }
  function meter(mm) { var d = mm % 100 === 0 ? 1 : mm % 10 === 0 ? 2 : 3; return (mm / 1000).toFixed(d).replace(".", ","); }
  function mm(x) { x = String(Math.round(x)); return x.length > 4 ? x.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : x; }
  /* "69 560 000", "69,56 m²" och "69.56" */
  function las(s) {
    s = String(s === undefined || s === null ? "" : s).replace(/m²|m2|mm²|mm2|mm|m$/gi, "").replace(/[\s\u00a0]/g, "");
    if (s.indexOf(",") > -1 && s.indexOf(".") > -1) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "") : s.replace(/,/g, "");
    s = s.replace(",", "."); return /^-?\d*\.?\d+$|^-?\d+\.$/.test(s) ? parseFloat(s) : NaN;
  }
  function yta(P) { var s = 0; P.forEach(function (p, i) { var q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; }
  function ram(P) { var x = P.map(function (p) { return p[0]; }), y = P.map(function (p) { return p[1]; }), a = Math.min.apply(0, x), b = Math.min.apply(0, y); return { x: a, y: b, b: Math.max.apply(0, x) - a, h: Math.max.apply(0, y) - b }; }
  /* Flytta varje sida o mm inåt. Gäller former med räta hörn, angivna medurs i bilden */
  function innanfor(P, o) {
    var n = P.length;
    return P.map(function (p, i) {
      var f = P[(i + n - 1) % n], e = P[(i + 1) % n];
      function norm(a, b) { var dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]); return [-dy, dx]; }
      var a = norm(f, p), b = norm(p, e); return [p[0] + (a[0] + b[0]) * o, p[1] + (a[1] + b[1]) * o];
    });
  }
  /* Hörnet som är urtaget ur en L-form: storlek och läge. null för en rektangel */
  function hal(P) {
    var r = ram(P), a = r.b * r.h - yta(P); if (a < 1) return null;
    var H = [[r.x, r.y], [r.x + r.b, r.y], [r.x + r.b, r.y + r.h], [r.x, r.y + r.h]], saknas = H.filter(function (h) { return !P.some(function (p) { return p[0] === h[0] && p[1] === h[1]; }); });
    if (P.length !== 6 || saknas.length !== 1) return null;
    var inre = P.filter(function (p) { return p[0] !== r.x && p[0] !== r.x + r.b && p[1] !== r.y && p[1] !== r.y + r.h; })[0], s = saknas[0];
    return { x: Math.min(inre[0], s[0]), y: Math.min(inre[1], s[1]), b: Math.abs(inre[0] - s[0]), h: Math.abs(inre[1] - s[1]), horn: inre };
  }
  function innervagg(H) { return (H.inner || []).reduce(function (s, w) { return s + w.b * w.h; }, 0); }
  function facit(H) { var i = yta(innanfor(H.ytter, H.vagg)); return { BTA: m2(yta(H.ytter)), BOA: m2(i), RUM: m2(i - innervagg(H)) }; }

  /* Alla fel vi känner igen. typ: las, grans eller rakna. hur: så säger studenten själv att det gick till */
  function felen(H, vad) {
    var F = [], f = facit(H), r = ram(H.ytter), v = H.vagg, h = hal(H.ytter), bort = h ? h.b * h.h : 0, iv = innervagg(H), L = r.b, B = r.h;
    function lagg(id, typ, a, text, hur) { a = m2(a); if (a > 0) F.push({ id: id, typ: typ, varde: a, text: text, hur: hur }); }
    var ute = L * B - bort, inne = (L - 2 * v) * (B - 2 * v) - bort, minus = vad === "RUM" ? iv : 0, vagg = mm(v);
    if (vad === "BTA") {
      lagg("insida", "grans", inne, "Du mätte till ytterväggarnas insida. BTA mäts till utsidan, så ytterväggarna ska räknas med.", "Jag mätte till insidan");
      lagg("ensida", "rakna", (L - v) * (B - v) - bort, "Du drog av väggen. I BTA dras inget av, måtten till utsidan används som de står.", "Jag drog av väggen en gång per riktning");
      lagg("mitt", "grans", (L - v) * (B - v) - bort, "Du mätte till väggens mitt. BTA mäts till utsidan.", "Jag mätte till väggens mitt");
    } else {
      lagg("utsida", "grans", ute - minus, "Du räknade med ytterväggarna. " + (vad === "BOA" ? "BOA" : "Rummens golv") + " mäts till ytterväggarnas insida, så väggen ska bort på båda sidor.", "Jag använde måtten till utsidan");
      lagg("ensida", "rakna", (L - v) * (B - v) - bort - minus, "Du drog av väggen en gång per riktning. Det finns en vägg i varje ände, så " + vagg + " ska bort två gånger.", "Jag drog av " + vagg + " en gång per riktning");
      lagg("mitt", "grans", (L - v) * (B - v) - bort - minus, "Du mätte till väggens mitt. Gränsen går vid insidan, alltså hela väggtjockleken in från utsidan.", "Jag mätte till väggens mitt");
      lagg("baralangd", "rakna", (L - 2 * v) * B - bort - minus, "Du drog av väggarna på längden men inte på bredden. Båda riktningarna har en vägg i varje ände.", "Jag drog bara av på längden");
      lagg("barabredd", "rakna", L * (B - 2 * v) - bort - minus, "Du drog av väggarna på bredden men inte på längden. Båda riktningarna har en vägg i varje ände.", "Jag drog bara av på bredden");
      if (iv && vad === "BOA") { lagg("innervagg", "grans", inne - iv, "Du drog av innerväggen. I BOA räknas innerväggar inom bostaden med. Det du har räknat ut är summan av rummen.", "Jag drog av innerväggen"); lagg("utsidaminus", "grans", ute - iv, "Två saker blev fel: du räknade med ytterväggarna, och du drog av innerväggen. BOA är tvärtom: ytterväggarna bort, innerväggen kvar.", "Yttermåtten minus innerväggen"); }
      if (iv && vad === "RUM") { lagg("medinner", "grans", inne, "Du har räknat ut BOA. Innerväggen är inte golv i något rum, så den ska dras av här.", "Jag tog med innerväggen"); lagg("tvainner", "rakna", inne - 2 * iv, "Du drog av innerväggen två gånger. Den finns bara en gång i planen.", "Jag drog av innerväggen två gånger"); }
      if (vad === "RUM") lagg("bta", "grans", ute, "Du räknade ut BTA. För rummen ska både ytterväggar och innerväggar bort.", "Jag använde måtten till utsidan");
    }
    if (h) {
      var o = vad === "BTA" ? 0 : v, W = L - 2 * o, D = B - 2 * o, b = h.b, d = h.h, dl = [["liggande", W * (D - d)], ["stående", (W - b) * D], ["kort", (W - b) * d], ["kort", b * (D - d)]];
      lagg("halglomt", "rakna", W * D, "Du räknade hela rektangeln runt huset. Hörnet som saknas måste dras av.", "Jag drog aldrig av hörnet");
      lagg("dubbelt", "rakna", W * (D - d) + (W - b) * D, "Hörnet där delarna möts är räknat två gånger. Låt den ena delen sluta där den andra börjar.", "Jag räknade båda armarna i full längd");
      dl.forEach(function (q, i) { lagg("del" + (i + 1), "rakna", q[1], "Du har räknat ut en av delarna, men inte lagt till den andra. Hela L-formen ska vara med.", "Jag räknade bara en av delarna"); });
      if (o) {
        [[1, "för långt"], [-1, "för kort"]].forEach(function (s, i) {
          var t = "Ett mått vid innerhörnet är " + vagg + " " + s[1] + ". Väggen följer med runt hörnet. Mät den korta delen från insida till insida, så är den lika lång som ute: ";
          lagg("horn" + (i * 3 + 1), "rakna", W * (D - d) + (W - b) * (d + s[0] * v), t + mm(d) + ".", "Jag ändrade den korta sidan med " + vagg);
          lagg("horn" + (i * 3 + 2), "rakna", (W - b) * D + (b + s[0] * v) * (D - d), t + mm(b) + ".", "Jag ändrade den korta sidan med " + vagg);
          lagg("horn" + (i * 3 + 3), "rakna", W * D - (b - s[0] * v) * (d - s[0] * v), "Hörnet du drog av har fel storlek. Det är lika stort på insidan som på utsidan: " + mm(b) + " × " + mm(d) + ", eftersom båda väggarna flyttas lika mycket.", "Jag ändrade hörnets mått med " + vagg);
        });
      }
    }
    return stada(F, f[vad]);
  }
  /* Ta bort fel som råkar ge rätt svar, och dubbletter med samma id */
  function stada(F, ratt) { var sett = {}; return F.filter(function (q) { if (Math.abs(q.varde - ratt) < 0.02 || sett[q.id]) return false; sett[q.id] = 1; return true; }); }

  /* Snedtak: avstånd från väggen till höjdlinjen och till gränsen */
  function snedtak(D, R, hojd, ut) {
    hojd = hojd === undefined ? R.hojd : hojd; ut = ut === undefined ? R.utanfor : ut;
    var a = runda((hojd - D.stod) / Math.tan(D.lutning * Math.PI / 180), 3), g = a - ut, k = Math.max(0, g);
    return { linje: a, fri: g, kant: Math.min(k, D.bredd / 2), bredd: Math.max(0, D.bredd - 2 * k), BOA: m2(D.langd * Math.max(0, D.bredd - 2 * k)), nock: D.stod + D.bredd / 2 * Math.tan(D.lutning * Math.PI / 180) };
  }
  function felenSned(D, R) {
    var F = [], s = snedtak(D, R), L = D.langd, B = D.bredd, h = mm(R.hojd), u = mm(R.utanfor);
    function lagg(id, typ, b, text, hur) { if (b > 0) F.push({ id: id, typ: typ, varde: m2(L * b), bredd: b, text: text, hur: hur }); }
    lagg("golv", "grans", B, "Du räknade hela golvet. Under snedtaket räknas bara den del som ligger innanför gränsen.", "Jag räknade hela golvet");
    lagg("vidlinjen", "grans", B - 2 * s.linje, "Du stannade där rumshöjden är " + h + ". Gränsen går " + u + " längre ut, mot väggen.", "Jag mätte där höjden är " + h);
    lagg("felhall", "grans", B - 2 * (s.linje + R.utanfor), "Du flyttade gränsen " + u + " inåt rummet. Den ska flyttas utåt, mot väggen, så att ytan blir större.", "Jag flyttade gränsen inåt");
    lagg("ensida", "rakna", B - s.kant, "Du drog av remsan på en sida. Taket är snett på båda sidor, så den ska bort två gånger.", "Jag drog av på en sida");
    lagg("franvagg", "grans", B - 2 * R.utanfor, "Du mätte " + u + " från väggen. De " + u + " räknas från linjen där höjden är " + h + ", inte från väggen.", "Jag mätte " + u + " från väggen");
    if (s.fri < 0) lagg("utanfor", "grans", B - 2 * s.fri, "Gränsen hamnade utanför väggen. Den går aldrig längre ut än till väggen.", "Jag räknade förbi väggen");
    return stada(F, s.BOA);
  }

  var ENHET = [[1e6, "Svaret är i mm². Dela med 1 000 000, eller räkna om till meter innan du gångar."], [1e3, "Svaret är 1000 gånger för stort. Troligen är det ena måttet i millimeter och det andra i meter."], [1e4, "Svaret är 10 000 gånger för stort. Troligen räknade du i centimeter."], [1e-3, "Svaret är 1000 gånger för litet. Räkna om båda måtten till meter: dela med 1000, en gång per mått."], [1e-6, "Svaret är en miljon gånger för litet. Har du redan räknat om till meter ska arean inte delas igen."]];
  /* v: studentens tal. Ger {ratt}, {fel: [...]} med ett eller flera möjliga fel, eller {okant} */
  function diagnos(v, ratt, F, tol) {
    tol = tol || 0.05;
    function nara(a, b) { return Math.abs(a - b) <= tol + 1e-9; }
    if (nara(v, ratt)) return { ratt: true };
    var T = F.filter(function (q) { return nara(v, q.varde); });
    if (T.length) { var m = Math.min.apply(0, T.map(function (q) { return Math.abs(q.varde - v); })); T = T.filter(function (q) { return Math.abs(q.varde - v) <= m + 0.005; }); var sett = {}; return { fel: T.filter(function (q) { var k = q.typ + q.text; if (sett[k]) return false; sett[k] = 1; return true; }) }; }
    for (var i = 0; i < ENHET.length; i++) {
      var k = ENHET[i][0], w = v / k; if (nara(w, ratt)) return { fel: [{ id: "enhet", typ: "las", varde: v, text: ENHET[i][1], hur: "Fel enhet" }] };
      var X = F.filter(function (q) { return nara(w, q.varde); })[0]; if (X) return { fel: [{ id: "enhet+" + X.id, typ: "las", varde: v, text: ENHET[i][1] + " Sedan finns ett fel till: " + X.text.charAt(0).toLowerCase() + X.text.slice(1), hur: "Fel enhet", aven: X.typ }] };
    }
    if (Math.abs(v - ratt) <= 0.5) return { fel: [{ id: "avrundat", typ: "rakna", varde: v, text: "Nära, men inte inom 0,05 m². Avrunda först när allt är färdigräknat.", hur: "Avrundat för tidigt" }] };
    return { okant: true, stort: v > ratt };
  }

  /* Dela en form med en rak linje. riktning: "lod" (x = pos) eller "vag" (y = pos). Ger delarna och om de är rektanglar */
  function dela(P, riktning, pos) {
    function klipp(Q, s) {
      var U = [], k = riktning === "lod" ? 0 : 1; Q.forEach(function (p, i) { var q = Q[(i + 1) % Q.length], a = (p[k] - pos) * s, b = (q[k] - pos) * s; if (a >= 0) U.push(p); if (a * b < 0) { var t = a / (a - b); U.push([runda(p[0] + (q[0] - p[0]) * t, 3), runda(p[1] + (q[1] - p[1]) * t, 3)]); } });
      U = U.filter(function (p, i) { var q = U[(i + 1) % U.length]; return p[0] !== q[0] || p[1] !== q[1]; });
      return U.filter(function (p, i) { var a = U[(i + U.length - 1) % U.length], b = U[(i + 1) % U.length]; return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1])); });
    }
    return [klipp(P, -1), klipp(P, 1)].filter(function (Q) { return Q.length > 2 && yta(Q) > 1; }).map(function (Q) { var r = ram(Q); return { form: Q, ram: r, rektangel: Math.abs(r.b * r.h - yta(Q)) < 1 }; });
  }
  return { m2: m2, tal: tal, meter: meter, mm: mm, las: las, yta: yta, ram: ram, innanfor: innanfor, hal: hal, innervagg: innervagg, facit: facit, felen: felen, snedtak: snedtak, felenSned: felenSned, diagnos: diagnos, dela: dela, runda: runda };
});
