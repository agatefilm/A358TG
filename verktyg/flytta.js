#!/usr/bin/env node
/* flytta.js · flyttar eller kopierar en sida och skriver om alla länkar, så att de fortfarande stämmer.
   Kör från mappen Webbsida:
     node verktyg/flytta.js varianter/startsida-vagen.html index.html
     node verktyg/flytta.js block-a/klassisk-modul/02_text.html block-a/min-modul/03_text.html --kopiera
     node verktyg/flytta.js block-a/klassisk-modul block-c/ny-modul --kopiera        (hela mappen)
   Finns målet redan sparas den gamla sidan i mappen varianter, under namnet ersatt-….
   Vid flytt ändras också länkarna till sidan på alla andra sidor. Ändra data/modules.json själv och kör sedan bygg.js. */
"use strict";
const fs = require("fs"), path = require("path"), rot = path.resolve(__dirname, "..");
const arg = process.argv.slice(2), kopiera = arg.includes("--kopiera"), [fran, till] = arg.filter(a => !a.startsWith("--")).map(a => a.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, ""));
const P = p => path.join(rot, p), finns = p => fs.existsSync(P(p));
if (!fran || !till) { console.log("Så här:  node verktyg/flytta.js från.html till.html [--kopiera]"); process.exit(1); }
if ([fran, till].some(p => path.isAbsolute(p) || path.normalize(p).startsWith(".."))) { console.log("Skriv sökvägarna från mappen Webbsida, till exempel block-a/modul/01_modulstart.html."); process.exit(1); }
if (!finns(fran)) { console.log("Finns inte: " + fran); process.exit(1); }

const ATTR = /((?:href|src|data-skarmdump|data-next|poster)=)(["'])([^"']*)\2/g, JSONV = /("(?:bild|sida)"\s*:\s*")((?:\.\.?\/)[^"]*)(")/g;
const lokal = u => u && !/^([a-z][a-z0-9+.-]*:|\/|#|\?|\[)/i.test(u);
const rel = (dir, mal) => path.posix.relative(dir, mal) || path.posix.basename(mal);
/* karta: gammal sökväg → ny sökväg, för allt som flyttas i samma körning */
function skrivOm(t, gammalSida, nySida, karta) {
  const d0 = path.posix.dirname(gammalSida), d1 = path.posix.dirname(nySida);
  const ny = u => { if (!lokal(u)) return u; const m = /^([^?#]*)([?#].*)?$/.exec(u), mal = path.posix.normalize(path.posix.join(d0, m[1])); return gammalSida === nySida && !karta[mal] ? u : rel(d1, karta[mal] || mal) + (m[2] || ""); };
  return t.replace(ATTR, (x, a, q, u) => a + q + ny(u) + q).replace(JSONV, (x, a, u, b) => a + ny(u) + b);
}
function sidor(dir) { return fs.readdirSync(P(dir || "."), { withFileTypes: true }).flatMap(e => { const p = dir ? dir + "/" + e.name : e.name; return e.isDirectory() ? (/^(\.git|node_modules)$/.test(e.name) ? [] : sidor(p)) : [p]; }); }

const mapp = fs.statSync(P(fran)).isDirectory(), filer = mapp ? sidor(fran) : [fran], karta = {};
if (mapp && (till + "/").startsWith(fran + "/")) { console.log("Målet ligger i mappen som ska flyttas."); process.exit(1); }
filer.forEach(f => { karta[f] = mapp ? till + f.slice(fran.length) : till; });
if (!mapp && !/\.html?$/i.test(till)) { console.log("Målet ska vara en html-fil."); process.exit(1); }

filer.forEach(f => {
  const m = karta[f];
  if (finns(m)) { let n = 1, b; do b = `varianter/ersatt-${path.posix.basename(m, ".html")}${n > 1 ? "-" + n : ""}.html`; while (finns(b) && ++n); fs.mkdirSync(P("varianter"), { recursive: true }); fs.writeFileSync(P(b), skrivOm(fs.readFileSync(P(m), "utf8"), m, b, {}), "utf8"); console.log("Den gamla " + m + " finns kvar som " + b); }
  fs.mkdirSync(path.dirname(P(m)), { recursive: true });
  if (/\.html?$/i.test(f)) fs.writeFileSync(P(m), skrivOm(fs.readFileSync(P(f), "utf8"), f, m, karta), "utf8"); else fs.copyFileSync(P(f), P(m));
  if (!kopiera) fs.unlinkSync(P(f));
  console.log((kopiera ? "Kopierad: " : "Flyttad: ") + f + " → " + m);
});
if (!kopiera) {
  if (mapp) try { fs.rmSync(P(fran), { recursive: true }); } catch (e) { console.log("Ta bort den tomma mappen " + fran + " själv."); }
  let n = 0; sidor("").filter(p => /\.html?$/i.test(p) && !Object.values(karta).includes(p)).forEach(p => { const t = fs.readFileSync(P(p), "utf8"), u = skrivOm(t, p, p, karta); if (u !== t) { fs.writeFileSync(P(p), u, "utf8"); n++; } });
  if (n) console.log("Länkarna ändrades på " + n + (n === 1 ? " sida till." : " sidor till."));
}
console.log("Nu: ändra data/modules.json om sidan hör till en modul, och kör node verktyg/bygg.js.");
