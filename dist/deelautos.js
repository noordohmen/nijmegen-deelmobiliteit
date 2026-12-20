const providerDetails = {
  greenwheels: {
    kicker: "Commerciële aanbieder",
    name: "Greenwheels",
    description: "Elektrische of benzine deelauto’s die je via een commerciële aanbieder huurt. Auto's hebben een vaste standplaats.",
    tags: [],
    href: "./aanbieders.html#greenwheels"
  },
  mywheels: {
    kicker: "Commerciële aanbieder",
    name: "MyWheels",
    description: "Elektrische deelauto’s die je via een commerciële aanbieder huurt. Auto’s kunnen een vaste parkeerplek hebben of binnen een zone worden teruggebracht.",
    tags: [],
    href: "./aanbieders.html#mywheels"
  },
  snappcar: {
    kicker: "Auto’s van buurtbewoners",
    name: "SnappCar",
    description: "Particulieren bieden verschillende soorten auto’s aan van verschillende prijsklassen. Het aanbod, de beschikbaarheid en de prijs veranderen regelmatig.",
    tags: [],
    href: "./aanbieders.html#snappcar"
  },
  cooperative: {
    kicker: "Kans voor Bottendaal",
    name: "Coöperatie met je buren",
    description: "Buurtbewoners organiseren samen één of meer deelauto’s. Dit punt toont een mogelijke kans voor Bottendaal, geen bestaande standplaats.",
    tags: [],
    href: "./buurtcooperaties.html"
  }
};

const cmsText = (key, fallback) => window.siteCms?.get(key, fallback) ?? fallback;

const carPanel = document.querySelector("[data-car-panel]");
const carMarkers = [...document.querySelectorAll("[data-provider]")];

const carMap = document.querySelector(".car-map");
const providerButtons = [...document.querySelectorAll("[data-provider-filter]")];
const filterStatus = document.querySelector("[data-filter-status]");
let selectedProvider = null;

function selectProvider(provider) {
  selectedProvider = provider;
  carMap?.classList.toggle("has-provider-filter", Boolean(provider));
  providerButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.providerFilter === provider));
  });
  carMarkers.forEach((marker) => {
    marker.classList.toggle("is-provider-selected", marker.dataset.provider === provider);
  });
  if (filterStatus) {
    filterStatus.textContent = provider
      ? `${providerDetails[provider].name} geselecteerd. Andere aanbieders worden grijs weergegeven.`
      : "Alle aanbieders worden in hun eigen kleur weergegeven.";
  }
}

providerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const provider = button.dataset.providerFilter;
    if (!providerDetails[provider]) return;
    selectProvider(selectedProvider === provider ? null : provider);
  });
});

function showCarLocation(marker) {
  const provider = providerDetails[marker.dataset.provider];
  if (!provider || !carPanel) return;
  const prefix = `car_provider_${marker.dataset.provider}`;
  const providerName = cmsText(`${prefix}_name`, provider.name);
  carPanel.querySelector("[data-car-kicker]").textContent = cmsText(`${prefix}_kicker`, provider.kicker);
  carPanel.querySelector("[data-car-title]").textContent = providerName;
  carPanel.querySelector("[data-car-description]").textContent = `${providerName}: ${cmsText(`${prefix}_description_v2`, provider.description)}`;
  carPanel.querySelector("[data-car-tags]").replaceChildren(...provider.tags.map((tag, index) => {
    const span = document.createElement("span");
    span.textContent = cmsText(`${prefix}_tag_${index + 1}`, tag);
    return span;
  }));
  const link = carPanel.querySelector("[data-car-link]");
  link.href = provider.href;
  const fallbackLink = provider.name === "Coöperatie met je buren" ? "Bekijk buurtcoöperaties" : `Meer over ${provider.name}`;
  link.textContent = cmsText(`${prefix}_link`, fallbackLink);
  carMarkers.forEach((item) => item.classList.toggle("is-active", item === marker));
  carPanel.classList.add("is-open");
  carPanel.focus({ preventScroll: true });
}

carMarkers.forEach((marker) => marker.addEventListener("click", () => showCarLocation(marker)));
document.querySelector("[data-car-close]")?.addEventListener("click", () => {
  carPanel?.classList.remove("is-open");
  carMarkers.forEach((marker) => marker.classList.remove("is-active"));
});

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  nav?.classList.toggle("is-open", !isOpen);
  menuButton.querySelector(".sr-only").textContent = isOpen ? "Menu openen" : "Menu sluiten";
});

const mapScroller = document.querySelector(".car-map-scroll");
const mapSlider = document.querySelector(".map-scroll-control input");
if (mapScroller && mapSlider) {
  const syncMapSlider = () => {
    const range = mapScroller.scrollWidth - mapScroller.clientWidth;
    mapSlider.value = range > 0 ? String(100 * mapScroller.scrollLeft / range) : "0";
  };
  mapSlider.addEventListener("input", () => {
    mapScroller.scrollLeft = Number(mapSlider.value) / 100 * (mapScroller.scrollWidth - mapScroller.clientWidth);
  });
  mapScroller.addEventListener("scroll", syncMapSlider, { passive:true });
  window.addEventListener("resize", syncMapSlider);
  syncMapSlider();
}
