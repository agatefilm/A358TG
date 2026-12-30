/* flikar.js · delar upp ett långt stycke i flikar. <div data-flikar><section data-namn="A" data-info="…">…</section>…</div> Utan JavaScript syns allt. */
(function () {
  "use strict"; Array.prototype.forEach.call(document.querySelectorAll("[data-flikar]"), function (h) {
    var S = Array.prototype.filter.call(h.children, function (x) { return x.hasAttribute("data-namn"); }), r = document.createElement("div"); r.className = "ov-delar"; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Välj del");
    function visa(i, fokus) { S.forEach(function (s, j) { s.hidden = i !== j; r.children[j].setAttribute("aria-pressed", String(i === j)); }); if (fokus) window.dispatchEvent(new Event("resize")); }
    S.forEach(function (s, i) { var b = document.createElement("button"), t = document.createElement("strong"), x = document.createElement("span"); b.type = "button"; t.textContent = s.getAttribute("data-namn"); x.textContent = s.getAttribute("data-info") || ""; b.appendChild(t); b.appendChild(x); b.addEventListener("click", function () { visa(i, true); }); r.appendChild(b); }); h.insertBefore(r, S[0]); function hash() { var i = S.map(function (x) { return '#' + x.id; }).indexOf(location.hash); if (location.hash.length > 1 && i >= 0) visa(i, true); } visa(0); hash(); window.addEventListener('hashchange', hash);
  });
})();
