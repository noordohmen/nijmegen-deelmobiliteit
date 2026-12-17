import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config.js";
import { renderDocx } from "./docx-viewer.js";

const SESSION_KEY = "deelmobiliteit-admin-session-v1";
const BUCKET = "transcripten";
const ALLOWED_EMAILS = new Set(["n.dohmen@student.han.nl", "fi.heijneman@student.han.nl"]);
const TRANSCRIPTS = [
  { path: "V2 uitwerking bewoners.docx", title: "Bewoners Iewan en Kastanjehof", meta: "M. J. & T. S. · 2 december 2026", type: "Uitwerking bewonersgesprek" },
  { path: "V2 transcript woonin.docx", title: "Woonin", meta: "M. Greuters & K. Koot · 26 november 2026", type: "Volledig transcript" },
  { path: "V2 transcript Kim Talis.docx", title: "Talis", meta: "K. Kerckhoffs · 30 november 2026", type: "Volledig transcript" },
  { path: "V2 transcript greenwheels.docx", title: "Greenwheels", meta: "F. Koolen · 3 december 2026", type: "Volledig transcript" },
  { path: "V2 transcript Gerard Bult.docx", title: "Kondor Wessels Projecten", meta: "G. Bult · 16 november 2026", type: "Volledig transcript" },
  { path: "V2 transcript gemeente Utrecht (1).docx", title: "Gemeente Utrecht", meta: "P. Dorrestein · 15 oktober 2026", type: "Volledig transcript" },
  { path: "V2 transcript Gemeente Nijmegen.docx", title: "Gemeente Nijmegen", meta: "S. van Altena · 14 oktober 2026", type: "Volledig transcript" },
  { path: "V2 transcript Deelmobiliteit Nederland.docx", title: "Deelmobiliteit Nederland", meta: "H.-P. van Westing · 18 november 2026", type: "Volledig transcript" },
  { path: "V2 Keypoint.docx", title: "KeyPoint", meta: "F. de Haan & L. Kuiper · 2 november 2026", type: "Volledig transcript" },
  { path: "V2 transcript Mywheels (1).docx", title: "MyWheels", meta: "T. Bontje · 9 december 2026", type: "Volledig transcript" },
  { path: "V2 Transcript Overleg 10 december.docx", title: "Projectoverleg", meta: "10 december 2026", type: "Volledig transcript" },
];

const cmsText = (key, fallback) => window.siteCms?.get(key, fallback) ?? fallback;

const loginView = document.querySelector("[data-login-view]");
const archive = document.querySelector("[data-archive]");
const authForm = document.querySelector("[data-auth-form]");
const authToggle = document.querySelector("[data-auth-toggle]");
const authMessage = document.querySelector("[data-auth-message]");
const signOutButton = document.querySelector("[data-sign-out]");
const transcriptList = document.querySelector("[data-transcript-list]");
const archiveStatus = document.querySelector("[data-archive-status]");
const transcriptModal = document.querySelector("[data-transcript-modal]");
const transcriptModalTitle = document.querySelector("[data-transcript-modal-title]");
const transcriptModalMeta = document.querySelector("[data-transcript-modal-meta]");
const transcriptDocument = document.querySelector("[data-transcript-document]");
const transcriptLoading = document.querySelector("[data-transcript-loading]");
const transcriptError = document.querySelector("[data-transcript-error]");
let authMode = "login";
let session = readSession();
let lastFocusedElement = null;

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
}

function saveSession(value) {
  session = value;
  if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value));
  else localStorage.removeItem(SESSION_KEY);
}

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

async function refreshSessionIfNeeded() {
  if (!session?.refresh_token) return;
  const expiresAt = Number(session.expires_at || 0) * 1000;
  if (expiresAt && expiresAt - Date.now() > 60_000) return;
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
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
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function authenticate(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!ALLOWED_EMAILS.has(normalizedEmail)) throw new Error("Dit e-mailadres heeft geen toegang tot de transcripten.");
  const path = authMode === "register" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password";
  return api(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: normalizedEmail, password }),
  });
}

function setAuthMode(mode) {
  authMode = mode;
  const register = mode === "register";
  const prefix = register ? "sources_auth_register" : "sources_auth_login";
  document.querySelector("[data-auth-kicker]").textContent = cmsText(`${prefix}_kicker`, register ? "Eerste toegang" : "Inloggen");
  document.querySelector("[data-auth-title]").textContent = cmsText(`${prefix}_title`, register ? "Account aanmaken" : "Toegang tot de bronnen");
  document.querySelector("[data-auth-submit]").textContent = cmsText(`${prefix}_submit`, register ? "Account aanmaken" : "Inloggen");
  authToggle.textContent = cmsText(`${prefix}_toggle`, register ? "Al een account? Inloggen" : "Eerste keer? Account aanmaken");
  authForm.password.autocomplete = register ? "new-password" : "current-password";
  setMessage(authMessage, "");
}

function showLogin() {
  loginView.hidden = false;
  archive.hidden = true;
  signOutButton.hidden = true;
}

function renderTranscripts() {
  transcriptList.replaceChildren();
  for (const [index, transcript] of TRANSCRIPTS.entries()) {
    const prefix = `sources_transcript_${index + 1}`;
    const article = document.createElement("article");
    article.className = "transcript-card";
    if (transcript.title === "Gemeente Nijmegen") article.id = "gemeente-nijmegen";
    const copy = document.createElement("div");
    const type = document.createElement("span");
    type.textContent = cmsText(`${prefix}_type`, transcript.type);
    const title = document.createElement("h2");
    title.textContent = cmsText(`${prefix}_title`, transcript.title);
    const meta = document.createElement("p");
    meta.textContent = cmsText(`${prefix}_meta`, transcript.meta);
    const button = document.createElement("button");
    button.className = "open-button";
    button.type = "button";
    button.textContent = cmsText("sources_transcript_open", "Open transcript");
    button.addEventListener("click", () => openTranscript(transcript, button));
    copy.append(type, title, meta);
    article.append(copy, button);
    transcriptList.append(article);
  }
}

async function showArchive() {
  const email = session?.user?.email?.toLowerCase();
  if (!email || !ALLOWED_EMAILS.has(email)) {
    saveSession(null);
    showLogin();
    return;
  }
  await refreshSessionIfNeeded();
  loginView.hidden = true;
  archive.hidden = false;
  signOutButton.hidden = false;
  document.querySelector("[data-user-label]").textContent = `Ingelogd als ${email}`;
  renderTranscripts();
  if (location.hash === "#gemeente-nijmegen") document.getElementById("gemeente-nijmegen")?.scrollIntoView();
}

async function openTranscript(transcript, button) {
  button.disabled = true;
  button.textContent = "Document openen…";
  setMessage(archiveStatus, "");
  openTranscriptModal(transcript, button);
  try {
    const path = encodeURIComponent(transcript.path).replace(/%2F/g, "/");
    const result = await api(`/storage/v1/object/sign/${BUCKET}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 120 }),
    }, true);
    const signedPath = result?.signedURL || result?.signedUrl;
    if (!signedPath) throw new Error("De beveiligde link kon niet worden gemaakt.");
    const url = signedPath.startsWith("http") ? signedPath : `${SUPABASE_URL}/storage/v1${signedPath}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Het transcript kon niet worden opgehaald.");
    await renderDocx(await response.arrayBuffer(), transcriptDocument);
    transcriptLoading.hidden = true;
    transcriptDocument.hidden = false;
    setMessage(archiveStatus, "Het transcript is geopend in de beveiligde documentlezer.");
  } catch (error) {
    const message = error.message === "Object not found" ? "Dit transcript is nog niet geüpload." : error.message;
    transcriptLoading.hidden = true;
    transcriptError.hidden = false;
    transcriptError.textContent = message;
    setMessage(archiveStatus, message, true);
  } finally {
    button.disabled = false;
    button.textContent = cmsText("sources_transcript_open", "Open transcript");
  }
}

function openTranscriptModal(transcript, trigger) {
  lastFocusedElement = trigger;
  transcriptModalTitle.textContent = transcript.title;
  transcriptModalMeta.textContent = `${transcript.type} · ${transcript.meta}`;
  transcriptDocument.replaceChildren();
  transcriptDocument.hidden = true;
  transcriptError.hidden = true;
  transcriptError.textContent = "";
  transcriptLoading.hidden = false;
  transcriptModal.hidden = false;
  document.body.classList.add("has-open-transcript");
  transcriptModal.querySelector("[data-transcript-close]").focus();
}

function closeTranscriptModal() {
  transcriptModal.hidden = true;
  document.body.classList.remove("has-open-transcript");
  transcriptDocument.replaceChildren();
  lastFocusedElement?.focus();
  lastFocusedElement = null;
}

for (const closeButton of document.querySelectorAll("[data-transcript-close]")) {
  closeButton.addEventListener("click", closeTranscriptModal);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !transcriptModal.hidden) closeTranscriptModal();
});

authToggle.addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = authForm.querySelector("button[type=submit]");
  button.disabled = true;
  setMessage(authMessage, authMode === "register" ? "Account wordt aangemaakt…" : "Bezig met inloggen…");
  try {
    const result = await authenticate(authForm.email.value, authForm.password.value);
    if (!result.access_token) throw new Error("Het account is aangemaakt. Bevestig zo nodig eerst de e-mail en log daarna in.");
    saveSession(result);
    authForm.reset();
    await showArchive();
  } catch (error) {
    setMessage(authMessage, error.message, true);
  } finally {
    button.disabled = false;
  }
});

signOutButton.addEventListener("click", async () => {
  try { await api("/auth/v1/logout", { method: "POST" }, true); } catch {}
  saveSession(null);
  showLogin();
});

if (session?.access_token && ALLOWED_EMAILS.has(session.user?.email?.toLowerCase())) showArchive().catch(() => { saveSession(null); showLogin(); });
else showLogin();
