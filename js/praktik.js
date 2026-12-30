/* praktik.js · små kontroller som rättas direkt på sidan (från Ritteknik). Inget sparas.
   <div class="praktikovn"><script type="application/json">[ … ]</script></div> med en eller flera av:
     {"t":"tal","q":"Fråga","svar":12.5,"tol":0.1,"enhet":"m","tips":"…","fb":"Varför det är rätt"}
     {"t":"val","q":"Fråga","alt":["rätt svar först","fel","fel"],"tips":"…","fb":"…"}   (alternativen blandas)
     {"t":"ord","q":"Fråga","steg":["första","andra","tredje"],"fb":"…"}               (klicka i rätt ordning)
   Filnamnskontroll: <div data-filnamn='{"monster":"^INL1_[A-ZÅÄÖ][a-zåäö]+…\\.pdf$","exempel":"INL1_AnnaSvensson.pdf","andelser":["pdf"]}'></div>
   Sökbar felsökningstabell: #felsok-sok, #felsok-kat, #felsok-antal och rader med data-fel="kategori". */
(function () {
  "use strict";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function blanda(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tal(v) { v = String(v).replace(/\s/g, "").replace(/[\u2212\u2013]/g, "-").replace(",", "."); return /^[-+]?\d*\.?\d+$/.test(v) ? parseFloat(v) : NaN; }
  function sv(x) { return String(x).replace(".", ","); }
  var nr = 0;
  function bygg(box, d, i) {
    var id = "po" + (++nr), kort = el("div", "pokort");
    var q = el("p", "pofraga"); q.id = id + "q"; if (i !== null) q.appendChild(el("strong", null, (i + 1) + ". ")); q.appendChild(document.createTextNode(d.q)); kort.appendChild(q);
    var fb = el("div", "pofb"); fb.setAttribute("role", "status"); fb.setAttribute("aria-live", "polite");
    function svar(ok, txt) { fb.className = "pofb show " + (ok ? "ok" : "bad"); fb.textContent = (ok ? "Rätt. " : "Inte än. ") + txt; if (ok) kort.classList.add("klar"); box.dispatchEvent(new Event("po")); }
    if (d.t === "tal") {
      var f = el("form", "porad"), inp = el("input"), b = el("button", "btn small", "Kontrollera"), n = 0;
      inp.type = "text"; inp.setAttribute("inputmode", "decimal"); inp.autocomplete = "off"; inp.setAttribute("aria-labelledby", id + "q"); b.type = "submit";
      f.appendChild(inp); f.appendChild(el("span", "poenhet", d.enhet || "")); f.appendChild(b); kort.appendChild(f);
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var v = tal(inp.value);
        if (isNaN(v)) { svar(false, "Skriv ett tal, till exempel 12,5."); return; }
        if (Math.abs(v - d.svar) <= d.tol + 1e-9) svar(true, d.fb);
        else { n++; svar(false, n === 1 ? (d.tips || "Räkna en gång till.") : (d.tips ? d.tips + " " : "") + "Rätt svar är " + sv(d.svar) + " " + (d.enhet || "") + "."); }
      });
    } else if (d.t === "val") {
      var g = el("div", "poval"); g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", id + "q");
      blanda(d.alt.map(function (x, k) { return [x, k === 0]; })).forEach(function (a) {
        var b = el("button", "optbtn", a[0]); b.type = "button";
        b.addEventListener("click", function () { if (kort.classList.contains("klar")) return; b.classList.add(a[1] ? "ok" : "bad"); svar(a[1], a[1] ? d.fb : (d.tips || "Prova ett annat alternativ.")); });
        g.appendChild(b);
      }); kort.appendChild(g);
    } else {
      var kvar = 0, ol = el("div", "poval"); ol.setAttribute("role", "group"); ol.setAttribute("aria-labelledby", id + "q");
      kort.appendChild(el("p", "potips", "Klicka på stegen i rätt ordning."));
      blanda(d.steg.map(function (x, k) { return [x, k]; })).forEach(function (s) {
        var b = el("button", "optbtn", s[0]); b.type = "button";
        b.addEventListener("click", function () {
          if (b.classList.contains("ok")) return;
          if (s[1] === kvar) { kvar++; b.classList.add("ok"); b.textContent = kvar + ". " + s[0]; if (kvar === d.steg.length) svar(true, d.fb); else { fb.className = "pofb"; } }
          else svar(false, "Något annat kommer före \u201d" + s[0] + "\u201d.");
        }); ol.appendChild(b);
      }); kort.appendChild(ol);
    }
    kort.appendChild(fb); return kort;
  }
  document.querySelectorAll(".praktikovn").forEach(function (box) {
    var s = box.querySelector("script"), L; try { L = JSON.parse(s.textContent); } catch (e) { return; }
    var st = el("p", "postatus"), n = L.length;
    L.forEach(function (d, i) { box.appendChild(bygg(box, d, n > 1 ? i : null)); });
    if (n < 2) return;
    function upp() { var k = box.querySelectorAll(".pokort.klar").length; st.textContent = k === n ? "Alla " + n + " klara. Gå vidare till nästa sida." : k + " av " + n + " klara"; }
    box.appendChild(st); box.addEventListener("po", upp); upp();
  });
  /* Filnamnskontroll före inlämning */
  document.querySelectorAll("[data-filnamn]").forEach(function (box) {
    var d; try { d = JSON.parse(box.getAttribute("data-filnamn")); } catch (e) { return; }
    var id = "fn" + (++nr), l = el("label", null, "Skriv filnamnet som du tänker använda"), f = el("form", "porad"), i = el("input"), b = el("button", "btn small", "Kontrollera"), r = el("div", "pofb"); l.htmlFor = id; i.id = id; i.type = "text"; i.className = "brett"; i.placeholder = d.exempel; i.autocomplete = "off"; i.spellcheck = false; b.type = "submit"; r.setAttribute("role", "status");
    box.classList.add("pokort"); f.appendChild(i); f.appendChild(b); box.appendChild(l); box.appendChild(f); box.appendChild(r);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var v = i.value.trim(), and = (/\.([a-z0-9]+)$/i.exec(v) || [])[1], fel = [];
      if (!v) fel.push("Skriv ett filnamn först."); else if (!new RegExp(d.monster).test(v)) {
        if (/\s/.test(v)) fel.push("Ta bort mellanslagen."); if (!and) fel.push("Filändelsen saknas."); else if (d.andelser && d.andelser.indexOf(and.toLowerCase()) < 0) fel.push("Filen ska vara " + d.andelser.join(" eller ") + ", inte " + and + ".");
        if (!fel.length) fel.push("Jämför med exemplet " + d.exempel + ", tecken för tecken.");
      }
      r.className = "pofb show " + (fel.length ? "bad" : "ok"); r.textContent = fel.length ? fel.join(" ") : "Rätt. Filnamnet följer mönstret.";
    });
  });
  /* Felsökningssidan: sök och filtrera */
  var sok = document.getElementById("felsok-sok");
  if (sok) {
    var rader = [].slice.call(document.querySelectorAll("[data-fel]")), ant = document.getElementById("felsok-antal"), kat = document.getElementById("felsok-kat");
    var filt = function () {
      var o = sok.value.toLowerCase().split(/\s+/).filter(Boolean), k = kat.value, c = 0;
      rader.forEach(function (r) { var t = r.textContent.toLowerCase(), v = (!k || r.getAttribute("data-fel") === k) && o.every(function (w) { return t.indexOf(w) >= 0; }); r.hidden = !v; if (v) c++; });
      ant.textContent = c ? c + " fel visas" : "Inget träffade. Prova ett kortare ord, till exempel \u201dvy\u201d eller \u201drör\u201d.";
    };
    sok.addEventListener("input", filt); kat.addEventListener("change", filt); filt();
  }
})();
