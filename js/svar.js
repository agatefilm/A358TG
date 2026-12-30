/* Eget svar före facit: varje <details class="svar"> får en skrivruta. Texten sparas bara i webbläsaren. */
(function () {
  "use strict";
  var NYCKEL = "kurs:svar:" + location.pathname + ":" + (window.KURS_VAL || ""), data = {}, n = 0;
  var INTE = document.documentElement.getAttribute("data-spara") === "nej";
  if (!INTE) try { data = JSON.parse(localStorage.getItem(NYCKEL) || "{}") || {}; } catch (e) {}
  function spara() { if (INTE) return; try { if (Object.keys(data).length) localStorage.setItem(NYCKEL, JSON.stringify(data)); else localStorage.removeItem(NYCKEL); } catch (e) {} }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function frage(d) { var p = d.previousElementSibling, t = p ? p.textContent : (d.parentNode.firstChild && d.parentNode.firstChild.textContent) || ""; return t.replace(/\s+/g, " ").trim().slice(0, 60); }
  document.querySelectorAll("details.svar").forEach(function (d) {
    var id = "eget" + (++n), k = frage(d) || id, box = el("div", "eget"), l = el("label", null, "Ditt svar"), ta = el("textarea"), st = el("p", "eget-st"), sum = d.querySelector("summary"), hoppa = false;
    l.htmlFor = id; ta.id = id; ta.rows = 3; ta.value = (data[k] && data[k].t) || ""; st.setAttribute("role", "status"); st.setAttribute("aria-live", "polite");
    box.appendChild(l); box.appendChild(ta); box.appendChild(st); d.parentNode.insertBefore(box, d);
    function vaxa() { ta.style.height = "auto"; ta.style.height = Math.min(320, ta.scrollHeight + 4) + "px"; }
    if (ta.value) setTimeout(vaxa, 0);
    ta.addEventListener("input", function () { vaxa(); st.textContent = ""; if (ta.value.trim()) { data[k] = data[k] || {}; data[k].t = ta.value; } else delete data[k]; spara(); });
    sum.addEventListener("click", function (e) {
      if (d.open || hoppa || ta.value.trim().length >= 20) return;
      e.preventDefault(); hoppa = true; ta.focus();
      st.textContent = "Skriv ett eget svar först, en mening räcker. Det är när du formulerar svaret som du lär dig. Klicka en gång till om du ändå vill öppna.";
    });
    var g = el("div", "eget-bed"), q = el("span", null, "Hade du med det viktigaste?"), fb = el("p", "eget-st"); q.id = id + "q"; g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", id + "q"); fb.setAttribute("role", "status"); g.appendChild(q);
    [["ja", "Ja", "Bra. Förklara det för en kamrat, då märker du om det sitter."], ["del", "Delvis", "Lägg till det som saknades i ditt eget svar, med dina ord."], ["nej", "Nej", "Läs avsnittet igen och svara på nytt om några dagar, utan att titta här."]].forEach(function (a) {
      var b = el("button", "pv-val", a[1]); b.type = "button"; b.setAttribute("aria-pressed", data[k] && data[k].b === a[0] ? "true" : "false");
      b.addEventListener("click", function () { g.querySelectorAll("button").forEach(function (z) { z.setAttribute("aria-pressed", z === b ? "true" : "false"); }); fb.textContent = a[2]; data[k] = data[k] || {}; data[k].b = a[0]; spara(); });
      g.appendChild(b);
    });
    d.appendChild(g); d.appendChild(fb);
  });
})();
