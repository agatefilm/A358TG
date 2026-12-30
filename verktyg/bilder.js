/* bilder.js · läser png-filer och säger vilka som är diagram eller genomskinliga. Används av kontroll.js.
   I mörkt läge vänds svg-figurer av sig själva. En png går inte att skilja från ett foto i css, så där behöver bilden
   märkas i sidan:  data-mork="vand" på ett diagram,  data-mork="behall" när bilden ska vara ljus.
   Kör för sig:  node verktyg/bilder.js [mapp]   Inga bilder ändras. */
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");
function png(b) {
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504E47) return null;
  let p = 8, w, h, bit, typ, flat, pal = null, trns = null; const idat = [];
  while (p + 8 <= b.length) {
    const n = b.readUInt32BE(p), t = b.toString("latin1", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); p += 12 + n;
    if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bit = d[8]; typ = d[9]; flat = d[12]; } else if (t === "PLTE") pal = d; else if (t === "tRNS") trns = d; else if (t === "IDAT") idat.push(d); else if (t === "IEND") break;
  }
  if (flat || (bit !== 8 && typ !== 3 && typ !== 0) || bit === 16) return { w, h, okand: true };
  const k = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[typ], bpp = Math.max(1, k * bit >> 3), rad = Math.ceil(w * k * bit / 8); let r; try { r = zlib.inflateSync(Buffer.concat(idat)); } catch (e) { return { w, h, okand: true }; }
  let fore = Buffer.alloc(rad), ljus = 0, klar = 0, gra = 0, n = 0; const steg = Math.max(1, Math.floor(w / 400)), radsteg = Math.max(1, Math.floor(h / 400)), farger = new Map();
  for (let y = 0; y < h; y++) {
    const f = r[y * (rad + 1)], c = r.subarray(y * (rad + 1) + 1, (y + 1) * (rad + 1));
    if (f) for (let i = 0; i < rad; i++) { const A = i >= bpp ? c[i - bpp] : 0, B = fore[i], C = i >= bpp ? fore[i - bpp] : 0; let q = 0; if (f === 1) q = A; else if (f === 2) q = B; else if (f === 3) q = A + B >> 1; else { const z = A + B - C, a = Math.abs(z - A), e = Math.abs(z - B), g = Math.abs(z - C); q = a <= e && a <= g ? A : e <= g ? B : C; } c[i] = c[i] + q & 255; }
    fore = c; if (y % radsteg) continue;
    for (let x = 0; x < w; x += steg) {
      let R, G, B, al = 255; const o = x * bpp;
      if (typ === 3 || typ === 0 && bit < 8) { const v = c[x * bit >> 3] >> 8 - bit - x * bit % 8 & (1 << bit) - 1; if (typ === 3) { R = pal[v * 3]; G = pal[v * 3 + 1]; B = pal[v * 3 + 2]; al = trns && v < trns.length ? trns[v] : 255; } else R = G = B = v * 255 / ((1 << bit) - 1); }
      else if (typ === 0 || typ === 4) { R = G = B = c[o]; if (typ === 4) al = c[o + 1]; } else { R = c[o]; G = c[o + 1]; B = c[o + 2]; if (typ === 6) al = c[o + 3]; }
      n++; if (al < 128) { klar++; continue; } if (R > 200 && G > 200 && B > 195) ljus++; else if (Math.max(R, G, B) - Math.min(R, G, B) < 24) gra++; const q = (R >> 5) << 6 | (G >> 5) << 3 | B >> 5; farger.set(q, (farger.get(q) || 0) + 1);
    }
  }
  const stora = [...farger.values()].filter(v => v > n * 0.004).length;
  return { w, h, genomskinlig: klar / n > 0.02, andelKlar: klar / n, ljus: ljus / n, stora, diagram: w >= 200 && h >= 120 && (ljus + klar) / n > 0.6 && stora <= 26 };
}
/* En svg som är ritad på mörk botten ska inte vändas. Letar efter en mörk rektangel som täcker nästan hela figuren */
function svg(t) {
  const v = (/viewBox="([^"]+)"/.exec(t) || [])[1], [, , W, H] = v ? v.trim().split(/[\s,]+/).map(Number) : [0, 0, 0, 0]; if (!W) return null;
  const tal = (r, n) => +((new RegExp("\\s" + n + '="([\\d.]+)"').exec(r) || [])[1] || 0), hel = [...t.matchAll(/<rect\b[^>]*>/g)].map(m => m[0]).filter(r => /width="100%"/.test(r) || tal(r, "width") * tal(r, "height") > W * H * 0.7).map(r => (/fill="#([0-9a-f]{6})"/i.exec(r) || [])[1]).filter(Boolean);
  const mork = hel.some(c => { const n = parseInt(c, 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 90; }); return { w: W, h: H, svg: true, mork };
}
function las(f) { try { const b = fs.readFileSync(f); return /\.svg$/i.test(f) ? svg(b.toString("utf8")) : png(b); } catch (e) { return null; } }
module.exports = { las };
if (require.main === module) {
  const rot = path.resolve(process.argv[2] || path.join(__dirname, "..")); let n = 0;
  (function ga(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(\.git|node_modules)$/.test(e.name)) ga(p); return; } if (!/\.(png|svg)$/i.test(e.name)) return; const x = las(p); if (/\.svg$/i.test(e.name)) { if (x && x.mork) console.log("mörk svg   data-mork=\"behall\"        ", path.relative(rot, p)); return; } n++; if (!x || x.okand) { console.log("går inte att läsa  ", path.relative(rot, p)); return; } console.log((x.diagram ? "diagram" : "bild").padEnd(8), (x.genomskinlig ? "genomskinlig" : "").padEnd(13), (Math.round(x.ljus * 100) + " % ljust").padStart(10), "  ", path.relative(rot, p)); }); })(rot);
  console.log(`\n${n} png-bilder. Diagram: lägg till data-mork="vand" på bilden i sidan om den ser bra ut i mörkt läge.`);
}
