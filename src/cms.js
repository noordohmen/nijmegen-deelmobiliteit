import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";
import { collectAutomaticFields, currentPageSlug, EDITABLE_PAGES, setTextNodeValue } from "./cms-auto.js";

const CACHE_KEY = "deelmobiliteit-cms-content-v2";
let content = new Map();

window.siteCms = {
  get(key, fallback = "") {
    const value = content.get(key);
    return typeof value === "string" ? value : fallback;
  },
};

function ensureHeadingFullStops() {
  document.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((heading) => {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let node;
    let last;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.trim()) last = node;
    }
    if (last && !/[.!?…]$/.test(last.nodeValue.trimEnd())) {
      last.nodeValue = last.nodeValue.replace(/(\s*)$/, ".$1");
    }
  });
}

function fitSourcesHeadings() {
  document.querySelectorAll(".sources-heading-row .section-heading h2").forEach((heading) => {
    const width = heading.parentElement.clientWidth;
    if (!width) return;
    heading.style.transform = "";
    const range = document.createRange();
    range.selectNodeContents(heading);
    let low = 1;
    let high = Math.max(100, width);
    for (let i = 0; i < 16; i++) {
      const size = (low + high) / 2;
      heading.style.fontSize = size + "px";
      if (range.getBoundingClientRect().width > width) high = size;
      else low = size;
    }
    heading.style.fontSize = low + "px";
  });
}

const sourcesHeadingObserver = new ResizeObserver(fitSourcesHeadings);
document.querySelectorAll(".sources-heading-row .section-heading").forEach((element) => sourcesHeadingObserver.observe(element));
document.fonts.ready.then(fitSourcesHeadings);
window.addEventListener("site-cms-updated", fitSourcesHeadings);

function applyContent(rows) {
  content = new Map(rows.map((row) => [row.key, row.value]));

  document.querySelectorAll("[data-cms-key]").forEach((element) => {
    const value = content.get(element.dataset.cmsKey);
    if (typeof value !== "string") return;

    if (element.dataset.cmsAttr === "src") {
      const fallback = element.getAttribute("src");
      element.addEventListener("error", () => {
        if (fallback && element.getAttribute("src") !== fallback) element.setAttribute("src", fallback);
      }, { once: true });
      element.setAttribute("src", value);
      return;
    }

    element.textContent = value;
  });

  const slug = currentPageSlug();
  const page = EDITABLE_PAGES.find((item) => item.slug === slug);
  for (const field of collectAutomaticFields(document.body, slug, page?.label || slug)) {
    const value = content.get(field.key);
    if (typeof value !== "string") continue;
    if (field.attribute && field.element) field.element.setAttribute(field.attribute, value);
    else if (field.node) setTextNodeValue(field.node, value);
  }

  ensureHeadingFullStops();
  window.dispatchEvent(new CustomEvent("site-cms-updated"));
}

async function loadContent() {
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try { applyContent(JSON.parse(cached)); } catch { localStorage.removeItem(CACHE_KEY); }
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/site_content?select=key,value,content_type&_=${Date.now()}`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return;
    const rows = await response.json();
    localStorage.setItem(CACHE_KEY, JSON.stringify(rows));
    applyContent(rows);
  } catch {
    // De vaste HTML-inhoud blijft zichtbaar als Supabase tijdelijk niet bereikbaar is.
  }
}

ensureHeadingFullStops();
loadContent();

