#!/usr/bin/env node
/* bygg.js · skriver allt som upprepas på sidorna. Kör från mappen Webbsida:  node verktyg/bygg.js
   Läser   config.json, data/modules.json, data/quiz-N.json
   Skriver i varje sida, mellan markörerna <!--bygg:namn--> och <!--/bygg:namn-->:
     huvud        sidhuvud med meny, och stegraden på modul- och inlämningssidor
     etikett      raden ovanför rubriken, till exempel Modul 1 · Sida 2 av 7
     bladdra      föregående och nästa
     fot          sidfoten
     block, vagen, steg      kursens moduler på startsidan, i variant A, B eller C
     blockmoduler            modulkorten på en blocksida
     sidlista                modulens sidor, på en modulstart
     examination             tabellen över inlämningar och tenta
   Rättar även: <title>, sökvägar till css och js (med ?v=, så att ingen får en gammal kopia), kurstexter och Canvas-länkar.
   Skriver filerna data/config.js, data/modules.js, data/quiz-all.js, data/sok.js (sökningen) och 404.html.
   "mall": false i modules.json tar bort alla mallkommentarer. Gör det när kursens innehåll är på plats. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), rot = path.resolve(__dirname, "..");
const P = p => path.join(rot, p), las = p => fs.readFileSync(P(p), "utf8"), finns = p => fs.existsSync(P(p)), J = p => JSON.parse(las(p).replace(/^\uFEFF/, ""));
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
let andrade = 0;
function skriv(p, t) { if (finns(p) && las(p) === t) return; fs.mkdirSync(path.dirname(P(p)), { recursive: true }); fs.writeFileSync(P(p), t, "utf8"); andrade++; }

const C = J("config.json"), D = J("data/modules.json"), K = C.kurs || {}, KOD = K.kod || "", KURS = [KOD, K.namn].filter(Boolean).join(" ");
D.moduler.sort((a, b) => a.num - b.num); const AVS = D.avsnitt || [];

/* ---------- quizfiler och reservfiler ---------- */
const quiz = {};
D.moduler.forEach(m => {
  const f = `data/quiz-${m.num}.json`; if (!finns(f)) { m.fragor = 0; return; }
  quiz[m.num] = J(f); const alla = quiz[m.num].fragor || [], gem = alla.filter(q => !q.for).length; m.fragor = gem;
  if (gem !== alla.length) { m.kurs = m.kurs || {}; (D.tva_kurser || []).forEach(k => { m.kurs[k] = Object.assign({}, m.kurs[k], { fragor: alla.filter(q => !q.for || q.for === k).length }); }); }
});
const gammal = J("data/modules.json"); if (gammal.moduler.some(m => m.fragor !== (D.moduler.find(x => x.num === m.num) || {}).fragor)) { /* bara antalet frågor uppdateras i källfilen */
  let t = las("data/modules.json"); D.moduler.forEach(m => { t = t.replace(new RegExp(`("num": ${m.num},[^\\n]*?"fragor": )\\d+`), `$1${m.fragor}`); }); skriv("data/modules.json", t);
}
skriv("data/config.js", "window.KURS_CONFIG=" + JSON.stringify(C) + ";\n");
skriv("data/modules.js", "window.KURS_MODULES=" + JSON.stringify(D) + ";\n");
skriv("data/quiz-all.js", "window.KURS_QUIZ={\n" + Object.keys(quiz).map(n => n + ":" + JSON.stringify(quiz[n])).join(",\n") + "\n};\n");

/* ---------- var hör varje sida hemma? ---------- */
const info = {}, kedja = [], blockUt = {};
D.block.forEach(b => {
  blockUt[b.id] = [];
  D.moduler.filter(m => m.block === b.id).forEach(m => {
    blockUt[b.id].push({ typ: "modul", m }); m.sidor.forEach((s, i) => { const p = `${b.id}/${m.slug}/${s.fil}`; info[p] = { typ: "modul", m, i, s }; kedja.push(p); });
    AVS.filter(a => a.block === b.id && a.efter === m.num).forEach(a => { blockUt[b.id].push({ typ: "avsnitt", a }); a.sidor.forEach((s, i) => { const p = `${a.id}/${s.fil}`; info[p] = { typ: "avsnitt", a, i, s }; kedja.push(p); }); });
  });
  info[`${b.id}/index.html`] = { typ: "block", b };
});
const mstart = m => `${m.block}/${m.slug}/${m.sidor[0].fil}`, astart = a => `${a.id}/${a.sidor[0].fil}`, harQuiz = m => m.sidor.some(s => s.typ === "quiz") && m.fragor > 0;
const utan = s => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const h1 = t => { const m = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(t); return m ? utan(m[1]) : ""; };

/* ---------- byggstenar ---------- */
function huvud(p, up) {
  const x = info[p], här = q => p === q ? ' aria-current="page"' : "";
  const meny = D.meny.map(l => `<a href="${up}${l.sida}"${l.sida === "index.html" ? " data-hem" : ""}${här(l.sida)}>${esc(l.text)}</a>`).join("");
  let ut = `<header class="site-top"><div class="wrap">
  <a class="brand" href="${up}index.html">${esc([KOD, K.namn].filter(Boolean).join(" · "))}</a>
  <button class="menyknapp" type="button" aria-expanded="false" aria-controls="huvudmeny"><span aria-hidden="true">☰</span> <span class="mtxt">Meny</span></button>
  <nav class="huvudmeny" id="huvudmeny" aria-label="Huvudmeny">${meny}</nav>
</div></header>`;
  if (x && (x.typ === "modul" || x.typ === "avsnitt")) {
    const o = x.typ === "modul" ? x.m : x.a, namn = x.typ === "modul" ? `Modul ${o.num}` : o.etikett;
    ut += `\n<nav class="pagenav modsteg" aria-label="Sidor i ${esc(namn)}"><div class="modsteg-in"><span class="modsteg-namn">${esc(namn)}</span>` +
      o.sidor.map((s, i) => `<a href="${s.fil}"${s.typ === "quiz" || (x.typ === "avsnitt" && i === o.sidor.length - 1) ? ` class="q${i === x.i ? " cur" : ""}"` : i === x.i ? ' class="cur"' : ""}${i === x.i ? ' aria-current="page"' : ""} title="${i + 1}. ${esc(s.namn)}"><span class="n">${i + 1}</span><span class="l">${esc(s.namn)}</span></a>`).join("") + `</div></nav>`;
  }
  return ut;
}
function etikett(p) {
  const x = info[p]; if (!x) return (D.etiketter || {})[p] || null;
  if (x.typ === "block") return x.b.etikett + (x.b.tid ? " · " + x.b.tid : "");
  const o = x.typ === "modul" ? x.m : x.a, namn = x.typ === "modul" ? `Modul ${o.num}` : o.etikett;
  return `${namn} · ` + (o.sidor.length <= 4 ? x.s.namn : `Sida ${x.i + 1} av ${o.sidor.length}`);
}
function bladdra(p, up) {
  const i = kedja.indexOf(p); if (i < 0) return "";
  const x = info[p], etk = q => { const y = info[q], samma = y.typ === x.typ && (y.m || y.a) === (x.m || x.a); return samma ? y.s.namn : y.typ === "modul" ? `Modul ${y.m.num}` : y.a.etikett; };
  const f = kedja[i - 1], n = kedja[i + 1];
  return `<nav class="pager" aria-label="Föregående och nästa sida">` + (f ? `<a class="secondary" href="${up}${f}">← ${esc(etk(f))}</a>` : `<a class="secondary" href="${up}index.html">← Kursstart</a>`) + (n ? `<a href="${up}${n}">${esc(etk(n))} →</a>` : D.tentamen ? `<a href="${up}${D.tentamen.sida}">Tentan →</a>` : `<a href="${up}index.html">Kursstart →</a>`) + `</nav>`;
}
const fot = up => `<footer class="site-foot"><a href="${up}index.html"><span data-kurs="kod">${esc(KOD)}</span> <span data-kurs="namn">${esc(K.namn)}</span></a> · <a href="#" data-canvas="start">Kursrummet i Canvas</a> · <a href="${up}om-sajten.html">Om webbplatsen</a> · uppdaterad <span data-kurs="uppdaterad">${esc(K.uppdaterad)}</span></footer>`;

const B = {};
B.block = (p, up) => D.block.map(b => {
  const rader = blockUt[b.id].map(r => r.typ === "modul"
    ? `<li class="modrow" data-modul="${r.m.num}"><a class="mname" href="${up}${mstart(r.m)}">Modul ${r.m.num} · ${esc(r.m.titel)}</a>${harQuiz(r.m) ? `<a class="quizlink" href="${up}${r.m.block}/${r.m.slug}/quiz.html">Quiz</a>` : ""}</li>`
    : `<li class="modrow inlrow"><a class="mname" href="${up}${astart(r.a)}">${esc(r.a.etikett)} · ${esc(r.a.titel)}</a><a class="quizlink" href="#" data-canvas="${esc(r.a.canvas)}">Canvas</a></li>`);
  if (D.repetition && D.repetition.block === b.id) rader.push(`<li class="modrow"><a class="mname" href="${up}${D.repetition.sida}">${esc(D.repetition.titel)}</a></li>`);
  if (D.tentamen && D.tentamen.block === b.id) rader.push(`<li class="modrow inlrow"><a class="mname" href="${up}${D.tentamen.sida}">${esc(D.tentamen.etikett)} · ${esc(D.tentamen.titel)}</a><a class="quizlink" href="#" data-canvas="${esc(D.tentamen.canvas)}">Canvas</a></li>`);
  return `<section class="blocksec" aria-labelledby="${b.id}"><header><h3 id="${b.id}">${esc(b.etikett)} · ${esc(b.titel)}</h3>${b.tid ? `<div class="sub">${esc(b.tid)}</div>` : ""}</header><div class="body"><p>${esc(b.text)}${finns(b.id + "/index.html") ? ` <a href="${up}${b.id}/index.html">Om ${esc(b.etikett.toLowerCase().replace(/ (\w)$/, (m, c) => " " + c.toUpperCase()))}</a>` : ""}</p><div class="secprog" data-block="${b.id}"></div>
  <ul class="modlist">${rader.join("")}</ul></div></section>`;
}).join("\n");
B.vagen = (p, up) => D.block.map(b => {
  const st = (n, klass, titel, text, lank, knappar, attr) => `<li class="st${klass}"${attr || ""}><span class="stn">${n}</span><div class="stx"><a class="stt" href="${lank}">${esc(titel)}</a><p>${esc(text)}</p></div><div class="stp">${knappar}</div></li>`;
  const rader = blockUt[b.id].map(r => r.typ === "modul"
    ? st(r.m.num, "", r.m.titel, r.m.fraga, up + mstart(r.m), (r.m.sidor.length <= 4 ? r.m.sidor : [r.m.sidor[0], ...r.m.sidor.filter(s => s.typ === "quiz")]).map(s => `<a href="${up}${r.m.block}/${r.m.slug}/${s.fil}">${esc(s.namn)}</a>`).join(""), ` data-modul="${r.m.num}"`)
    : st("I" + (r.a.etikett.match(/\d+/) || [""])[0], " inl", `${r.a.etikett}: ${r.a.titel}`, r.a.fraga, up + astart(r.a), `<a href="${up}${astart(r.a)}">Öppna</a>`));
  if (D.repetition && D.repetition.block === b.id) rader.push(st("↻", " praktik", D.repetition.titel, D.repetition.fraga, up + D.repetition.sida, `<a href="${up}${D.repetition.sida}">Öppna</a>`));
  if (D.tentamen && D.tentamen.block === b.id) rader.push(st("T", " inl", D.tentamen.titel, D.tentamen.fraga, up + D.tentamen.sida, `<a href="${up}${D.tentamen.sida}">Öppna</a>`));
  return `<div class="etapp"><h3>${esc(b.titel)}</h3><p>${esc(b.text)}</p><ol class="stopp">${rader.join("")}</ol></div>`;
}).join("\n");
B.steg = (p, up) => `<div class="steps">` + D.block.map((b, i) => {
  const rad = (t, l, u) => `<li class="modrow"><a class="mname" href="${l}">${esc(t)}</a><span class="hint">${esc(u)}</span></li>`;
  const rader = blockUt[b.id].map(r => r.typ === "modul" ? rad(r.m.titel, up + mstart(r.m), `${r.m.sidor.length} sidor · ${r.m.tid}`) : rad(`${r.a.etikett}: ${r.a.titel}`, up + astart(r.a), r.a.fraga));
  if (D.repetition && D.repetition.block === b.id) rader.push(rad(D.repetition.titel, up + D.repetition.sida, D.repetition.fraga));
  if (D.tentamen && D.tentamen.block === b.id) rader.push(rad(D.tentamen.titel, up + D.tentamen.sida, D.tentamen.fraga));
  return `<section class="stepcard s${i + 1}" aria-labelledby="steg-${i + 1}"><header><span class="bignum" aria-hidden="true">${i + 1}</span><div><h3 id="steg-${i + 1}">${finns(b.id + "/index.html") ? `<a href="${up}${b.id}/index.html">` : ""}${esc(b.titel)}${finns(b.id + "/index.html") ? "</a>" : ""}</h3><div class="sub">${esc(b.text)}</div></div></header><div class="body"><ul class="modlist">${rader.join("")}</ul></div></section>`;
}).join("\n") + `</div>`;
B.blockmoduler = (p, up) => { const x = info[p]; if (!x || x.typ !== "block") return "";
  return `<div class="grid">` + blockUt[x.b.id].map((r, i) => { const f = ["", " c-mint", " c-brons", " c-rosig", " c-knoppa", " c-honung"][i % 6];
    return r.typ === "modul" ? `<div class="card${f}" data-modul="${r.m.num}"><h3><a href="${up}${mstart(r.m)}">Modul ${r.m.num} · ${esc(r.m.titel)}</a></h3><p>${esc(r.m.fraga)}</p><p>${esc(r.m.tid)}${harQuiz(r.m) ? ` · <a class="quizlink" href="${up}${r.m.block}/${r.m.slug}/quiz.html">Quiz</a>` : ""}</p></div>`
      : `<div class="card c-honung"><h3><a href="${up}${astart(r.a)}">${esc(r.a.etikett)} · ${esc(r.a.titel)}</a></h3><p>${esc(r.a.fraga)}</p></div>`; }).join("") + `</div>`; };
B.sidlista = (p, up) => { const x = info[p]; if (!x || !(x.m || x.a)) return ""; const o = x.m || x.a; return `<ul class="modlist">` + o.sidor.slice(1).map((s, i) => `<li class="modrow"><a class="mname" href="${s.fil}">${i + 1}. ${esc(s.namn)}</a><span class="hint">${esc(s.text || "")}</span></li>`).join("") + `</ul>`; };
B.examination = (p, up) => `<div class="tablewrap"><table class="data"><caption>Det här examineras</caption><thead><tr><th scope="col">Moment</th><th scope="col">Omfattning</th><th scope="col">Betyg</th><th scope="col">Öppna</th></tr></thead><tbody>` +
  AVS.filter(a => a.typ === "inlamning").map(a => `<tr><th scope="row">${esc(a.etikett)}: ${esc(a.titel)}</th><td>${esc(a.hp)}</td><td>${esc(a.betyg)}</td><td><a href="${up}${astart(a)}">Uppgiften</a> · <a href="#" data-canvas="${esc(a.canvas)}">Canvas</a></td></tr>`).join("") +
  (D.tentamen ? `<tr><th scope="row">${esc(D.tentamen.etikett)}</th><td>${esc(D.tentamen.hp)}</td><td>${esc(D.tentamen.betyg)}</td><td><a href="${up}${D.tentamen.sida}">Om tentan</a> · <a href="#" data-canvas="${esc(D.tentamen.canvas)}">Canvas</a></td></tr>` : "") + `</tbody></table></div>`;

/* ---------- skriv sidorna ---------- */
function mapp(d) { return fs.readdirSync(P(d), { withFileTypes: true }).flatMap(e => e.name === "files" || e.name === "node_modules" || e.name[0] === "." ? [] : e.isDirectory() ? mapp(path.posix.join(d, e.name)) : /\.html$/.test(e.name) && e.name !== "404.html" ? [path.posix.join(d, e.name)] : []); }
const hash = {}; const v = f => hash[f] || (hash[f] = crypto.createHash("md5").update(fs.readFileSync(P(f))).digest("hex").slice(0, 8));
const sidor = mapp(".").map(p => p.replace(/^\.\//, ""));
function hel(t, namn, html) { const r = new RegExp(`<!--bygg:${namn}-->[\\s\\S]*?<!--/bygg:${namn}-->`, "g"); return t.replace(r, () => `<!--bygg:${namn}-->${html}<!--/bygg:${namn}-->`); }
function lankar(t) { /* Canvas och KronoX skrivs in i sidan, så att länkarna stämmer även innan skriptet har körts */
  const c = C.canvas || {}, ok = u => /^https:\/\//.test(u || "");
  return t.replace(/<a\b[^>]*\bdata-(canvas="([^"]+)"|kronox)[^>]*>/g, (m, a, k) => {
    const u = k ? (ok(c[k]) ? c[k] : c.start) : (ok(K.kronox) ? K.kronox : c.start), ren = m.replace(/\s(?:href|target|rel)="[^"]*"/g, "");
    return ren.replace(/^<a/, () => ok(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener"` : `<a href="#"`);
  }).replace(/(<span\b[^>]*\bdata-kurs="([^"]+)"[^>]*>)[^<]*/g, (m, tagg, k) => { const w = K[k] !== undefined ? K[k] : (C.progression || {})[k]; return w === undefined || w === "" ? m : tagg + esc(w); });
}
sidor.forEach(p => {
  let t = las(p); const up = "../".repeat(p.split("/").length - 1), x = info[p];
  t = hel(t, "huvud", huvud(p, up)); const e = etikett(p); if (e) t = hel(t, "etikett", esc(e));
  t = hel(t, "bladdra", bladdra(p, up)); t = hel(t, "fot", fot(up));
  Object.keys(B).forEach(n => { if (t.includes(`<!--bygg:${n}-->`)) t = hel(t, n, B[n](p, up)); });
  const r = h1(t), titel = p === "index.html" ? KURS + " · Kursstart" : x && x.typ === "modul" ? `Modul ${x.m.num} · ${x.s.typ === "quiz" ? x.s.namn : r}` : x && x.typ === "avsnitt" ? `${x.a.etikett} · ${r}` : r;
  t = t.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(titel)}${p === "index.html" ? "" : " | " + esc(KURS)}</title>`);
  t = t.replace(/((?:href|src)=")(?:\.\.\/)*((?:css|js)\/[\w.-]+|data\/[\w-]+\.js)(?:\?v=\w*)?"/g, (m, a, f) => finns(f) ? `${a}${up}${f}?v=${v(f)}"` : m);
  t = t.replace(/<html\b([^>]*)>/, (m, a) => { a = a.replace(/\sdata-spara="[^"]*"/, ""); return `<html${a}${C.progression && C.progression.spara === false ? ' data-spara="nej"' : ""}>`; });
  if (!/js\/tema\.js/.test(t)) t = t.replace(/(<link rel="stylesheet"[^>]*css\/style\.css[^>]*>)/, (m, a) => `<script src="${up}js/tema.js?v=${v("js/tema.js")}"></script>\n${a}`);
  if ((D.tva_kurser || []).length && !/js\/kurs\.js/.test(t)) t = t.replace("</head>", `<script src="${up}js/kurs.js?v=${v("js/kurs.js")}" data-kurser="${D.tva_kurser.join(" ")}"></script>\n</head>`);
  if (D.mall === false && !/^(komponenter|ovningsbibliotek)\.html$/.test(p)) t = t.replace(/\s*<aside class="mallnot"[\s\S]*?<\/aside>/g, "").replace(/\s*<link[^>]*css\/mall\.css[^>]*>/, "").replace(/\s*<script[^>]*js\/mall\.js[^>]*><\/script>/, "");
  skriv(p, lankar(t));
});
Object.keys(info).filter(p => !finns(p) && info[p].typ !== "block").forEach(p => console.log("SAKNAS  " + p + " står i modules.json men filen finns inte"));

/* ---------- sökregister ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };
const text = h => h.replace(/<(script|style|svg|noscript|nav|aside)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<\/(p|li|h\d|td|th|dd|dt|div|span|summary|strong|figcaption|caption)>/gi, "$& ").replace(/<[^>]+>/g, "").replace(/&(#\d+|\w+);/g, (m, e) => e[0] === "#" ? String.fromCodePoint(+e.slice(1)) : ENT[e] || m).replace(/\s+/g, " ").trim();
const reg = [];
sidor.filter(p => !/^(varianter|komponenter|ovningsbibliotek|settings|canvas_lankar|hjalp|kurskarta|index)|\/index\.html$|quiz\.html$/.test(p)).forEach(p => {
  const m = /<main\b[\s\S]*?<\/main>/.exec(las(p)); if (!m) return; const x = info[p], n = x && x.m ? x.m.num : 0;
  let t = h1(m[0]); if (/^Sammanfattning/.test(t) && n) t = `Sammanfattning av modul ${n}`;
  reg.push({ u: p, t, m: n, h: (m[0].match(/<(h[23]|summary|caption)[^>]*>[\s\S]*?<\/\1>/g) || []).map(text).join(" · "), x: text(m[0].replace(/<!--bygg:etikett-->[\s\S]*?<!--\/bygg:etikett-->|<h1[\s\S]*?<\/h1>/g, "")) });
});
if (finns("begrepp.html")) { const m = /data-begrepp[\s\S]*?<script type="application\/json">([\s\S]*?)<\/script>/.exec(las("begrepp.html")); if (m) JSON.parse(m[1]).begrepp.forEach(b => { const n = [].concat(b.m)[0]; reg.push({ u: "begrepp.html#m" + n, t: "Begrepp: " + b.t, m: n, h: "", x: b.d }); }); }
skriv("data/sok.js", "window.KURS_SOK=" + JSON.stringify(reg).replace(/<\//g, "<\\/") + ";\n");

/* ---------- 404: GitHub Pages visar den för adresser som inte finns. "flyttade" i modules.json skickar gamla adresser rätt ---------- */
skriv("404.html", `<!DOCTYPE html>
<html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sidan finns inte | ${esc(KURS)}</title>
<style>body{font:18px/1.6 Arial,Helvetica,sans-serif;color:#152938;background:#FEFCF6;max-width:640px;margin:12vh auto;padding:0 20px}h1{font-family:Georgia,serif}a{color:#476D88}.mork{color-scheme:dark}.mork body{color:#E8EEF2;background:#0F1B25}.mork a{color:#9CC8E2}</style><script>try{if(localStorage.getItem("kurs:tema")==="mork")document.documentElement.className="mork"}catch(e){}</script></head>
<body><main><h1>Sidan finns inte</h1><p>Den kan ha flyttat. <a id="hem" href="/">Gå till kursens startsida</a>.</p></main>
<script>(function(){var F=${JSON.stringify(D.flyttade || {})},p=location.pathname,s=p.split("/")[1];document.getElementById("hem").href=/github\\.io$/.test(location.hostname)&&s?"/"+s+"/":"/";
Object.keys(F).sort(function(a,b){return b.length-a.length}).some(function(g){var o="/"+g;if(p.slice(-o.length)!==o)return false;location.replace(p.slice(0,p.length-g.length)+F[g]);return true})})();</script></body></html>
`);
console.log(`Klart. ${sidor.length} sidor, ${D.moduler.length} moduler, ${Object.keys(quiz).length} quiz. ${andrade} filer ändrades.` + (D.mall === false ? "" : ' Mallkommentarerna är kvar ("mall": true i data/modules.json).'));
