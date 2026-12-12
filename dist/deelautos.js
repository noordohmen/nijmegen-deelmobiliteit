const providerDetails = {
  greenwheels: {
    kicker: "Commerciële aanbieder",
    name: "Greenwheels",
    description: "Auto’s met een vaste standplaats. In de aangeleverde momentopname staan in dit gebied brandstofauto’s; controleer het actuele aanbod bij Greenwheels.",
    tags: ["Vaste plek", "Rood op de kaart"],
    href: "./aanbieders.html#greenwheels"
  },
  mywheels: {
    kicker: "Commerciële aanbieder",
    name: "MyWheels",
    description: "Deelauto’s die je via de app reserveert. Auto’s kunnen een vaste parkeerplek hebben of binnen een zone worden teruggebracht.",
    tags: ["App", "Groen op de kaart"],
    href: "./aanbieders.html#mywheels"
  },
  snappcar: {
    kicker: "Auto’s van buurtbewoners",
    name: "SnappCar",
    description: "Particulieren bieden verschillende soorten auto’s aan. Het aanbod, de beschikbaarheid en de prijs veranderen regelmatig.",
    tags: ["Particulier", "Blauw op de kaart"],
    href: "./aanbieders.html#snappcar"
  },
  cooperative: {
    kicker: "Kans voor Bottendaal",
    name: "Coöperatie met je buren",
    description: "Buurtbewoners organiseren samen één of meer deelauto’s. Dit punt toont een mogelijke kans voor Bottendaal, geen bestaande standplaats.",
    tags: ["Samen", "Buurtinitiatief"],
    href: "./buurtcooperaties.html"
  }
};

const cmsText = (key, fallback) => window.siteCms?.get(key, fallback) ?? fallback;

const carPanel = document.querySelector("[data-car-panel]");
const carMarkers = [...document.querySelectorAll("[data-provider]")];

function showCarLocation(marker) {
  const provider = providerDetails[marker.dataset.provider];
  if (!provider || !carPanel) return;
  const prefix = `car_provider_${marker.dataset.provider}`;
  const providerName = cmsText(`${prefix}_name`, provider.name);
  carPanel.querySelector("[data-car-kicker]").textContent = cmsText(`${prefix}_kicker`, provider.kicker);
  carPanel.querySelector("[data-car-title]").textContent = marker.querySelector(".marker-label")?.textContent || marker.dataset.location;
  carPanel.querySelector("[data-car-description]").textContent = `${providerName}: ${cmsText(`${prefix}_description`, provider.description)}`;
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
