import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";
import { DEFAULT_CMS_FIELDS } from "./cms-fields.js";
import { collectAutomaticFields, EDITABLE_PAGES } from "./cms-auto.js";

const SESSION_KEY = "deelmobiliteit-admin-session-v1";
const ALLOWED_EMAILS = new Set(["n.dohmen@student.han.nl", "fi.heijneman@student.han.nl"]);
const HIDDEN_LEGACY_CONTENT_KEYS = new Set(["types_next_title", "types_next_body"]);
const loginView = document.querySelector("[data-login-view]");
const dashboard = document.querySelector("[data-dashboard]");
const authForm = document.querySelector("[data-auth-form]");
const authToggle = document.querySelector("[data-auth-toggle]");
const authMessage = document.querySelector("[data-auth-message]");
const contentForm = document.querySelector("[data-content-form]");
const contentGroups = document.querySelector("[data-content-groups]");
const contentMessage = document.querySelector("[data-content-message]");
const fileForm = document.querySelector("[data-file-form]");
const fileMessage = document.querySelector("[data-file-message]");
const fileList = document.querySelector("[data-file-list]");
const signOutButton = document.querySelector("[data-sign-out]");
let authMode = "login";
let session = readSession();
let contentRows = [];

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
  const defaults = allDefaults.map((field) => remoteByKey.get(field.key) || { ...field, is_default: true });
  const defaultKeys = new Set(allDefaults.map((field) => field.key));
  const extraRemoteRows = remoteRows.filter((row) => !defaultKeys.has(row.key) && !HIDDEN_LEGACY_CONTENT_KEYS.has(row.key));
  contentRows = [...defaults, ...extraRemoteRows].sort((a, b) => a.page.localeCompare(b.page, "nl") || (a.sort_order || 0) - (b.sort_order || 0));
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
  const pages = [...new Set(contentRows.map((row) => row.page))];
  for (const page of pages) {
    const section = document.createElement("section");
    section.className = "content-group";
    const heading = document.createElement("h3");
    heading.textContent = page;
    const grid = document.createElement("div");
    grid.className = "content-grid";
    for (const row of contentRows.filter((item) => item.page === page)) grid.append(createContentField(row));
    section.append(heading, grid);
    contentGroups.append(section);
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

