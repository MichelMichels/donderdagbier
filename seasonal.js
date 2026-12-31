/**
 * Seizoensthema's voor donderdagbier.be
 *
 * Een thema verschijnt en verdwijnt automatisch op basis van de datum:
 * het is actief vanaf `start` en verdwijnt op `end`. Er hoeft dus niets
 * opnieuw gepubliceerd te worden om het weg te halen.
 *
 * Testen: voeg ?thema=nieuwjaar-2027 toe aan het adres om een thema te forceren,
 * of ?thema=uit om alle thema's uit te zetten. ?datum=2026-12-24T20:00 doet
 * alsof het die datum en dat uur is.
 */
const SEASONAL_THEMES = [
  {
    id: "kerst-2026",
    className: "theme-christmas",
    emoji: "🎄",
    hat: "santa",
    effect: "snow",
    start: "2026-12-21T00:00:00+01:00",
    end: "2026-12-28T00:00:00+01:00", // na zondag 27/12 is alles weer normaal
    announcement: {
      badge: "Uitzonderlijk op woensdag",
      // Tekst tot en met de avond van het bezoek, daarna de terugblik
      switchAt: "2026-12-24T06:00:00+01:00",
      before: {
        title: "Deze week drinken we donderdagbier op woensdag",
        text: "Donderdag is het kerstavond, dus schuift ons wekelijkse cafébezoek één dag op. Afspraak op woensdag 23 december.",
      },
      after: {
        title: "Zalige feesten en schol!",
        text: "Deze week dronken we ons donderdagbier uitzonderlijk op woensdag, want donderdag was het kerstavond. Vanaf volgende week zitten we gewoon weer op donderdag op café.",
      },
      short: "Deze week uitzonderlijk op woensdag 23/12",
    },
  },
  {
    id: "nieuwjaar-2027",
    className: "theme-newyear",
    emoji: "🥂",
    hat: "party",
    effect: "confetti",
    fireworks: true,
    start: "2026-12-31T00:00:00+01:00",
    end: "2027-01-04T00:00:00+01:00", // na zondag 03/01 is alles weer normaal
    announcement: {
      badge: "Uitzonderlijk op vrijdag",
      switchAt: "2027-01-02T06:00:00+01:00",
      before: {
        title: "Deze week drinken we donderdagbier op vrijdag",
        text: "Donderdag is het oudejaarsavond, dus schuift ons wekelijkse cafébezoek één dag op. Op vrijdag 1 januari luiden we het nieuwe jaar in met café 't\u00a0Leeuwke.",
      },
      after: {
        title: "Gelukkig nieuwjaar en schol!",
        text: "Deze week dronken we ons donderdagbier uitzonderlijk op vrijdag, want donderdag was het oudejaarsavond. Het nieuwe caféjaar is ingezet in 't\u00a0Leeuwke.",
      },
      short: "Deze week uitzonderlijk op vrijdag 01/01",
    },
  },
];

(function () {
  const params = new URLSearchParams(location.search);
  const forced = params.get("thema");
  const now = params.get("datum") ? new Date(params.get("datum")) : new Date();

  const theme =
    forced === "uit"
      ? null
      : SEASONAL_THEMES.find((t) =>
          forced ? t.id === forced : now >= new Date(t.start) && now < new Date(t.end),
        );
  if (!theme) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function init() {
    document.body.classList.add(theme.className);
    addLights();
    addHat();
    addAnnouncement();
    if (!reduceMotion) {
      if (theme.effect === "confetti") addConfetti();
      else addSnow();
      if (theme.fireworks) addFireworks();
    }
  }

  /** Lichtjessnoer onderaan de header */
  function addLights() {
    const header = document.querySelector("header");
    if (!header) return;
    const string = document.createElement("div");
    string.className = "xmas-lights";
    string.setAttribute("aria-hidden", "true");
    const count = 60;
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement("span");
      bulb.style.animationDelay = `${(i % 4) * 0.35}s`;
      string.append(bulb);
    }
    header.append(string);
  }

  const HATS = {
    santa: `<svg class="xmas-hat" viewBox="0 0 64 52" aria-hidden="true">
        <path d="M8 40 C 14 14, 34 2, 50 10 C 56 13, 58 22, 56 30 L 46 24 C 40 20, 30 28, 24 40 Z" fill="#dc2626"/>
        <rect x="4" y="36" width="40" height="11" rx="5.5" fill="#f8fafc"/>
        <circle cx="56" cy="31" r="6" fill="#f8fafc"/>
      </svg>`,
    party: `<svg class="xmas-hat" viewBox="0 0 64 52" aria-hidden="true">
        <path d="M32 8 L 50 48 Q 32 54 14 48 Z" fill="#7c3aed"/>
        <path d="M26.6 20 L 37.4 20 L 41 28 L 23 28 Z M 19.4 36 L 44.6 36 L 48.2 44 L 15.8 44 Z" fill="#fde68a"/>
        <circle cx="32" cy="7" r="6" fill="#f8fafc"/>
      </svg>`,
  };

  /** Kerstmuts of feesthoedje op het bierlogo */
  function addHat() {
    const logo = document.querySelector("header .bg-amber-500.rounded-xl");
    if (!logo) return;
    logo.classList.add("xmas-logo");
    logo.insertAdjacentHTML("beforeend", HATS[theme.hat]);
  }

  /** Grote aankondiging op de startpagina, korte strook op de andere pagina's */
  function addAnnouncement() {
    const info = theme.announcement;
    if (!info) return;
    const message = now < new Date(info.switchAt) ? info.before : info.after;
    const anchor = document.getElementById("next-visit-banner");

    if (anchor) {
      const card = document.createElement("section");
      card.className = "xmas-card mb-8";
      card.setAttribute("aria-label", info.badge);
      card.innerHTML = `
        <div class="xmas-card-inner">
          <div class="xmas-card-emoji" aria-hidden="true">${theme.emoji}</div>
          <div>
            <span class="xmas-card-badge">${info.badge}</span>
            <h2 class="xmas-card-title"></h2>
            <p class="xmas-card-text"></p>
          </div>
        </div>`;
      card.querySelector(".xmas-card-title").textContent = message.title;
      card.querySelector(".xmas-card-text").textContent = message.text;
      anchor.before(card);
      return;
    }

    const header = document.querySelector("header");
    if (!header) return;
    const strip = document.createElement("div");
    strip.className = "xmas-strip";
    strip.innerHTML = `<a href="index.html"><span aria-hidden="true">${theme.emoji}</span> <span></span></a>`;
    strip.querySelector("span:last-child").textContent =
      now < new Date(info.switchAt) ? info.short : message.title;
    header.after(strip);
  }

  /** Sneeuw die over de pagina dwarrelt */
  function addSnow() {
    const layer = document.createElement("div");
    layer.className = "xmas-snow";
    layer.setAttribute("aria-hidden", "true");
    const flakes = window.innerWidth < 640 ? 24 : 48;
    for (let i = 0; i < flakes; i++) {
      const flake = document.createElement("span");
      flake.textContent = i % 3 === 0 ? "❄" : "•";
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = `${i % 3 === 0 ? 10 + Math.random() * 10 : 6 + Math.random() * 6}px`;
      flake.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
      flake.style.animationDuration = `${9 + Math.random() * 12}s, ${3 + Math.random() * 3}s`;
      flake.style.animationDelay = `${-Math.random() * 20}s, ${-Math.random() * 3}s`;
      layer.append(flake);
    }
    document.body.append(layer);
  }

  /** Confetti die over de pagina dwarrelt */
  function addConfetti() {
    const layer = document.createElement("div");
    layer.className = "xmas-snow newyear-confetti";
    layer.setAttribute("aria-hidden", "true");
    const colors = ["#fbbf24", "#fde68a", "#a78bfa", "#38bdf8", "#f472b6"];
    const pieces = window.innerWidth < 640 ? 24 : 48;
    for (let i = 0; i < pieces; i++) {
      const piece = document.createElement("span");
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.width = `${4 + Math.random() * 4}px`;
      piece.style.height = `${8 + Math.random() * 5}px`;
      piece.style.background = colors[i % colors.length];
      piece.style.opacity = (0.45 + Math.random() * 0.45).toFixed(2);
      piece.style.animationDuration = `${8 + Math.random() * 10}s, ${3 + Math.random() * 3}s, ${2 + Math.random() * 3}s`;
      piece.style.animationDelay = `${-Math.random() * 20}s, ${-Math.random() * 3}s, ${-Math.random() * 3}s`;
      layer.append(piece);
    }
    document.body.append(layer);
  }

  /** Af en toe een vuurpijl die openspat, op een willekeurige plek bovenaan */
  function addFireworks() {
    const layer = document.createElement("div");
    layer.className = "xmas-snow newyear-fireworks";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const colors = ["#fbbf24", "#a78bfa", "#38bdf8", "#f472b6", "#fde68a"];

    function spark(x, y, color) {
      const dot = document.createElement("span");
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.background = color;
      dot.style.color = color;
      layer.append(dot);
      return dot;
    }

    function explode(x, y) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const radius = Math.min(window.innerWidth * 0.28, 90 + Math.random() * 70);
      const count = 36;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const reach = radius * (i % 2 ? 1 : 0.6) * (0.9 + Math.random() * 0.2);
        const dx = Math.cos(angle) * reach;
        const dy = Math.sin(angle) * reach;
        const dot = spark(x, y, i % 2 ? color : "#fef3c7");
        dot.animate(
          [
            { transform: "translate(0, 0) scale(1)", opacity: 1, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
            { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1, offset: 0.55, easing: "ease-in" },
            { transform: `translate(${dx * 1.05}px, ${dy + 35}px) scale(0.3)`, opacity: 0 },
          ],
          { duration: 1500 + Math.random() * 400, fill: "forwards" },
        ).onfinish = () => dot.remove();
      }
    }

    function launch() {
      const x = window.innerWidth * (0.15 + Math.random() * 0.7);
      const y = window.innerHeight * (0.15 + Math.random() * 0.35);
      const rocket = spark(x, y, "#fde68a");
      rocket.animate(
        [
          { transform: `translateY(${window.innerHeight - y}px)`, opacity: 0.9 },
          { transform: "translateY(0)", opacity: 0.9 },
        ],
        { duration: 900, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
      ).onfinish = () => {
        rocket.remove();
        explode(x, y);
      };
    }

    // Om de 4 tot 9 seconden één vuurpijl, en niets als de tab niet zichtbaar is
    function schedule(delay) {
      setTimeout(() => {
        if (!document.hidden) launch();
        schedule(4000 + Math.random() * 5000);
      }, delay);
    }
    schedule(1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
