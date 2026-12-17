const points = {
  talis: { kicker: "Woningcorporatie", title: "Nieuwbouw", description: "Op deze locatie komen 140 nieuwbouwwoningen voor sociale huur.", tags: ["140 woningen", "Sociale huur"], href: "./informatie.html", linkLabel: "Lees meer over het project" },
  gemeente: { kicker: "", title: "Gemeente Nijmegen", description: "De Gemeente is ook op zoek naar een oplossing voor deelmobiliteit en een toenemende parkeerdruk.", tags: [], href: "./onderzoek.html", linkLabel: "Bekijk het onderzoek" },
  bewoners: { kicker: "", title: "Bewoners", description: "De wensen en behoeften van bewoners zijn meegenomen via stellingen en enquêtevragen.", tags: [], href: "./onderzoek.html#enquete-antwoorden", linkLabel: "Bekijk de enquêtevragen en antwoorden" },
  aanbieders: { kicker: "", title: "Deelmobiliteit vormen", description: "Bekijk welke commerciële, coöperatieve en particuliere vormen van deelmobiliteit mogelijk zijn.", tags: [], href: "./vormen.html", linkLabel: "Bekijk de vormen van deelmobiliteit" },
  metterswane: { kicker: "", title: "Metterswane", description: "Een grote ontwikkeling aan de overkant van de straat waar deelmobiliteit eveneens onderdeel is van het mobiliteitsconcept.", tags: [], href: "./onderzoek.html#metterswane", linkLabel: "Lees over Metterswane" }
};

// Add archive links only to citations that describe interviews or personal communication.
document.querySelectorAll(".source-citation[data-source]").forEach((citation) => {
  const source = citation.dataset.source || "";
  const label = citation.textContent || "";
  const isInterview = /interview|bewonersgesprek|persoonlijke communicatie|volledig(?:e)? (?:transcript|uitwerking)/i.test(source + " " + label);
  const isPublicDocument = /beleidsregels parkeren|lokaleregelgeving\.overheid\.nl/i.test(source) && !/interview|persoonlijke communicatie/i.test(label);
  if (!isInterview || isPublicDocument || citation.querySelector(".source-login-lock")) return;
  const isNijmegen = /van altena|gemeente nijmegen/i.test(label);
  const link = document.createElement("a");
  link.className = "source-login-lock";
  link.href = isNijmegen ? "./bronnen.html#gemeente-nijmegen" : "./bronnen.html";
  link.title = isNijmegen ? "Interview met Gemeente Nijmegen bekijken na inloggen" : "Transcript bekijken na inloggen";
  link.setAttribute("aria-label", link.title);
  link.textContent = "transcript";
  citation.append(" ", link);
});

const cmsText = (key, fallback) => window.siteCms?.get(key, fallback) ?? fallback;
const cmsPointText = (id, suffix, fallback) => {
  if (["talis", "gemeente", "bewoners", "aanbieders", "metterswane"].includes(id) && suffix === "kicker") return "";
  if (["talis", "gemeente", "bewoners", "aanbieders", "metterswane"].includes(id) && suffix.startsWith("tag_")) return "";
  if (["gemeente", "bewoners"].includes(id) && suffix === "description") return cmsText(`home_point_${id}_description_v2`, fallback);
  if (id !== "talis") return cmsText(`home_point_${id}_${suffix}`, fallback);
  const updated = window.siteCms?.get(`home_point_talis_v2_${suffix}`, null);
  return updated === null ? cmsText(`home_point_talis_${suffix}`, fallback) : updated;
};

const mapHome = document.querySelector(".map-home");
const panel = document.querySelector("[data-panel]");
const markers = [...document.querySelectorAll("[data-point]")];

function showPoint(id, { focusPanel = false } = {}) {
  const point = points[id];
  if (!point || !panel) return;
  const kicker = panel.querySelector("[data-kicker]");
  const title = panel.querySelector("[data-title]");
  const description = panel.querySelector("[data-description]");
  kicker.textContent = cmsPointText(id, "kicker", point.kicker);
  title.textContent = cmsPointText(id, "title", point.title);
  description.textContent = cmsPointText(id, "description", point.description);
  kicker.hidden = !kicker.textContent.trim();
  title.hidden = !title.textContent.trim();
  description.hidden = !description.textContent.trim();
  const panelLink = panel.querySelector(".panel-link");
  if (panelLink) {
    panelLink.href = point.href;
    panelLink.textContent = cmsText(`home_point_${id}_link`, point.linkLabel);
  }
  panel.querySelector("[data-note]").textContent = cmsText("home_map_note", "De punten tonen thema’s en betrokkenen; ze zijn geen officiële locatieaanduidingen.");
  panel.querySelector("[data-tags]").replaceChildren(...point.tags.map((tag, index) => {
    const value = cmsPointText(id, `tag_${index + 1}`, tag);
    const span = document.createElement("span");
    span.textContent = value;
    return span;
  }).filter((span) => span.textContent.trim()));
  markers.forEach((marker) => {
    const active = marker.dataset.point === id;
    marker.classList.toggle("is-active", active);
    marker.setAttribute("aria-pressed", String(active));
  });
  panel.classList.add("is-open");
  mapHome?.classList.add("panel-open");
  if (focusPanel) panel.focus({ preventScroll: true });
}

let panelCloseTimer;
const cancelPanelClose = () => window.clearTimeout(panelCloseTimer);
const closePanel = () => {
  panel?.classList.remove("is-open");
  mapHome?.classList.remove("panel-open");
};
const queuePanelClose = () => {
  cancelPanelClose();
  panelCloseTimer = window.setTimeout(closePanel, 180);
};

markers.forEach((marker) => {
  marker.addEventListener("mouseenter", () => {
    cancelPanelClose();
    showPoint(marker.dataset.point);
  });
  marker.addEventListener("focus", () => {
    cancelPanelClose();
    showPoint(marker.dataset.point);
  });
  marker.addEventListener("mouseleave", queuePanelClose);
  marker.addEventListener("blur", queuePanelClose);
});
panel?.addEventListener("mouseenter", cancelPanelClose);
panel?.addEventListener("mouseleave", queuePanelClose);
document.querySelectorAll("[data-explore]").forEach((button) => button.addEventListener("click", () => {
  mapHome?.classList.add("explore-mode");
  showPoint("talis");
  markers[0]?.focus({ preventScroll: true });
}));
document.querySelector("[data-close]")?.addEventListener("click", closePanel);

window.addEventListener("site-cms-updated", () => {
  const activePoint = markers.find((marker) => marker.classList.contains("is-active"))?.dataset.point;
  if (activePoint && panel?.classList.contains("is-open")) showPoint(activePoint);
});

const hashPoint = location.hash.match(/^#punt-(.+)$/)?.[1];
if (hashPoint && points[hashPoint]) requestAnimationFrame(() => {
  mapHome?.classList.add("explore-mode");
  showPoint(hashPoint, { focusPanel: true });
});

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

document.querySelectorAll("[data-comparison]").forEach((comparison) => {
  const range = comparison.querySelector("[data-comparison-range]");
  if (!range) return;
  const updateComparison = () => {
    const position = Number(range.value);
    comparison.style.setProperty("--comparison-position", `${position}%`);
    range.setAttribute("aria-valuetext", `${position}% huidige situatie, ${100 - position}% maquette`);
  };
  range.addEventListener("input", updateComparison);
  updateComparison();
});

// Kosteninformatie in de vergelijking, ook met toetsenbord en aanraking.
document.querySelectorAll(".cost-explanation-trigger").forEach((trigger) => {
  const panel = document.getElementById(trigger.getAttribute("popovertarget"));
  if (!panel || !("showPopover" in panel)) return;
  let pinned = false;
  let closeTimer;
  const place = () => {
    const rect = trigger.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - box.width - 12));
    const top = rect.bottom + box.height + 16 <= window.innerHeight
      ? rect.bottom + 8
      : Math.max(12, rect.top - box.height - 8);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  };
  const show = () => {
    clearTimeout(closeTimer);
    if (!panel.matches(":popover-open")) panel.showPopover();
    place();
  };
  const hide = () => {
    clearTimeout(closeTimer);
    pinned = false;
    if (panel.matches(":popover-open")) panel.hidePopover();
  };
  const scheduleClose = () => {
    clearTimeout(closeTimer);
    if (!pinned) closeTimer = setTimeout(() => {
      if (!panel.contains(document.activeElement)) hide();
    }, 180);
  };
  trigger.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") show();
  });
  trigger.addEventListener("pointerleave", scheduleClose);
  trigger.addEventListener("focus", show);
  trigger.addEventListener("blur", scheduleClose);
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    if (pinned) hide();
    else { pinned = true; show(); }
  });
  panel.addEventListener("pointerenter", () => clearTimeout(closeTimer));
  panel.addEventListener("pointerleave", scheduleClose);
  panel.addEventListener("focusout", () => {
    if (!pinned) scheduleClose();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!trigger.contains(event.target) && !panel.contains(event.target)) hide();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.matches(":popover-open")) {
      trigger.focus();
      hide();
    }
  });
  window.addEventListener("resize", hide);
  window.addEventListener("scroll", (event) => {
    if (!panel.contains(event.target)) hide();
  }, { passive: true, capture: true });
});
