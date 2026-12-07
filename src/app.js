const points = {
  talis: {
    kicker: "Woningcorporatie",
    title: "Talis",
    description: "Onderzoekt hoe deelmobiliteit kan aansluiten bij het nieuwe wonen aan de singel en bij een bereikbare, leefbare buurt.",
    tags: ["Wonen", "Leefbaarheid"]
  },
  gemeente: {
    kicker: "Publieke ruimte",
    title: "Gemeente Nijmegen",
    description: "Kijkt vanuit bereikbaarheid, openbare ruimte en de verbinding met het bredere mobiliteitsnetwerk van de stad.",
    tags: ["Stad", "Bereikbaarheid"]
  },
  bewoners: {
    kicker: "Dagelijks gebruik",
    title: "Bewoners",
    description: "Hun dagelijkse ritten, wensen en drempels bepalen of een gedeelde auto, fiets of ander vervoermiddel werkelijk past.",
    tags: ["Gebruik", "Toegankelijkheid"]
  },
  aanbieders: {
    kicker: "Mobiliteitsaanbod",
    title: "Deelauto-aanbieders",
    description: "Kunnen inzicht geven in kansrijke vormen van aanbod, een praktische locatie en de voorwaarden voor betrouwbaar gebruik.",
    tags: ["Aanbod", "Haalbaarheid"]
  },
  metterswane: {
    kicker: "Gebiedsontwikkeling",
    title: "Metterswane",
    description: "Een ontwikkeling in de directe stationsomgeving die het gesprek over wonen, voorzieningen en mobiliteit in het gebied versterkt.",
    tags: ["Gebied", "Samenhang"]
  },
  station: {
    kicker: "Mobiliteitsknooppunt",
    title: "Stationsgebied",
    description: "Trein, bus, fiets en lopen komen hier samen. De nabijheid maakt combineren en overstappen een belangrijk onderdeel van de verkenning.",
    tags: ["OV", "Overstappen"]
  }
};

const panel = document.querySelector("[data-panel]");
const title = panel.querySelector("[data-title]");
const kicker = panel.querySelector("[data-kicker]");
const description = panel.querySelector("[data-description]");
const tags = panel.querySelector("[data-tags]");
const markers = [...document.querySelectorAll("[data-point]")];

function showPoint(id, { scroll = false } = {}) {
  const point = points[id];
  if (!point) return;
  kicker.textContent = point.kicker;
  title.textContent = point.title;
  description.textContent = point.description;
  tags.replaceChildren(...point.tags.map((tag) => {
    const span = document.createElement("span");
    span.textContent = tag;
    return span;
  }));
  markers.forEach((marker) => {
    const active = marker.dataset.point === id;
    marker.classList.toggle("is-active", active);
    marker.setAttribute("aria-pressed", String(active));
  });
  panel.classList.add("is-open");
  if (scroll) {
    document.querySelector("#verkenning").scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => panel.focus?.(), 450);
  }
}

markers.forEach((marker) => marker.addEventListener("click", () => showPoint(marker.dataset.point)));
document.querySelector("[data-close]").addEventListener("click", () => panel.classList.remove("is-open"));
document.querySelector("[data-explore]").addEventListener("click", () => {
  showPoint("talis");
  markers[0].focus({ preventScroll: true });
});
document.querySelectorAll("[data-open-point]").forEach((button) => {
  button.addEventListener("click", () => showPoint(button.dataset.openPoint, { scroll: true }));
});

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  nav.classList.toggle("is-open", !isOpen);
  menuButton.querySelector(".sr-only").textContent = isOpen ? "Menu openen" : "Menu sluiten";
});
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  menuButton.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
}));

const header = document.querySelector("[data-header]");
const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("reduce-motion");
}
