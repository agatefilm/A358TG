/* Måtten till övningen "Area från planritning" (block-a/skalor-och-mattsattning/03_aktivitet.html).
   Ändra eller lägg till hus här. Facit och felvärden räknas ut av js/area_karna.js, skriv aldrig in svar för hand.
   Alla mått i mm. Hörnen anges medurs med start uppe till vänster, x åt höger och y nedåt i bilden.
   Kör "node verktyg/test-area.js" efter en ändring.

   KONTROLLERA mot SS 21054:2020 (används inte i etapp 1, men gäller om du lägger in andra hus):
   K1  Innerväggar tjockare än 300 mm räknas bara delvis med i BOA. Håll innerväggarna under 300 här.
   K2  Vid snedtak krävs att ytan med rumshöjd 1900 är minst 600 bred. Håll rummen bredare än så här.
   KONTROLLERA mot kursens ritningskonventioner:
   K3  Höjdlinjen 1900 är ritad punktstreckad i planen, eftersom den ligger ovanför snittet.
   K4  Stödväggen på 1000 är ritad som skuren i vindsplanen, fast ett snitt på 1100 går strax ovanför den. */
(function (rot, data) { if (typeof module !== "undefined" && module.exports) module.exports = data; else rot.AREA_MATT = data; })(typeof window !== "undefined" ? window : this, {
  tolerans: 0.05,
  snedtak: { hojd: 1900, utanfor: 600 },

  /* A: vad räknas med? */
  A: { namn: "Huset i övning A", ytter: [[0, 0], [9000, 0], [9000, 7000], [0, 7000]], vagg: 300, inner: [{ x: 5300, y: 300, b: 100, h: 6400 }], rum: ["Vardagsrum", "Sovrum"] },

  /* B: ett löst exempel, sedan samma sorts hus med mindre och mindre hjälp */
  Bex: { namn: "Exempelhuset", ytter: [[0, 0], [8000, 0], [8000, 6000], [0, 6000]], vagg: 300, inner: [{ x: 4600, y: 300, b: 100, h: 5400 }], rum: ["Rum 1", "Rum 2"] },
  B: [
    { namn: "Hus 1", ytter: [[0, 0], [10000, 0], [10000, 8000], [0, 8000]], vagg: 300, inner: [{ x: 5700, y: 300, b: 100, h: 7400 }], rum: ["Rum 1", "Rum 2"], hjalp: true },
    { namn: "Hus 2", ytter: [[0, 0], [12000, 0], [12000, 7000], [0, 7000]], vagg: 400, inner: [{ x: 7000, y: 400, b: 150, h: 6200 }], rum: ["Rum 1", "Rum 2"], hjalp: false }
  ],

  /* C: L-format hus. Exakt ett hörn är urtaget */
  C: [
    { namn: "Hus 1", ytter: [[0, 0], [10000, 0], [10000, 5000], [6000, 5000], [6000, 8000], [0, 8000]], vagg: 300, inner: [] },
    { namn: "Hus 2", ytter: [[4000, 0], [11000, 0], [11000, 7000], [0, 7000], [0, 3000], [4000, 3000]], vagg: 350, inner: [] }
  ],

  /* D: vindsrum. langd och bredd är invändiga mått, stod är rumshöjden vid långväggen, lutning i grader */
  /* hjalp: 2 = ett litet steg i taget, 1 = färre steg, 0 = bara gränsen och arean */
  Dex: { namn: "Exempelvinden", langd: 8000, bredd: 6000, stod: 1100, lutning: 45 },
  D: [
    { namn: "Vind 1", langd: 9400, bredd: 7400, stod: 1000, lutning: 45, hjalp: 2 },
    { namn: "Vind 2", langd: 8200, bredd: 6000, stod: 1200, lutning: 45, hjalp: 1 },
    { namn: "Vind 3", langd: 7000, bredd: 5600, stod: 1500, lutning: 45, hjalp: 0 }
  ],

  /* E: plats för lärarens egen ritning. Lägg bilden i media/figurer och fyll i sökväg och bildbeskrivning,
     till exempel bild: "../../media/figurer/min_plan.svg". Tom bild ger en hänvisning till Canvas. */
  E: { bygg: { bild: "", alt: "" }, energi: { bild: "", alt: "" }, ingen: { bild: "", alt: "" } }
});
