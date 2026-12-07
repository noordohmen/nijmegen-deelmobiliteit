const points = {
  talis: { kicker: "Woningcorporatie", title: "Talis", description: "Onderzoekt hoe deelmobiliteit kan aansluiten bij het nieuwe wonen aan de singel en bij een bereikbare, leefbare buurt.", tags: ["Wonen", "Leefbaarheid"] },
  gemeente: { kicker: "Publieke ruimte", title: "Gemeente Nijmegen", description: "Kijkt vanuit bereikbaarheid, openbare ruimte en de verbinding met het bredere mobiliteitsnetwerk van de stad.", tags: ["Stad", "Bereikbaarheid"] },
  bewoners: { kicker: "Dagelijks gebruik", title: "Bewoners", description: "Hun dagelijkse ritten, wensen en drempels bepalen of een gedeelde auto, fiets of ander vervoermiddel werkelijk past.", tags: ["Gebruik", "Toegankelijkheid"] },
  aanbieders: { kicker: "Mobiliteitsaanbod", title: "Deelauto-aanbieders", description: "Kunnen inzicht geven in kansrijke vormen van aanbod, een praktische locatie en de voorwaarden voor betrouwbaar gebruik.", tags: ["Aanbod", "Haalbaarheid"] },
  metterswane: { kicker: "Gebiedsontwikkeling", title: "Metterswane", description: "Een ontwikkeling in de directe stationsomgeving die het gesprek over wonen, voorzieningen en mobiliteit in het gebied versterkt.", tags: ["Gebied", "Samenhang"] },
  station: { kicker: "Mobiliteitsknooppunt", title: "Stationsgebied", description: "Trein, bus, fiets en lopen komen hier samen. De nabijheid maakt combineren en overstappen een belangrijk onderdeel van de verkenning.", tags: ["OV", "Overstappen"] }
};

const carPoints = {
  "greenwheels-station": { kicker: "Bestaande deelauto", title: "Greenwheels bij station Nijmegen", description: "Volgens Greenwheels staat bij station Nijmegen een deelauto. Exacte plek en beschikbaarheid kunnen veranderen; raadpleeg daarvoor de app van de aanbieder.", tags: ["Greenwheels", "Station", "Indicatief"] },
  "deelauto-oldenbarnevelt": { kicker: "Bestaande deelauto's", title: "Van Oldenbarneveltstraat", description: "De gemeente Nijmegen noemde al aanwezige deelauto's in de Van Oldenbarneveltstraat. De stip geeft de straat ongeveer aan, niet de exacte parkeerplekken.", tags: ["Straat", "Indicatief"] }
};
let carMode = false;
const carMarkers = [...document.querySelectorAll("[data-car-point]")];
const carLayer = document.querySelector(".car-points");
const mapLayer = document.querySelector(".map-points");
const toggleCarButton = document.querySelector("[data-car-toggle]");
const mapInstruction = document.querySelector("[data-map-instruction]");
const mapHome = document.querySelector(".map-home");
function setCarMode(next) {
  carMode = next;
  if (mapLayer) mapLayer.hidden = next;
  if (carLayer) carLayer.hidden = !next;
  mapHome?.classList.toggle("car-mode", next);
  toggleCarButton?.setAttribute("aria-pressed", String(next));
  if (toggleCarButton) toggleCarButton.textContent = next ? "Terug naar de kaart" : "Locaties deelauto’s";
  if (mapInstruction) mapInstruction.textContent = next ? "Klik op een deelautolocatie" : "Klik op een kaartpunt";
  panel?.classList.remove("is-open");
  mapHome?.classList.remove("panel-open");
  [...markers, ...carMarkers].forEach((marker) => {
    marker.classList.remove("is-active");
    marker.setAttribute("aria-pressed", "false");
  });
}
const panel = document.querySelector("[data-panel]");
const markers = [...document.querySelectorAll("[data-point]")];

function showPoint(id, { focusPanel = false, isCar = false } = {}) {
  const point = (isCar ? carPoints : points)[id];
  if (!point || !panel) return;
  panel.querySelector("[data-kicker]").textContent = point.kicker;
  panel.querySelector("[data-title]").textContent = point.title;
  panel.querySelector("[data-description]").textContent = point.description;
  panel.querySelector("[data-note]").textContent = isCar
    ? "De locaties zijn indicatief. Controleer de exacte parkeerplek en actuele beschikbaarheid altijd bij de aanbieder."
    : "De punten tonen thema’s en betrokkenen; ze zijn geen officiële locatieaanduidingen.";
  panel.querySelector("[data-tags]").replaceChildren(...point.tags.map((tag) => {
    const span = document.createElement("span");
    span.textContent = tag;
    return span;
  }));
  [...markers, ...carMarkers].forEach((marker) => {
    const active = (isCar ? marker.dataset.carPoint : marker.dataset.point) === id && (isCar ? !!marker.dataset.carPoint : !!marker.dataset.point);
    marker.classList.toggle("is-active", active);
    marker.setAttribute("aria-pressed", String(active));
  });
  panel.classList.add("is-open");
  mapHome?.classList.add("panel-open");
  if (focusPanel) panel.focus({ preventScroll: true });
}

markers.forEach((marker) => marker.addEventListener("click", () => showPoint(marker.dataset.point)));
carMarkers.forEach((marker) => marker.addEventListener("click", () => showPoint(marker.dataset.carPoint, { isCar: true })));
toggleCarButton?.addEventListener("click", () => setCarMode(!carMode));
document.querySelectorAll("[data-explore]").forEach((button) => button.addEventListener("click", () => {
  if (carMode) setCarMode(false);
  showPoint("talis");
  markers[0]?.focus({ preventScroll: true });
}));
document.querySelector("[data-close]")?.addEventListener("click", () => {
  panel?.classList.remove("is-open");
  mapHome?.classList.remove("panel-open");
});

const hashPoint = location.hash.match(/^#punt-(.+)$/)?.[1];
if (hashPoint && points[hashPoint]) requestAnimationFrame(() => showPoint(hashPoint, { focusPanel: true }));

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  nav?.classList.toggle("is-open", !isOpen);
  menuButton.querySelector(".sr-only").textContent = isOpen ? "Menu openen" : "Menu sluiten";
});
nav?.querySelectorAll("a, button").forEach((item) => item.addEventListener("click", () => {
  menuButton?.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
}));

const header = document.querySelector("[data-header]");
if (header && !document.body.classList.contains("home")) {
  const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}
