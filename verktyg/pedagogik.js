#!/usr/bin/env node
/* pedagogik.js · räknar på varje modul. Kör från mappen Webbsida:  node verktyg/pedagogik.js
   Visar hur mycket som är läsning, när första uppgiften kommer, var studenten måste formulera något själv
   och vilka nivåer quizet har. Gränserna nedan är tumregler, inte forskningsresultat.
   Skriptet räknar bara. Det kan inte se om en övning är bra. Se ../Pedagogik/Pedagogisk_guide.html */
"use strict";
const GRANS = { ordPerMinut: 200, forsta: 400, lasandel: 0.5, troskelModul: 1, troskelKurs: 8, minstQuiz: 5 };
const fs = require("fs"), path = require("path"), rot = path.resolve(__dirname, ".."), P = p => path.join(rot, p);
const NIVA = ["minnas", "förstå", "tillämpa", "analysera", "värdera", "skapa"], D = JSON.parse(fs.readFileSync(P("data/modules.json"), "utf8").replace(/^\uFEFF/, ""));
const ord = h => (h.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").match(/[\p{L}\p{N}]+/gu) || []).length;
/* Ställen där studenten gör något. [mönster, sort]. "egen" betyder att studenten skriver eller säger något som inte står i texten. */
const AKTIV = /<(?:div|section|details|form)\b[^>]*(?:class="(?:praktikovn|svar|panel donow|zon z-gor)[^"]*"|\sdata-(?:ov|ovning|minns|sjalvskattning)\b)[^>]*>|<div id="quizapp"/g;
function sida(p) {
  const ra = fs.readFileSync(P(p), "utf8"), m = /<div class="pagewrap">([\s\S]*?)<\/main>/.exec(ra); let h = (m ? m[1] : ra).replace(/<!--[\s\S]*?-->/g, " ").replace(/<aside class="mallnot"[\s\S]*?<\/aside>/g, " ").replace(/<nav class="pasidan[\s\S]*?<\/nav>/g, " ");
  const data = [...h.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].map(x => { try { return JSON.parse(x[1]); } catch (e) { return {}; } }); h = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ");
  const r = { ord: ord(h.replace(/<details class="svar"[\s\S]*?<\/details>/g, " ")), aktiva: 0, forsta: -1, gissa: (h.match(/class="koll gissa"/g) || []).length, egen: 0, granska: 0, troskel: (h.match(/class="panel troskel/g) || []).length, minns: /data-minns/.test(h), agent: /data-agent=/.test(h), quizA: /js\/quiz\.js/.test(ra) }; let x;
  if (r.agent) { r.aktiva++; r.egen++; } while ((x = AKTIV.exec(h))) { r.aktiva++; if (r.forsta < 0) r.forsta = ord(h.slice(0, x.index)); if (/class="(svar|panel donow|zon z-gor)/.test(x[0])) r.egen++; }
  data.forEach(o => { (o.steg || []).forEach((s, i) => { if (i) r.aktiva++; if (s.typ === "forutsag") r.gissa++; if (s.typ === "forklara") r.egen++; if (/^(felsok|granska)$/.test(s.typ)) r.granska++; }); if (/"skriv":/.test(JSON.stringify(o))) r.egen++; const U = (o.delar || []).flatMap(d => d.uppgifter || []); if (U.length) { r.aktiva += U.length - 1; if (o.variabler && U[0].a) r.gissa++; r.granska += U.filter(u => u.mal && o.underlag).length; } }); return r;
}
const minuter = t => { const n = parseFloat(String(t || "").replace(",", ".").replace(/^\D*/, "")); return n ? /timm/i.test(t) ? n * 60 : n : 0; }, rader = [], rad = [], kurs = { troskel: 0, niva: NIVA.map(() => 0), utan: 0 };
D.moduler.forEach((m, mi) => {
  const S = m.sidor.map(s => ({ fil: s.fil, typ: s.typ, p: `${m.block}/${m.slug}/${s.fil}` })).filter(s => fs.existsSync(P(s.p))).map(s => Object.assign(s, sida(s.p))), sum = k => S.reduce((a, s) => a + s[k], 0), R = { ord: sum("ord"), aktiva: sum("aktiva"), gissa: sum("gissa"), egen: sum("egen"), granska: sum("granska"), troskel: sum("troskel") }, namn = `Modul ${m.num} ${m.titel}`, sag = t => rad.push(`${namn}: ${t}`);
  let fore = 0, hittat = false; for (const s of S) { if (s.forsta >= 0) { fore += s.forsta; hittat = true; break; } fore += s.ord; }
  const las = Math.round(R.ord / GRANS.ordPerMinut), tot = minuter(m.tid); let q = null; try { q = JSON.parse(fs.readFileSync(P(`data/quiz-${m.num}.json`), "utf8").replace(/^\uFEFF/, "")); } catch (e) {}
  const N = NIVA.map(() => 0); let utan = 0; if (q) q.fragor.forEach(f => { const i = NIVA.indexOf(f.niva); if (i < 0) utan++; else { N[i]++; kurs.niva[i]++; } }); kurs.utan += utan; kurs.troskel += R.troskel;
  rader.push([m.num, m.titel, R.ord, las, hittat ? fore : "ingen", R.aktiva, R.gissa, R.granska, R.egen, R.troskel, q ? N.map((n, i) => n ? NIVA[i].slice(0, 3) + " " + n : "").filter(Boolean).join(", ") + (utan ? (utan < q.fragor.length ? ", " : "") + "utan nivå " + utan : "") : "inget"]);
  if (!hittat) sag("inget att göra på hela modulen"); else if (fore > GRANS.forsta) sag(`första uppgiften kommer efter ${fore} ord, cirka ${Math.round(fore / GRANS.ordPerMinut)} minuter. Lägg en gissning först`);
  if (!R.egen) sag("studenten behöver aldrig formulera något själv. Lägg till ett eget svar före facit"); if (!R.gissa && !R.granska && !R.egen) sag("allt går att klara genom att klicka");
  if (tot && las > tot * GRANS.lasandel) sag(`läsningen tar cirka ${las} av ${tot} minuter`); if (R.troskel > GRANS.troskelModul) sag(`${R.troskel} rutor av typen Viktigt att förstå. Högst en`);
  if (q) { if (utan) sag(`${utan} av ${q.fragor.length} quizfrågor saknar "niva"`); else if (!N[3] && !N[4] && !N[5]) sag("quizet har ingen fråga på nivån analysera eller högre"); if (q.fragor.length < GRANS.minstQuiz) sag(`quizet har bara ${q.fragor.length} frågor`); }
  if (mi && !S.some(s => s.minns || (s.typ === "quiz" && s.quizA))) sag("inget från tidigare moduler kommer tillbaka");
});
const H = ["Nr", "Modul", "Ord", "Min läsning", "Ord före uppgift", "Aktiva moment", "Gissa", "Granska", "Egna ord", "Viktigt", "Quizets nivåer"], B = H.map((h, i) => Math.max(h.length, ...rader.map(r => String(r[i]).length))), skriv = r => console.log(r.map((c, i) => i === 1 || i === 10 ? String(c).padEnd(B[i]) : String(c).padStart(B[i])).join("  "));
console.log("Texten inne i övningarna och i facit räknas inte.\n"); skriv(H); skriv(B.map(b => "-".repeat(b))); rader.forEach(skriv);
const tot = kurs.niva.reduce((a, b) => a + b, 0); if (tot) console.log(`\nHela kursens quiz: ${NIVA.map((n, i) => `${n} ${kurs.niva[i]}`).join(", ")}${kurs.utan ? `, utan nivå ${kurs.utan}` : ""}`);
if (kurs.troskel > GRANS.troskelKurs) rad.push(`Kursen har ${kurs.troskel} rutor av typen Viktigt att förstå. Fem till åtta räcker`);
if (rad.length) { console.log("\nFUNDERA PÅ: " + rad.length); rad.forEach(r => console.log("  " + r)); } else console.log("\nInga anmärkningar. Det säger inget om kvaliteten, bara om fördelningen."); console.log("\nGränserna är tumregler. Bryt mot dem när du har ett skäl.");
