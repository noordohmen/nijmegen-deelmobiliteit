import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";
import { DEFAULT_CMS_FIELDS } from "./cms-fields.js";
import { collectAutomaticFields, EDITABLE_PAGES } from "./cms-auto.js";

const SESSION_KEY = "deelmobiliteit-admin-session-v1";
const ALLOWED_EMAILS = new Set(["n.dohmen@student.han.nl", "fi.heijneman@student.han.nl"]);
const HIDDEN_LEGACY_CONTENT_KEYS = new Set(["types_next_title", "types_next_body", "project_challenge_point_1", "project_challenge_point_2", "project_challenge_point_3", "project_challenge_point_4", "project_challenge_point_5", "project_area_title", "project_area_body", "research_hero_title", "research_hero_intro", "research_method_title", "research_method_intro", "research_method_desk", "research_method_residents", "research_method_survey", "research_insights_title", "research_insight_1", "research_insight_2", "research_insight_3", "research_insight_4", "research_insight_5", "research_insight_6", "research_metterswane_title", "research_metterswane_body", "research_status_interviews_value", "research_status_interviews_label", "research_status_homes_value", "research_status_homes_label", "research_status_answers_value", "research_status_answers_label", "research_status_statements_value", "research_status_statements_label"]);
const loginView = document.querySelector("[data-login-view]");
const dashboard = document.querySelector("[data-dashboard]");
const authForm = document.querySelector("[data-auth-form]");
const authToggle = document.querySelector("[data-auth-toggle]");
const authMessage = document.querySelector("[data-auth-message]");
const contentForm = document.querySelector("[data-content-form]");
const contentGroups = document.querySelector("[data-content-groups]");
const contentMessage = document.querySelector("[data-content-message]");
const contentPageTitle = document.querySelector("[data-current-page-title]");
const contentPageNote = document.querySelector("[data-current-page-note]");
const pageTabs = document.querySelector("[data-page-tabs]");
const fileForm = document.querySelector("[data-file-form]");
const fileMessage = document.querySelector("[data-file-message]");
const fileList = document.querySelector("[data-file-list]");
const fileManager = document.querySelector("[data-file-manager]");
const signOutButton = document.querySelector("[data-sign-out]");
let authMode = "login";
let session = readSession();
let contentRows = [];
let activeEditorPage = "homepage";

const EDITOR_PAGES = [
  { id: "homepage", label: "Homepage", color: "#009eac", note: "Hoofdbeeld, introductie, kaartpunten en meldingen op de homepage." },
  { id: "project", label: "Het project", color: "#0072b2", note: "Aanleiding, locatie, huidige en toekomstige situatie, doel en stakeholders." },
  { id: "vormen", label: "Vormen", color: "#f4c83d", ink: "#3b2b00", note: "Hoofdvormen van deelmobiliteit, andere vormen en randvoorwaarden." },
  { id: "aanbieders", label: "Commerciële deelauto’s", color: "#20a653", note: "Greenwheels, MyWheels, SnappCar en de toelichting op commerciële aanbieders." },
  { id: "onderzoek", label: "Onderzoek", color: "#ec6aa5", ink: "#42152a", note: "Methode, interviews, bewonerservaringen, enquête en tussenstand." },
  { id: "advies", label: "Advies", color: "#f18a31", ink: "#3d1c00", note: "Vergelijking, voorkeursrichting, risico’s, vervolgstappen en conclusie." },
  { id: "locaties", label: "Locaties deelauto’s", color: "#0785c1", note: "Teksten bij de deelautolocaties en aanbieders op de kaart." },
  { id: "cooperaties", label: "Buurtcoöperaties", color: "#f2a900", ink: "#3a2800", note: "Uitleg en voorbeelden van coöperaties met je buren." },
  { id: "bronnen", label: "Beveiligde bronnen", color: "#7157a8", note: "Inlogteksten, archiefteksten en benamingen van de transcripten." },
  { id: "bestanden", label: "Bestanden", color: "#53666b", note: "Openbare bestanden en afbeeldingen uploaden." },
];

function editorPageFor(row) {
  const page = row.page || "";
  if (page.startsWith("Homepage")) return "homepage";
  if (page.startsWith("Het project") || page.startsWith("Meer informatie") || page.startsWith("Nu / Straks")) return "project";
  if (page.startsWith("Beveiligde bronnen")) return "bronnen";
  if (page.startsWith("Locaties deelauto’s") || row.key.startsWith("car_provider_")) return "locaties";
  if (page.startsWith("Buurtcoöperaties")) return "cooperaties";
  if (page.startsWith("Commerciële deelauto’s") || page.startsWith("Vormen · Aanbieders") || /^(types_(greenwheels|mywheels|snappcar)|providers_)/.test(row.key)) return "aanbieders";
  if (page.startsWith("Vormen")) return "vormen";
  if (page.startsWith("Onderzoek")) return "onderzoek";
  if (page.startsWith("Advies")) return "advies";
  return "homepage";
}

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
}

function saveSession(value) {
  session = value;
  if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
  else localStorage.removeItem(SESSION_KEY);
}

async function refreshSessionIfNeeded() {
  if (!session?.refresh_token) return;

  const expiresAt = Number(session.expires_at || 0) * 1000;
  if (expiresAt && expiresAt - Date.now() > 60_000) return;

  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });

  if (!response.ok) {
    saveSession(null);
    throw new Error("Je sessie is verlopen. Log opnieuw in.");
  }

  saveSession(await response.json());
}

async function api(path, options = {}, useAuth = false) {
  if (useAuth) await refreshSessionIfNeeded();

  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, ...(options.headers || {}) };
  if (useAuth && session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  const response = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers });
  if (!response.ok) {
    let message = `Er ging iets mis (${response.status}).`;
    try { const body = await response.json(); message = body.msg || body.message || body.error_description || body.error || message; } catch {}
    throw new Error(message);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function setAuthMode(mode) {
  authMode = mode;
  const register = mode === "register";
  document.querySelector("[data-auth-kicker]").textContent = register ? "Eerste toegang" : "Inloggen";
  document.querySelector("[data-auth-title]").textContent = register ? "Account aanmaken" : "Welkom terug";
  document.querySelector("[data-auth-submit]").textContent = register ? "Account aanmaken" : "Inloggen";
  authToggle.textContent = register ? "Al een account? Inloggen" : "Eerste keer? Account aanmaken";
  authForm.password.autocomplete = register ? "new-password" : "current-password";
  setMessage(authMessage, "");
}

async function authenticate(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!ALLOWED_EMAILS.has(normalizedEmail)) throw new Error("Dit e-mailadres heeft geen toegang tot het beheer.");
  const path = authMode === "register" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
  return api(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: normalizedEmail, password }),
  });
}

function showLogin() {
  loginView.hidden = false;
  dashboard.hidden = true;
  signOutButton.hidden = true;
}

async function showDashboard() {
  const email = session?.user?.email?.toLowerCase();
  if (!email || !ALLOWED_EMAILS.has(email)) {
    saveSession(null);
    showLogin();
    return;
  }
  loginView.hidden = true;
  dashboard.hidden = false;
  signOutButton.hidden = false;
  document.querySelector("[data-user-label]").textContent = `Ingelogd als ${email}`;
  await Promise.all([loadContent(), loadFiles()]);
}

async function loadContent() {
  const [remoteRows, automaticFields] = await Promise.all([
    api("/rest/v1/site_content?select=*&order=page.asc,sort_order.asc", {}, true),
    loadAutomaticFields(),
  ]);
  const remoteByKey = new Map(remoteRows.map((row) => [row.key, row]));
  const allDefaults = [...DEFAULT_CMS_FIELDS, ...automaticFields];
  const defaults = allDefaults.map((field) => {
    const remote = remoteByKey.get(field.key);
    if (!remote) return { ...field, is_default: true };
    // Keep the saved value, but always use the current page grouping and clear label.
    return { ...field, ...remote, page: field.page, label: field.label, content_type: field.content_type, sort_order: field.sort_order };
  });
  const defaultKeys = new Set(allDefaults.map((field) => field.key));
  const extraRemoteRows = remoteRows.filter((row) => !defaultKeys.has(row.key) && !HIDDEN_LEGACY_CONTENT_KEYS.has(row.key));
  contentRows = [...defaults, ...extraRemoteRows].sort((a, b) => a.page.localeCompare(b.page, "nl") || (a.sort_order || 0) - (b.sort_order || 0));
  renderPageTabs();
  renderContent();
}

async function loadAutomaticFields() {
  const groups = await Promise.all(EDITABLE_PAGES.map(async (page) => {
    const response = await fetch(page.url, { cache: "no-store" });
    if (!response.ok) return [];
    const html = await response.text();
    const documentCopy = new DOMParser().parseFromString(html, "text/html");
    return collectAutomaticFields(documentCopy.body, page.slug, page.label).map(({ node, element, attribute, ...field }) => field);
  }));
  return groups.flat();
}

function renderContent() {
  contentGroups.replaceChildren();
  const selectedPage = EDITOR_PAGES.find((page) => page.id === activeEditorPage) || EDITOR_PAGES[0];
  const isFiles = selectedPage.id === "bestanden";
  contentForm.hidden = isFiles;
  fileManager.hidden = !isFiles;
  if (isFiles) return;
  contentForm.style.setProperty("--current-page-color", selectedPage.color);
  contentPageTitle.textContent = selectedPage.label;
  contentPageNote.textContent = selectedPage.note;
  const selectedRows = contentRows.filter((row) => editorPageFor(row) === selectedPage.id);
  const pages = [...new Set(selectedRows.map((row) => row.page))];
  for (const page of pages) {
    const section = document.createElement("section");
    section.className = "content-group";
    const heading = document.createElement("h3");
    heading.textContent = page;
    const grid = document.createElement("div");
    grid.className = "content-grid";
    for (const row of selectedRows.filter((item) => item.page === page)) grid.append(createContentField(row));
    section.append(heading, grid);
    contentGroups.append(section);
  }
}

function renderPageTabs() {
  pageTabs.replaceChildren();
  for (const page of EDITOR_PAGES) {
    const button = document.createElement("button");
    button.className = "page-tab";
    button.type = "button";
    button.setAttribute("role", "tab");
    button.dataset.pageId = page.id;
    button.style.setProperty("--page-color", page.color);
    button.style.setProperty("--page-ink", page.ink || "#fff");
    const label = document.createElement("span");
    label.textContent = page.label;
    const count = document.createElement("span");
    count.className = "page-tab-count";
    count.textContent = page.id === "bestanden" ? "" : contentRows.filter((row) => editorPageFor(row) === page.id).length;
    if (!count.textContent) count.hidden = true;
    button.append(label, count);
    button.classList.toggle("is-active", page.id === activeEditorPage);
    button.setAttribute("aria-selected", page.id === activeEditorPage ? "true" : "false");
    button.addEventListener("click", () => {
      activeEditorPage = page.id;
      setMessage(contentMessage, "");
      renderPageTabs();
      renderContent();
      document.querySelector(page.id === "bestanden" ? "[data-file-manager]" : "[data-content-form]")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    pageTabs.append(button);
  }
}

function createContentField(row) {
  const wrapper = document.createElement("label");
  wrapper.className = "content-field";
  wrapper.dataset.key = row.key;
  const title = document.createElement("span");
  title.textContent = row.label;
  const hint = document.createElement("small");
  hint.textContent = row.content_type === "image" ? "Afbeelding vervangen" : "Tekst op de website";
  let input;
  if (row.content_type === "textarea") {
    input = document.createElement("textarea");
    input.value = row.value;
  } else if (row.content_type === "image") {
    input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.dataset.currentValue = row.value;
    const preview = document.createElement("img");
    preview.className = "image-preview";
    preview.src = row.value;
    preview.alt = "Huidige afbeelding";
    wrapper.append(title, hint, input, preview);
    return wrapper;
  } else {
    input = document.createElement("input");
    input.type = "text";
    input.value = row.value;
  }
  wrapper.append(title, hint, input);
  return wrapper;
}

async function uploadFile(file, folder = "bestanden") {
  const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "bestand";
  const path = `${folder}/${Date.now()}-${safeName}`;
  await api(`/storage/v1/object/site-assets/${encodeURIComponent(path).replace(/%2F/g, "/")}`, {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" },
    body: file,
  }, true);
  return { path, url: `${SUPABASE_URL}/storage/v1/object/public/site-assets/${path}` };
}

async function saveContent(event) {
  event.preventDefault();
  const button = contentForm.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(contentMessage, "Wijzigingen worden opgeslagen…");
  try {
    for (const row of contentRows) {
      const wrapper = contentGroups.querySelector(`[data-key="${CSS.escape(row.key)}"]`);
      if (!wrapper) continue;
      const input = wrapper.querySelector("input, textarea");
      let value = row.value;
      if (row.content_type === "image") {
        if (!input.files[0]) continue;
        value = (await uploadFile(input.files[0], "afbeeldingen")).url;
      } else {
        value = input.value.trim();
      }
      if (value === row.value) continue;
      await api("/rest/v1/site_content?on_conflict=key", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ key: row.key, page: row.page, label: row.label, value, content_type: row.content_type, sort_order: row.sort_order || 0, updated_at: new Date().toISOString(), updated_by: session.user.email }),
      }, true);
      row.value = value;
    }
    localStorage.removeItem("deelmobiliteit-cms-content-v1");
    await loadContent();
    setMessage(contentMessage, "De wijzigingen zijn opgeslagen en worden op de website getoond.");
  } catch (error) {
    setMessage(contentMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function loadFiles() {
  const files = await api("/rest/v1/site_files?select=*&order=created_at.desc", {}, true);
  fileList.replaceChildren();
  if (!files.length) {
    const empty = document.createElement("p");
    empty.textContent = "Er zijn nog geen bestanden geüpload.";
    fileList.append(empty);
    return;
  }
  for (const file of files) {
    const item = document.createElement("div");
    item.className = "file-item";
    const link = document.createElement("a");
    link.href = file.public_url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = file.name;
    const meta = document.createElement("span");
    meta.textContent = `${Math.max(1, Math.round((file.size_bytes || 0) / 1024))} kB`;
    item.append(link, meta);
    fileList.append(item);
  }
}

async function addFile(event) {
  event.preventDefault();
  const file = fileForm.file.files[0];
  if (!file) return;
  const button = fileForm.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(fileMessage, "Bestand wordt geüpload…");
  try {
    const uploaded = await uploadFile(file);
    await api("/rest/v1/site_files", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ name: file.name, storage_path: uploaded.path, public_url: uploaded.url, mime_type: file.type, size_bytes: file.size, created_by: session.user.email }),
    }, true);
    fileForm.reset();
    await loadFiles();
    setMessage(fileMessage, "Het bestand is geüpload.");
  } catch (error) {
    setMessage(fileMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
}

authToggle.addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = authForm.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(authMessage, authMode === "register" ? "Account wordt aangemaakt…" : "Bezig met inloggen…");
  try {
    const result = await authenticate(authForm.email.value, authForm.password.value);
    if (!result.access_token) throw new Error("Het account is aangemaakt. Log nu in met hetzelfde wachtwoord.");
    saveSession(result);
    authForm.reset();
    await showDashboard();
  } catch (error) {
    setMessage(authMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
});
contentForm.addEventListener("submit", saveContent);
fileForm.addEventListener("submit", addFile);
signOutButton.addEventListener("click", async () => {
  try { await api("/auth/v1/logout", { method: "POST" }, true); } catch {}
  saveSession(null);
  showLogin();
});

if (session?.access_token && ALLOWED_EMAILS.has(session.user?.email?.toLowerCase())) showDashboard().catch(() => { saveSession(null); showLogin(); });
else showLogin();

