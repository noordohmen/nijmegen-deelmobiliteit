export const EDITABLE_PAGES = [
  { slug: "index", url: "./index.html", label: "Homepage" },
  { slug: "informatie", url: "./informatie.html", label: "Het project" },
  { slug: "vormen", url: "./vormen.html", label: "Vormen van deelmobiliteit" },
  { slug: "aanbieders", url: "./aanbieders.html", label: "Commerciële deelauto’s" },
  { slug: "onderzoek", url: "./onderzoek.html", label: "Onderzoek en resultaten" },
  { slug: "advies", url: "./advies.html", label: "Advies" },
  { slug: "deelautos", url: "./deelautos.html", label: "Locaties deelauto’s" },
  { slug: "buurtcooperaties", url: "./buurtcooperaties.html", label: "Buurtcoöperaties" },
  { slug: "bronnen", url: "./bronnen.html", label: "Beveiligde bronnen" },
];

const IGNORED_SELECTOR = [
  "[data-cms-key]",
  "[data-cms-ignore]",
  "[data-auth-message]",
  "[data-content-message]",
  "[data-file-message]",
  "[data-archive-status]",
  "[data-user-label]",
  "script",
  "style",
  "noscript",
  "template",
].join(",");

const LABELS = {
  A: "Link",
  BUTTON: "Knop",
  FIGCAPTION: "Bijschrift",
  H1: "Hoofdtitel",
  H2: "Titel",
  H3: "Tussentitel",
  H4: "Tussentitel",
  LABEL: "Formulierlabel",
  LI: "Lijstregel",
  P: "Tekst",
  SMALL: "Subtitel",
  SPAN: "Label",
  STRONG: "Kerntekst",
  TD: "Tabeltekst",
  TH: "Tabelkop",
};

function hash(value) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(36);
}

function elementPath(element, root) {
  const parts = [];
  let current = element;
  while (current && current !== root) {
    const parent = current.parentElement;
    if (!parent) break;
    const index = Array.from(parent.children).indexOf(current);
    parts.push(`${current.tagName.toLowerCase()}-${index}`);
    current = parent;
  }
  return parts.reverse().join("_");
}

function textIndex(node) {
  return Array.from(node.parentNode.childNodes)
    .filter((child) => child.nodeType === Node.TEXT_NODE)
    .indexOf(node);
}

function cleanText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function fieldLabel(element, value) {
  const type = LABELS[element.tagName] || "Tekst";
  const summary = value.length > 72 ? `${value.slice(0, 69)}…` : value;
  const section = element.closest("section, main, header, footer");
  const heading = section?.querySelector("h1, h2, h3")?.textContent?.replace(/\s+/g, " ").trim();
  return `${type}${heading ? ` · ${heading.slice(0, 48)}${heading.length > 48 ? "…" : ""}` : ""}: ${summary}`;
}

export function currentPageSlug(pathname = window.location.pathname) {
  const file = pathname.split("/").pop() || "index.html";
  return file.replace(/\.html$/i, "") || "index";
}

export function collectAutomaticFields(root, slug, pageLabel = slug) {
  if (!root) return [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const fields = [];
  let node = walker.nextNode();

  while (node) {
    const element = node.parentElement;
    const value = cleanText(node.nodeValue || "");
    const ignored = !element || !value || element.closest(IGNORED_SELECTOR);

    if (!ignored) {
      const path = `${elementPath(element, root)}_text-${textIndex(node)}`;
      fields.push({
        key: `auto_${slug}_${hash(path)}`,
        page: `${pageLabel} · Overige teksten`,
        label: fieldLabel(element, value),
        value,
        content_type: value.length > 90 ? "textarea" : "text",
        sort_order: 5000 + fields.length,
        node,
      });
    }

    node = walker.nextNode();
  }

  for (const element of root.querySelectorAll("[data-source]")) {
    if (element.closest("[data-cms-ignore]")) continue;
    const value = cleanText(element.getAttribute("data-source") || "");
    if (!value) continue;
    const path = `${elementPath(element, root)}_attribute-data-source`;
    fields.push({
      key: `auto_${slug}_${hash(path)}`,
      page: `${pageLabel} · Bronvermeldingen`,
      label: `Broninformatie: ${value.length > 72 ? `${value.slice(0, 69)}…` : value}`,
      value,
      content_type: "textarea",
      sort_order: 6000 + fields.length,
      element,
      attribute: "data-source",
    });
  }

  return fields;
}

export function setTextNodeValue(node, value) {
  const original = node.nodeValue || "";
  const leading = original.match(/^\s*/)?.[0] || "";
  const trailing = original.match(/\s*$/)?.[0] || "";
  node.nodeValue = `${leading}${value}${trailing}`;
}
