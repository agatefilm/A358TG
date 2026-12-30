#!/usr/bin/env node
/* kontroll.js · hittar fel innan studenterna gör det. Kör från mappen Webbsida:  node verktyg/kontroll.js
   FEL       måste rättas: trasiga länkar, saknade filer, trasig data
   ATT GÖRA  kvar från mallen: [text i hakparentes], exempeldata, mallkommentarer, tomma adresser
   TITTA PÅ  kan vara avsiktligt
   Flaggan --allt visar alla rader i stället för de första åtta av varje slag. */
"use strict";
const fs = require("fs"), path = require("path"), rot = path.resolve(__dirname, ".."), allt = process.argv.includes("--allt");
const P = p => path.join(rot, p), las = p => fs.readFileSync(P(p), "utf8");
const lista = d => fs.readdirSync(P(d || "."), { withFileTypes: true }).flatMap(e => { const p = d ? d + "/" + e.name : e.name; return e.isDirectory() ? (/^(\.git|node_modules)$/.test(e.name) ? [] : lista(p)) : [p]; });
const FILER = lista(""), FINNS = new Set(FILER), ut = { "FEL": {}, "ATT GÖRA": {}, "TITTA PÅ": {} };
const sag = (niva, slag, text) => { (ut[niva][slag] = ut[niva][slag] || new Set()).add(text); };
function J(p) { try { return JSON.parse(las(p).replace(/^\uFEFF/, "")); } catch (e) { sag("FEL", "Trasig JSON", p + ": " + e.message); return null; } }
const C = J("config.json") || {}, D = J("data/modules.json") || { moduler: [], block: [] }, CANVAS = C.canvas || {};
const plat = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<!--[\s\S]*?-->/g, " ");
let OVN = null; try { OVN = require(P("../Ovningar/verktyg/ovningsregler.js")); } catch (e) {} /* finns bara i mallen, inte på servern */
const text = h => plat(h).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const INTERN = /^(settings|canvas_lankar|komponenter|ovningsbibliotek|404)\.html$/, HTML = FILER.filter(p => /\.html$/i.test(p)), SIDOR = HTML.filter(p => !p.startsWith("files/"));
const idn = {}; HTML.forEach(p => { idn[p] = [...plat(las(p)).matchAll(/\sid=(["'])(.*?)\1/g)].map(m => m[2]); });

const BILD = require("./bilder.js"), bilder = {}, bildfil = f => bilder[f] === undefined ? bilder[f] = /\.(png|svg)$/i.test(f) && FINNS.has(f) ? BILD.las(P(f)) : null : bilder[f];

/* ---------- sidorna ---------- */
const anvandaNycklar = new Set(), lankade = new Set(["index.html", "404.html"]);
HTML.forEach(p => {
  const ra = las(p), h = plat(ra), utanMall = h.replace(/<aside class="mallnot"[\s\S]*?<\/aside>/g, " "), dir = path.posix.dirname(p), sida = !p.startsWith("files/");
  const byggda = utanMall.replace(/<a\b[^>]*\sdata-(?:canvas|kronox)\b[^>]*>/g, "<a>"), /* adresserna där kommer från config.json */
    adr = [...byggda.matchAll(/\s(href|src|poster|data-next)=(["'])(.*?)\2/g)].map(m => [m[1], m[3]]);
  [...ra.matchAll(/<script[^>]*\ssrc=(["'])(.*?)\1/g)].forEach(m => adr.push(["src", m[2]]));
  [...ra.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].forEach((m, i) => { try { const o = JSON.parse(m[1]); [...JSON.stringify(o).matchAll(/href=(?:'|\\")(.*?)(?:'|\\")/g)].forEach(x => adr.push(["href", x[1]])); if (o && o.steg) o.steg.forEach(s => s.bild && adr.push(["src", s.bild])); if (sida && !INTERN.test(p) && /"exempel":\s*true/.test(m[1])) sag("ATT GÖRA", "Exempeldata i en övning", p); if (sida && !INTERN.test(p) && /"\[[A-ZÅÄÖa-zåäö]/.test(m[1])) sag("ATT GÖRA", "[Text i hakparentes] i en övning", p); } catch (e) { sag("FEL", "Trasig JSON", `${p}, datablock ${i + 1}: ${e.message}`); } });
  const not = [...h.matchAll(/<aside class="mallnot"[\s\S]*?<\/aside>/g)].map(m => m[0]).join(" "); [...not.matchAll(/\shref=(["'])([^"'#?]+)[^"']*\1/g)].forEach(m => { const mal = path.posix.normalize(path.posix.join(dir, m[2])); if (!/^[a-z]+:/i.test(m[2]) && !(mal.startsWith("../") ? fs.existsSync(P(mal)) : FINNS.has(mal))) sag("TITTA PÅ", "Trasig länk i en mallkommentar", p + " → " + m[2]); else if (!/^[a-z]+:/i.test(m[2])) lankade.add(path.posix.normalize(path.posix.join(dir, m[2]))); });
  adr.forEach(([a, u]) => {
    if (/^(https?:)?\/\//i.test(u)) { if (/^http:/i.test(u)) sag("TITTA PÅ", "Länk utan https", p + " → " + u); if (/\.sharepoint\.com|1drv\.ms|\/edit\/?$/i.test(u)) sag("TITTA PÅ", "Länk som kanske inte fungerar för studenter", p + " → " + u); if (sida && /instructure\.com\/courses\/\d+/.test(u)) sag("FEL", "Canvasadress skriven direkt i sidan, använd data-canvas", p + " → " + u); return; }
    if (/^(mailto|tel|data|javascript):/i.test(u) || u === "" || u === "#" || (u === "/" && p === "404.html")) return;
    const m = /^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/.exec(u), mal = m[1] ? path.posix.normalize(path.posix.join(dir, decodeURI(m[1]))) : p;
    if (!FINNS.has(mal)) { const m2 = mal + (mal.endsWith("/") ? "" : "/") + "index.html"; if (!FINNS.has(m2)) return sag("FEL", "Trasig länk", p + " → " + u); }
    if (a === "href" && mal !== p) lankade.add(mal);
    if (m[2] && idn[mal] && !idn[mal].includes(decodeURIComponent(m[2])) && !/^m\d+$/.test(m[2])) sag("FEL", "Länk till ett avsnitt som inte finns", p + " → " + u);
  });
  if (OVN) [...ra.matchAll(/data-ov=(["'])(\w+)\1[^>]*>\s*<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].forEach((m, i) => { let o; try { o = JSON.parse(m[3]); } catch (e) { return; } const r = OVN.kolla(m[2], o), n = `${p}, övning ${i + 1} (${m[2]})`; r.fel.forEach(t => sag("FEL", "Övning som inte fungerar", `${n}: ${t}`)); if (!INTERN.test(p)) r.titta.filter(t => !(/skriver aldrig/.test(t) && /"skriv":|class="svar/.test(ra)) && !(/låt studenten gissa/.test(t) && /koll gissa/.test(ra))).forEach(t => sag("TITTA PÅ", "Råd om en övning", `${n}: ${t}`)); });
  const dub = idn[p].filter((x, i, l) => l.indexOf(x) !== i); if (dub.length) sag("FEL", "Samma id två gånger", p + ": " + [...new Set(dub)].join(", "));
  [...h.matchAll(/<img\b[^>]*>/g)].forEach(m => { if (!/\salt=/.test(m[0])) sag("FEL", "Bild utan alt-text", p + ": " + m[0].slice(0, 90)); });
  [...utanMall.matchAll(/<img\b[^>]*>/g)].forEach(m => { const s = (/\ssrc=(["'])(.*?)\1/.exec(m[0]) || [])[2]; if (!s || /data-mork=|bara-(ljus|mork)/.test(m[0])) return; const f = path.posix.normalize(path.posix.join(dir, s.split(/[?#]/)[0])), b = bildfil(f); if (b && b.mork) sag("TITTA PÅ", 'Svg på mörk botten som blir ljus i mörkt läge. Lägg till data-mork="behall"', `${p}: ${f}`); if (b && b.diagram) sag("TITTA PÅ", 'Diagram i png som blir en ljus ruta i mörkt läge. Prova data-mork="vand" på bilden', `${p}: ${f}${b.genomskinlig ? " (genomskinlig)" : ""}`); });
  [...h.matchAll(/<[^>]*?\sdata-canvas=(["'])(.*?)\1/g)].forEach(m => { anvandaNycklar.add(m[2]); if (!(m[2] in CANVAS)) sag("FEL", "Canvasnyckel som inte finns i config.json", p + ": " + m[2]); });
  [...h.matchAll(/<[^>]*?\sdata-datum=(["'])(.*?)\1/g)].forEach(m => { if (!((C.datum || {}).steg || []).some(s => s.id === m[2])) sag("FEL", "Datum-id som inte finns i config.json", p + ": " + m[2]); });
  if (!sida) return;
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) sag("FEL", "Sidan ska ha exakt en h1", p);
  let f = 0; [...utanMall.matchAll(/<h([1-6])[\s>]/g)].forEach(m => { if (f && +m[1] > f + 1 && !INTERN.test(p)) sag("TITTA PÅ", "Rubriknivå hoppas över", `${p}: h${f} följs av h${m[1]}`); f = +m[1]; });
  if (!INTERN.test(p)) {
    const t = text(utanMall), hak = t.match(/\[[^\]]{1,160}\]/g); if (hak) sag("ATT GÖRA", "[Text i hakparentes] att byta ut", `${p}: ${hak.length} st`);
    if (/class="mallnot"/.test(h)) sag("ATT GÖRA", 'Mallkommentar kvar (sätt "mall": false i data/modules.json när kursen är klar)', p);
    if (/exempelbild\.svg/.test(h)) sag("ATT GÖRA", "Platshållarbild", p);
    if (/[–—]/.test(t)) sag("TITTA PÅ", "Talstreck i texten", p + ": " + (t.match(/.{0,25}[–—].{0,25}/) || [""])[0]);
    if (/data-youtube="\[|data-film="\[/.test(h)) sag("ATT GÖRA", "Film utan id", p);
    const ord = t.split(" ").length; if (ord > 1500) sag("TITTA PÅ", "Lång sida, över 1 500 ord", `${p}: ${ord} ord`);
    if (/<table/.test(h) && (h.match(/<table/g) || []).length > (h.match(/<caption/g) || []).length) sag("TITTA PÅ", "Tabell utan rubrik (caption)", p);
  }
});

FILER.filter(p => /(^|\/)(Examination|Lararmaterial)\/|(^|\/)Facit[^/]*\.html$|_test\.html$|med_facit|(QTI|testimport)[^/]*\.zip$/i.test(p) || /^(Agenter|Kompendium|Ovningar)\//.test(p)).forEach(p => sag("FEL", "Tenta, facit, testprotokoll eller QTI-paket i Webbsida. Flytta ut det, mappen är offentlig", p));

/* ---------- modules.json ---------- */
const nummer = new Set(); D.moduler.forEach(m => {
  if (nummer.has(m.num)) sag("FEL", "Modulnummer används två gånger", "Modul " + m.num); nummer.add(m.num);
  if (!D.block.some(b => b.id === m.block)) sag("FEL", "Modulen ligger i ett block som inte finns", `Modul ${m.num}: ${m.block}`);
  m.sidor.forEach(s => { const f = `${m.block}/${m.slug}/${s.fil}`; lankade.add(f); if (!FINNS.has(f)) sag("FEL", "Sidan saknas", f); });
  if (FINNS.has(`${m.block}/${m.slug}/quiz.html`) && !FINNS.has(`data/quiz-${m.num}.json`)) sag("FEL", "Quizfil saknas", `data/quiz-${m.num}.json`);
  if (!FINNS.has(`${m.block}/${m.slug}/quiz.html`) && FINNS.has(`data/quiz-${m.num}.json`)) sag("TITTA PÅ", "Quizfil utan quizsida", `data/quiz-${m.num}.json`);
  if (!((C.hb_play || {})["modul-" + m.num] || {}).url && m.sidor.some(s => { const f = `${m.block}/${m.slug}/${s.fil}`; return FINNS.has(f) && /data-hbplay(?![="'])/.test(plat(las(f))); })) sag("ATT GÖRA", "Film saknas i config.json", "Modul " + m.num);
});
(D.avsnitt || []).forEach(a => a.sidor.forEach(s => { const f = a.id + "/" + s.fil; lankade.add(f); if (!FINNS.has(f)) sag("FEL", "Sidan saknas", f); }));
SIDOR.filter(p => !lankade.has(p) && !INTERN.test(p)).forEach(p => sag("TITTA PÅ", "Ingen sida länkar hit", p));
SIDOR.filter(p => p.startsWith("varianter/")).length && sag("ATT GÖRA", "Mappen varianter finns kvar", "Ta bort den när du har valt startsida och inlämning");
["komponenter.html", "ovningsbibliotek.html"].filter(f => FINNS.has(f)).forEach(f => sag("ATT GÖRA", "Mallens bibliotek finns kvar", "Ta bort " + f + " innan du publicerar, annars kan studenterna hitta sidan"));

/* ---------- quiz ---------- */
let langst = 0, tot = 0, pos = {};
FILER.filter(p => /^data\/quiz-\d+\.json$/.test(p)).forEach(p => {
  const q = J(p); if (!q) return; if (q.exempel) sag("ATT GÖRA", "Exempelfrågor", p);
  const nr = new Set(); (q.fragor || []).forEach(f => {
    const n = `${p}, fråga ${f.nr}`, A = f.alternativ || {}, K = Object.keys(A); if (nr.has(f.nr)) sag("FEL", "Frågenummer används två gånger", n); nr.add(f.nr);
    if (f.niva && !/^(minnas|förstå|tillämpa|analysera|värdera|skapa)$/.test(f.niva)) sag("FEL", "Okänd nivå, skriv minnas, förstå, tillämpa, analysera, värdera eller skapa", `${n}: ${f.niva}`); if (!f.fraga || K.length < 2) sag("FEL", "Frågan saknar text eller alternativ", n); if (!(f.ratt in A)) return sag("FEL", "Rätt svar finns inte bland alternativen", n);
    if (new Set(Object.values(A)).size !== K.length) sag("FEL", "Två likadana alternativ", n); if (!f.fb) sag("TITTA PÅ", "Förklaring saknas", n);
    const u = K.filter(k => k !== f.ratt && !(f.varfor || {})[k]); if (u.length) sag("TITTA PÅ", "Fel svar utan egen förklaring", `${n}: ${u.join(", ")}`);
    tot++; pos[f.ratt] = (pos[f.ratt] || 0) + 1; if (K.every(k => k === f.ratt || A[k].length < A[f.ratt].length)) langst++;
  });
});
if (tot >= 8 && langst / tot > .45) sag("TITTA PÅ", "Rätt svar är för ofta längst", `${langst} av ${tot}. Då går det att gissa.`);
Object.keys(pos).forEach(k => { if (tot >= 12 && pos[k] / tot > .55) sag("TITTA PÅ", "Rätt svar står för ofta på samma plats", `${k}: ${pos[k]} av ${tot}`); });

/* ---------- config.json ---------- */
const K = C.kurs || {}; if (!K.kod || /KURSKOD/.test(K.kod)) sag("ATT GÖRA", "Kursens uppgifter i config.json", "kurs.kod"); if (/^Kursnamn$/.test(K.namn || "Kursnamn")) sag("ATT GÖRA", "Kursens uppgifter i config.json", "kurs.namn");
if (!K.bas_url) sag("ATT GÖRA", "Kursens uppgifter i config.json", "kurs.bas_url, webbplatsens adress. Behövs för länkarna från Canvas"); if (!K.kronox) sag("ATT GÖRA", "Kursens uppgifter i config.json", "kurs.kronox");
Object.keys(CANVAS).forEach(k => { const u = CANVAS[k]; if (!u) sag("ATT GÖRA", "Canvaslänk saknas i config.json", k); else if (!/^https:\/\//.test(u)) sag("FEL", "Canvaslänk utan https", k + ": " + u); else if (/\/edit\/?$/.test(u)) sag("FEL", "Canvaslänk till redigeringsläget", k + ": " + u); if (!anvandaNycklar.has(k)) sag("TITTA PÅ", "Canvasnyckel som ingen sida använder", k); });
const kursrum = new Set(Object.values(CANVAS).map(u => (/courses\/(\d+)/.exec(u) || [])[1]).filter(Boolean)); if (kursrum.size > 1 && !(D.tva_kurser || []).length) sag("FEL", "Canvaslänkarna går till olika kursrum", [...kursrum].join(", "));
((C.datum || {}).steg || []).forEach(s => { if (s.nar && isNaN(new Date(s.nar))) sag("FEL", "Datum som inte går att läsa", s.text + ": " + s.nar); else if (s.nar && new Date(s.nar) < new Date()) sag("TITTA PÅ", "Datumet har passerat", s.text + ": " + s.nar); });
[["data/config.js", "KURS_CONFIG", C]].forEach(([f, n, v]) => { if (!FINNS.has(f)) return sag("FEL", "Fil saknas, kör bygg.js", f); const w = {}; try { new Function("window", las(f))(w); if (JSON.stringify(w[n]) !== JSON.stringify(v)) sag("FEL", "data/config.js är inte samma som config.json", "Kör node verktyg/bygg.js"); } catch (e) { sag("FEL", "Trasig fil", f); } });

/* ---------- sådant som inte ska ligga på webben ---------- */
FILER.forEach(p => { if (/facit|tentafr|losning(?!.*exempel)|bedomningsmall|lararhandledning|omtenta|\.(pptx|docm)$/i.test(p)) sag("TITTA PÅ", "Ska filen verkligen vara synlig för studenter?", p); try { const s = fs.statSync(P(p)).size; if (s > 25e6) sag("TITTA PÅ", "Stor fil, över 25 MB", p); } catch (e) {} });
const css = FINNS.has("css/style.css") ? las("css/style.css") : ""; { const u = css.replace(/\/\*[\s\S]*?\*\//g, ""); if (/\/\*/.test(u)) sag("FEL", "Kommentar i style.css som aldrig avslutas. Reglerna efter den gäller inte", "css/style.css"); if ((u.match(/{/g) || []).length !== (u.match(/}/g) || []).length) sag("FEL", "Klammer saknas i style.css", "css/style.css"); if (/\/\*[^*]*(?:\*(?!\/)[^*]*)*\/\*/.test(css)) sag("TITTA PÅ", "En kommentar i style.css innehåller en ny kommentar. Saknas ett slut?", "css/style.css"); }

/* ---------- rapport ---------- */
let fel = 0; Object.keys(ut).forEach(n => { const s = Object.keys(ut[n]), sum = s.reduce((x, k) => x + ut[n][k].size, 0); if (n === "FEL") fel = sum; console.log(`\n${n}: ${sum}`); s.forEach(k => { const l = [...ut[n][k]]; console.log("  " + k + (l.length > 1 ? ` (${l.length})` : "")); l.slice(0, allt ? 1e9 : 8).forEach(x => console.log("     " + x)); if (!allt && l.length > 8) console.log(`     … och ${l.length - 8} till (--allt visar alla)`); }); });
console.log(`\n${SIDOR.length} sidor kontrollerade. ` + (fel ? "Rätta felen innan du publicerar." : "Inga fel.")); process.exit(fel ? 1 : 0);
