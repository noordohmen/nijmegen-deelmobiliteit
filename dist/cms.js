import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";

const CACHE_KEY = "deelmobiliteit-cms-content-v1";

function applyContent(rows) {
  const content = new Map(rows.map((row) => [row.key, row.value]));

  document.querySelectorAll("[data-cms-key]").forEach((element) => {
    const value = content.get(element.dataset.cmsKey);
    if (typeof value !== "string" || value === "") return;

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
}

async function loadContent() {
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try { applyContent(JSON.parse(cached)); } catch { localStorage.removeItem(CACHE_KEY); }
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/site_content?select=key,value,content_type`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return;
    const rows = await response.json();
    localStorage.setItem(CACHE_KEY, JSON.stringify(rows));
    applyContent(rows);
  } catch {
    // De vaste HTML-inhoud blijft zichtbaar als Supabase tijdelijk niet bereikbaar is.
  }
}

loadContent();

