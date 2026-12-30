/* cad3d.js · en liten 3D-yta som navigeras som Onshape. Kräver js/vendor/three.min.js (MIT-licens). Används av ovningsfonster.js och labb3d.js.
   CAD.yta(rutan, { hojd, vanster, kub }) ger { scen, rot, kamera, rita, vy, anpassa, pekar, projicera, lager }.
   Koordinater som i Onshape: X åt höger, Y inåt, Z uppåt. Top = XY, Front = XZ, Right = YZ.
   Höger musknapp vrider, mitten (eller Ctrl + höger) flyttar, hjulet zoomar när man har klickat i ytan. vanster: true låter vänster knapp vrida också. */
(function () {
  "use strict";
  var T = window.THREE, CAD = window.CAD = {}, VYER = {
    top: [0, Math.PI / 2, "Top"], bottom: [0, -Math.PI / 2, "Bottom"], front: [0, 0, "Front"], back: [Math.PI, 0, "Back"], right: [Math.PI / 2, 0, "Right"], left: [-Math.PI / 2, 0, "Left"], iso: [Math.PI / 4, 0.6155, "Isometric"]
  };
  CAD.VYER = VYER; if (T && T.ColorManagement) T.ColorManagement.legacyMode = false; /* färger i hex visas som de står */
  function el(t, a, b) { var e = document.createElement(t); Object.keys(a || {}).forEach(function (k) { if (k === "text") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), a[k]); else if (a[k] !== null && a[k] !== false && a[k] !== undefined) e.setAttribute(k, a[k] === true ? "" : a[k]); }); (b || []).forEach(function (x) { if (x) e.appendChild(typeof x === "string" ? document.createTextNode(x) : x); }); return e; }
  CAD.el = el;
  CAD.finns = function () { if (!T) return false; try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } };
  CAD.F = { del: 0x9DB4C6, kant: 0x1B2B36, vald: 0xF2B544, bla: 0x2F6FB5, plan: 0x8FA9BC, ros: 0xA86465, brons: 0xB98A5A, gron: 0x7D8B5F, mint: 0x6EAEB9, honung: 0xDFBB62 };
  var stilla = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;

  CAD.yta = function (rutan, o) {
    o = o || {};
    if (!CAD.finns()) { rutan.appendChild(el("p", { "class": "cad-ej", text: "3D-ytan kräver WebGL, och det är avstängt i den här webbläsaren. Prova Chrome, Edge eller Firefox på en dator." })); return null; }
    var g = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!o.bild }); g.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); g.outputEncoding = T.sRGBEncoding; if (o.klipp) g.localClippingEnabled = true;
    var scen = new T.Scene(), rot = new T.Group(), kam = new T.OrthographicCamera(-1, 1, 1, -1, -2000, 4000), Y = {}, W = 0, H = 0;
    scen.add(rot); if (!o.egetljus) { scen.add(new T.HemisphereLight(0xffffff, 0xb4bec6, 0.9)); var sol = new T.DirectionalLight(0xffffff, 0.42); scen.add(sol); Y.sol = sol; }
    var s = { gir: VYER.iso[0], tipp: VYER.iso[1], zoom: 0.3, mal: new T.Vector3() }, anim = 0, fokus = false, bestalld = false;
    var duk = g.domElement; duk.className = "cad-duk"; duk.tabIndex = 0; duk.setAttribute("role", "img"); duk.setAttribute("aria-label", o.namn || "3D-yta. Piltangenterna vrider, plus och minus zoomar.");
    var lager = el("canvas", { "class": "cad-lager", "aria-hidden": "true" }), kub = o.kub === false ? null : el("div", { "class": "cad-kub", role: "group", "aria-label": "Vykub" });
    rutan.classList.add("cad-ruta"); rutan.appendChild(duk); rutan.appendChild(lager);

    function kamera() {
      var c = Math.cos(s.tipp), r = new T.Vector3(Math.sin(s.gir) * c, -Math.cos(s.gir) * c, Math.sin(s.tipp)), upp = Math.abs(c) < 1e-4 ? new T.Vector3(-Math.sin(s.gir), Math.cos(s.gir), 0).multiplyScalar(Math.sign(s.tipp)) : new T.Vector3(0, 0, 1);
      kam.up.copy(upp); kam.position.copy(s.mal).addScaledVector(r, 900); kam.lookAt(s.mal); kam.left = -W / 2 * s.zoom; kam.right = W / 2 * s.zoom; kam.top = H / 2 * s.zoom; kam.bottom = -H / 2 * s.zoom; kam.updateProjectionMatrix(); kam.updateMatrixWorld(); kam.matrixWorldInverse.copy(kam.matrixWorld).invert();
      if (Y.sol) Y.sol.position.copy(r).multiplyScalar(5).add(new T.Vector3(-1.5, -1, 4));
    }
    function nu() {
      bestalld = false; if (!W) return; kamera(); if (Y.fore) Y.fore(); g.render(scen, kam); if (kub) ritakub();
      var x = lager.getContext("2d"), d = g.getPixelRatio(); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); if (Y.efter) Y.efter(x, W, H);
    }
    function rita() { if (!bestalld) { bestalld = true; requestAnimationFrame(nu); } }
    function storlek() { var b = rutan.getBoundingClientRect(); if (!b.width || !b.height || (Math.abs(b.width - W) < 1 && Math.abs(b.height - H) < 1)) return; W = b.width; H = b.height; g.setSize(W, H, false); lager.width = W * g.getPixelRatio(); lager.height = H * g.getPixelRatio(); rita(); if (Y.nystorlek) Y.nystorlek(W, H); }
    if (window.ResizeObserver) new ResizeObserver(storlek).observe(rutan); else window.addEventListener("resize", storlek);

    /* ---------- vyer ---------- */
    function till(n, klar) {
      cancelAnimationFrame(anim); var a = { gir: s.gir, tipp: s.tipp, zoom: s.zoom, x: s.mal.x, y: s.mal.y, z: s.mal.z }, d = n.gir === undefined ? 0 : n.gir - a.gir, t0 = null; d = Math.atan2(Math.sin(d), Math.cos(d));
      function steg(t) {
        if (t0 === null) t0 = t; var k = stilla || o.stilla ? 1 : Math.min(1, (t - t0) / 420), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        s.gir = a.gir + d * e; if (n.tipp !== undefined) s.tipp = a.tipp + (n.tipp - a.tipp) * e; if (n.zoom) s.zoom = a.zoom + (n.zoom - a.zoom) * e; if (n.mal) s.mal.set(a.x + (n.mal.x - a.x) * e, a.y + (n.mal.y - a.y) * e, a.z + (n.mal.z - a.z) * e);
        nu(); if (k < 1) anim = requestAnimationFrame(steg); else { if (klar) klar(); if (Y.andrad) Y.andrad("klar"); }
      }
      anim = requestAnimationFrame(steg);
    }
    function vy(namn, klar) { var v = VYER[namn]; if (v) till({ gir: v[0], tipp: v[1] }, function () { if (Y.vybyte) Y.vybyte(namn); if (klar) klar(); }); }
    function anpassa(obj, marg, direkt) {
      var b = new T.Box3().setFromObject(obj || rot); if (b.isEmpty()) return; kamera(); var c = b.getCenter(new T.Vector3()), mx = 0, my = 0, i, p;
      for (i = 0; i < 8; i++) { p = new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c); p.applyQuaternion(kam.quaternion.clone().invert()); mx = Math.max(mx, Math.abs(p.x)); my = Math.max(my, Math.abs(p.y)); }
      var z = Math.max(mx * 2 / Math.max(80, W), my * 2 / Math.max(80, H)) * (marg || 1.35); if (direkt || !W) { s.zoom = z || s.zoom; s.mal.copy(c); rita(); } else till({ zoom: z, mal: c });
    }
    function aktuell() { var bast = null; Object.keys(VYER).forEach(function (k) { var v = VYER[k], dg = Math.abs(Math.atan2(Math.sin(v[0] - s.gir), Math.cos(v[0] - s.gir))); if (Math.abs(v[1] - s.tipp) < .02 && dg < .02) bast = k; }); return bast; }

    /* ---------- vykub i css, så att sidorna är riktiga knappar ---------- */
    var KSID = [["front", [1, 0, 0], [0, 0, -1], [0, -1, 0]], ["back", [-1, 0, 0], [0, 0, -1], [0, 1, 0]], ["right", [0, 1, 0], [0, 0, -1], [1, 0, 0]], ["left", [0, -1, 0], [0, 0, -1], [-1, 0, 0]], ["top", [1, 0, 0], [0, -1, 0], [0, 0, 1]], ["bottom", [1, 0, 0], [0, 1, 0], [0, 0, -1]]], kn = {};
    if (kub) {
      var inn = el("div", { "class": "cad-kubin" }); KSID.forEach(function (k) { kn[k[0]] = el("button", { type: "button", text: VYER[k[0]][2], "aria-label": "Vy " + VYER[k[0]][2], onclick: function () { vy(k[0]); } }); inn.appendChild(kn[k[0]]); }); kub.appendChild(inn);
      [["◀", "vanster", "Vrid åt vänster", function () { knuff(-1, 0); }], ["▶", "hoger", "Vrid åt höger", function () { knuff(1, 0); }], ["▲", "upp", "Vrid uppåt", function () { knuff(0, 1); }], ["▼", "ned", "Vrid nedåt", function () { knuff(0, -1); }]].forEach(function (p) { kub.appendChild(el("button", { type: "button", "class": "pil " + p[1], "aria-label": p[2], text: p[0], onclick: p[3] })); });
      kub.appendChild(el("button", { type: "button", "class": "iso", title: "Isometrisk vy (Shift+7)", text: "Iso", onclick: function () { vy("iso"); } })); rutan.appendChild(kub);
    }
    function knuff(a, b) { till({ gir: s.gir + a * Math.PI / 12, tipp: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, s.tipp + b * Math.PI / 12)) }, function () { if (Y.vriden) Y.vriden("pil"); }); }
    function ritakub() {
      var e = kam.matrixWorldInverse.elements, h = 23, R = function (v) { return [e[0] * v[0] + e[4] * v[1] + e[8] * v[2], -(e[1] * v[0] + e[5] * v[1] + e[9] * v[2]), e[2] * v[0] + e[6] * v[1] + e[10] * v[2]]; };
      KSID.forEach(function (k) { var u = R(k[1]), v = R(k[2]), n = R(k[3]), f = function (x) { return Math.round(x * 1e4) / 1e4; }; kn[k[0]].style.transform = "matrix3d(" + [u[0], u[1], u[2], 0, v[0], v[1], v[2], 0, n[0], n[1], n[2], 0, n[0] * h, n[1] * h, n[2] * h, 1].map(f).join(",") + ")"; kn[k[0]].style.visibility = n[2] > .02 ? "visible" : "hidden"; });
    }

    /* ---------- mus, finger och tangenter ---------- */
    var drag = null, fingrar = {};
    function pos(e) { var b = duk.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    duk.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    duk.addEventListener("pointerdown", function (e) {
      duk.focus({ preventScroll: true }); var p = pos(e); if (e.pointerType === "touch") fingrar[e.pointerId] = p;
      var lage = e.button === 1 || (e.button === 2 && (e.ctrlKey || e.shiftKey)) ? "flytta" : e.button === 2 ? "vrid" : null;
      if (!lage && e.button === 0) { if (Y.ned && Y.ned(p, e)) { duk.setPointerCapture(e.pointerId); drag = { lage: "egen", x: p.x, y: p.y, x0: p.x, y0: p.y }; return; } lage = o.vanster || e.pointerType === "touch" ? "vrid" : "klick"; }
      if (!lage) return; e.preventDefault(); duk.setPointerCapture(e.pointerId); cancelAnimationFrame(anim); drag = { lage: lage, x: p.x, y: p.y, x0: p.x, y0: p.y, knapp: e.button, rort: false };
    });
    duk.addEventListener("pointermove", function (e) {
      var p = pos(e), F = Object.keys(fingrar);
      if (F.length === 2 && fingrar[e.pointerId]) { var a = fingrar[F[0]], b = fingrar[F[1]], d0 = Math.hypot(a.x - b.x, a.y - b.y); fingrar[e.pointerId] = p; a = fingrar[F[0]]; b = fingrar[F[1]]; s.zoom *= d0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)); rita(); return; }
      if (!drag) { if (Y.over) Y.over(p, e); return; } var dx = p.x - drag.x, dy = p.y - drag.y; drag.x = p.x; drag.y = p.y; if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 4) drag.rort = true;
      if (drag.lage === "egen") { if (Y.dra) Y.dra(p, e); return; } if (!drag.rort) return;
      if (drag.lage === "vrid") { s.gir -= dx * .009; s.tipp = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, s.tipp + dy * .009)); rita(); }
      else if (drag.lage === "flytta") { flytta(-dx, dy); rita(); }
    });
    function flytta(dx, dy) { var r = new T.Vector3().setFromMatrixColumn(kam.matrixWorld, 0), u = new T.Vector3().setFromMatrixColumn(kam.matrixWorld, 1); s.mal.addScaledVector(r, dx * s.zoom).addScaledVector(u, dy * s.zoom); }
    function slapp(e) {
      delete fingrar[e.pointerId]; if (!drag) return; var d = drag, p = pos(e); drag = null; if (d.lage === "egen") { if (Y.slapp) Y.slapp(p, e, d.rort); return; }
      if (!d.rort) { if (d.knapp === 0 && Y.klick) Y.klick(p, e); else if (d.knapp === 2 && Y.hogerklick) Y.hogerklick(p, e); return; } if (d.lage === "vrid" && Y.vriden) Y.vriden("mus"); if (d.lage === "flytta" && Y.flyttad) Y.flyttad(); if (Y.andrad) Y.andrad(d.lage);
    }
    duk.addEventListener("pointerup", slapp); duk.addEventListener("pointercancel", function (e) { delete fingrar[e.pointerId]; drag = null; });
    duk.addEventListener("focus", function () { fokus = true; }); duk.addEventListener("blur", function () { fokus = false; });
    function zooma(k, p) { if (p) { var fx = p.x - W / 2, fy = -(p.y - H / 2); flytta(fx * (1 - k), fy * (1 - k)); } s.zoom = Math.max(.01, Math.min(4, s.zoom * k)); rita(); if (Y.zoomad) Y.zoomad(); }
    duk.addEventListener("wheel", function (e) { if (!fokus && !o.hjul) return; e.preventDefault(); zooma(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .003), pos(e)); }, { passive: false });
    duk.addEventListener("keydown", function (e) {
      var k = e.key; if (e.ctrlKey || e.metaKey || e.altKey) return; if (Y.tangent && Y.tangent(e)) { e.preventDefault(); return; }
      var s5 = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k]; if (s5) { e.preventDefault(); knuff(s5[0], s5[1]); return; }
      if (k === "+" || k === "Z") zooma(.8); else if (k === "-" || k === "z") zooma(1.25); else if (k === "f") anpassa(Y.anpassaTill ? Y.anpassaTill() : null);
      else if (e.shiftKey && /^Digit[1-7]$/.test(e.code)) { e.preventDefault(); vy(["front", "back", "left", "right", "top", "bottom", "iso"][+e.code.slice(5) - 1]); }
    });

    var strale = new T.Raycaster();
    function stral(p) { strale.setFromCamera(new T.Vector2(p.x / W * 2 - 1, -(p.y / H * 2 - 1)), kam); return strale; }
    Object.assign(Y, {
      scen: scen, rot: rot, kamera: kam, rita: rita, nu: nu, vy: vy, till: till, anpassa: anpassa, aktuell: aktuell, duk: duk, lager: lager, g: g, s: s, zooma: zooma, ruta: rutan,
      storlek: storlek, matt: function () { return { b: W, h: H }; },
      pekar: function (p, L, djup) { return stral(p).intersectObjects(L, djup !== false); }, stral: stral,
      projicera: function (v) { var q = v.clone().project(kam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; },
      tom: function (grupp) { grupp = grupp || rot; while (grupp.children.length) { var c = grupp.children[0]; grupp.remove(c); c.traverse(function (n) { if (n.geometry) n.geometry.dispose(); }); } }
    });
    setTimeout(storlek, 0); return Y;
  };

  /* ---------- delar ---------- */
  CAD.mat = function (farg, x) { return new T.MeshLambertMaterial(Object.assign({ color: farg === undefined ? CAD.F.del : farg, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }, x || {})); };
  CAD.kanter = function (geo, vinkel, farg) { return new T.LineSegments(new T.EdgesGeometry(geo, vinkel === undefined ? 25 : vinkel), new T.LineBasicMaterial({ color: farg === undefined ? CAD.F.kant : farg })); };
  CAD.del = function (geo, farg, x) { x = x || {}; var g = new T.Group(), m = new T.Mesh(geo, x.mat || CAD.mat(farg)); g.add(m); g.mesh = m; if (x.kant !== false) { var k = CAD.kanter(geo, x.vinkel); g.add(k); g.kant = k; } return g; };
  CAD.linje = function (P, farg) { return new T.Line(new T.BufferGeometry().setFromPoints(P), new T.LineBasicMaterial({ color: farg === undefined ? CAD.F.kant : farg })); };
  CAD.V = function (x, y, z) { return new T.Vector3(x, y, z); };
  /* Polygon med rundade hörn, som THREE.Shape. P = [[x, y], …] moturs, r = radie eller lista */
  CAD.form = function (P, r) {
    var s = new T.Shape(), n = P.length; P.forEach(function (p, i) {
      var a = P[(i + n - 1) % n], b = P[(i + 1) % n], R = Array.isArray(r) ? r[i] : r || 0; if (!R) { i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); return; }
      var u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]); u = [u[0] / lu, u[1] / lu]; v = [v[0] / lv, v[1] / lv];
      var h = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, t = Math.min(R / Math.tan(h), lu / 2, lv / 2), rr = t * Math.tan(h), q = [p[0] + u[0] * t, p[1] + u[1] * t], w = [p[0] + v[0] * t, p[1] + v[1] * t], bi = [u[0] + v[0], u[1] + v[1]], lb = Math.hypot(bi[0], bi[1]), c = [p[0] + bi[0] / lb * rr / Math.sin(h), p[1] + bi[1] / lb * rr / Math.sin(h)], a0 = Math.atan2(q[1] - c[1], q[0] - c[0]), a1 = Math.atan2(w[1] - c[1], w[0] - c[0]), medurs = u[0] * v[1] - u[1] * v[0] > 0;
      i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]); s.absarc(c[0], c[1], rr, a0, a1, medurs);
    }); s.closePath(); return s;
  };
  CAD.hal = function (x, y, r) { var p = new T.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
  CAD.drag = function (form, h, z0) { var g = new T.ExtrudeGeometry(form, { depth: h, bevelEnabled: false, curveSegments: 24 }); if (z0) g.translate(0, 0, z0); return g; };
  CAD.lada = function (x0, y0, z0, x1, y1, z1) { var g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  CAD.cylinder = function (r, h, x, y, z, axel, seg) { var g = new T.CylinderGeometry(r, r, h, seg || 40); if (axel === "z") g.rotateX(Math.PI / 2); else if (axel === "x") g.rotateZ(Math.PI / 2); g.translate(x || 0, y || 0, z || 0); return g; };
})();
