/* uttryck.js · räknar ut uttryck som står som text i en övnings JSON, till exempel "U * A * dT" eller "P < 500 && U > 0.1".
   Säkert: bara tal, texter, variabler och funktionerna nedan. Ingen kod kan köras. Används av labb.js, kontrolltal.js och kontrollen av övningar.
   Funktioner: min max abs rot avrunda(x, dec) golv tak exp ln log sin cos tan (grader), langd(text), ord(text), har(text, "del"). ^ är upphöjt till. */
(function (rot, bygg) { if (typeof module !== "undefined" && module.exports) module.exports = bygg(); else rot.UTTRYCK = bygg(); })(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var G = Math.PI / 180, F = {
    min: Math.min, max: Math.max, abs: Math.abs, rot: Math.sqrt, golv: Math.floor, tak: Math.ceil, exp: Math.exp, ln: Math.log, log: function (x) { return Math.log(x) / Math.LN10; },
    avrunda: function (x, d) { var p = Math.pow(10, d || 0); return Math.round((x + 1e-12) * p) / p; }, sin: function (x) { return Math.sin(x * G); }, cos: function (x) { return Math.cos(x * G); }, tan: function (x) { return Math.tan(x * G); },
    langd: function (s) { return String(s == null ? "" : s).trim().length; }, ord: function (s) { return (String(s == null ? "" : s).match(/\S+/g) || []).length; }, har: function (s, d) { return String(s == null ? "" : s).toLowerCase().indexOf(String(d).toLowerCase()) >= 0; }
  };
  var PRIO = { "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6, "^": 8 };
  function ordna(s) {
    var L = [], re = /\s*(?:(\d+\.?\d*(?:e[-+]?\d+)?)|"([^"]*)"|'([^']*)'|([A-Za-zÅÄÖåäöΔ_][\wÅÄÖåäöΔ]*)|(\|\||&&|==|!=|<=|>=|[-+*\/%^<>!(),?:]))/gy, m, i = 0;
    s = String(s); while (i < s.length) { if (/^\s*$/.test(s.slice(i))) break; re.lastIndex = i; m = re.exec(s); if (!m) throw new Error("Förstår inte tecknet " + s.slice(i).trim()[0] + " i " + s); i = re.lastIndex; L.push(m[1] !== undefined ? { n: +m[1] } : m[2] !== undefined ? { s: m[2] } : m[3] !== undefined ? { s: m[3] } : m[4] !== undefined ? { id: m[4] } : { o: m[5] }); }
    return L;
  }
  /* tolka ger en funktion som tar variablerna, och listan över variabler som används */
  function tolka(txt) {
    var L = ordna(txt), i = 0, vars = [];
    function ar(o) { return L[i] && L[i].o === o; }
    function kräv(o) { if (!ar(o)) throw new Error("Saknar " + o + " i " + txt); i++; }
    function atom() {
      var t = L[i++]; if (!t) throw new Error("Uttrycket är inte klart: " + txt);
      if (t.n !== undefined) return function () { return t.n; }; if (t.s !== undefined) return function () { return t.s; };
      if (t.o === "(") { var e = tern(); kräv(")"); return e; } if (t.o === "-") { var a = bin(7); return function (v) { return -a(v); }; } if (t.o === "+") return bin(7); if (t.o === "!") { var b = bin(7); return function (v) { return !b(v); }; }
      if (t.id) {
        if (ar("(")) { i++; var arg = []; if (!ar(")")) { arg.push(tern()); while (ar(",")) { i++; arg.push(tern()); } } kräv(")"); if (!F.hasOwnProperty(t.id)) throw new Error("Funktionen " + t.id + " finns inte"); return function (v) { return F[t.id].apply(null, arg.map(function (f) { return f(v); })); }; }
        if (t.id === "sant") return function () { return true; }; if (t.id === "falskt") return function () { return false; }; if (t.id === "pi") return function () { return Math.PI; };
        if (vars.indexOf(t.id) < 0) vars.push(t.id); return function (v) { if (!v || !Object.prototype.hasOwnProperty.call(v, t.id)) throw new Error("Variabeln " + t.id + " finns inte"); return v[t.id]; };
      }
      throw new Error("Oväntat " + t.o + " i " + txt);
    }
    function op(o, a, b) {
      return function (v) { var x = a(v); if (o === "&&") return x && b(v); if (o === "||") return x || b(v); var y = b(v);
        switch (o) { case "+": return x + y; case "-": return x - y; case "*": return x * y; case "/": return x / y; case "%": return x % y; case "^": return Math.pow(x, y); case "<": return x < y; case ">": return x > y; case "<=": return x <= y; case ">=": return x >= y; case "==": return x === y; default: return x !== y; } };
    }
    function bin(p) { var a = atom(); while (L[i] && PRIO[L[i].o] && PRIO[L[i].o] >= p) { var o = L[i++].o, b = bin(o === "^" ? PRIO[o] : PRIO[o] + 1); a = op(o, a, b); } return a; }
    function tern() { var c = bin(1); if (!ar("?")) return c; i++; var a = tern(); kräv(":"); var b = tern(); return function (v) { return c(v) ? a(v) : b(v); }; }
    var f = tern(); if (i < L.length) throw new Error("Oväntad text efter uttrycket: " + txt); f.variabler = vars; return f;
  }
  var minne = Object.create(null); function varde(txt, v) { if (typeof txt === "number" || typeof txt === "boolean") return txt; return (minne[txt] = minne[txt] || tolka(txt))(v || {}); }
  /* 1234.5 blir "1 234,5" */
  function tal(x, d) { if (typeof x !== "number" || !isFinite(x)) return "saknas"; var s = Math.abs(x).toFixed(d || 0).split("."); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); return (x < 0 && +Math.abs(x).toFixed(d || 0) !== 0 ? "\u2212" : "") + s.join(","); }
  function las(s) { s = String(s == null ? "" : s).replace(/[\s\u00a0]/g, "").replace(/\u2212/g, "-").replace(",", "."); return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? parseFloat(s) : NaN; }
  return { tolka: tolka, varde: varde, tal: tal, las: las, funktioner: Object.keys(F) };
});
