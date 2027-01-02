// Anonymous visit tracking for the Telegram visit alerts
// (integrations/telegram/Code.gs reads these records and posts one summary per visit).
//
// Stores per visit: device type, traffic source, page, time on site, scroll depth,
// which section the visitor was on, time per section and which buttons they used.
// No name, phone, IP address or form contents are stored. Firestore rules
// (firestore.rules, /visits) allow create/update only; nothing can be read back
// from the browser.
//
// Production only. Open the site once with ?notrack=1 to stop tracking your own
// browser (?track=1 turns it back on).
import { afterLoad, loadFirebase } from "./afterLoad.js";

// Keys must match sectionKeys() in firestore.rules and SECTION_LABELS in Code.gs.
const SECTIONS = [
  ["hero", ".hero-ba"],
  ["contact", "#contact"],
  ["morning", ".morning"],
  ["services", "#services"],
  ["how", "#how"],
  ["reviews", "#reviews"],
  ["footer", "footer"],
];
const SECTION_ORDER = ["none", ...SECTIONS.map(([key]) => key)];
const HEARTBEAT_SECONDS = 15;
const MAX_SECONDS = 4 * 60 * 60; // must match firestore.rules
const NO_TRACK_KEY = "zohar-notrack";

function trackingDisabled() {
  if (navigator.webdriver) return true;
  try {
    const params = new URLSearchParams(location.search);
    if (params.has("notrack")) localStorage.setItem(NO_TRACK_KEY, "1");
    if (params.has("track")) localStorage.removeItem(NO_TRACK_KEY);
    return localStorage.getItem(NO_TRACK_KEY) === "1";
  } catch {
    return false;
  }
}

function deviceType() {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const width = Math.min(window.screen.width, window.innerWidth);
  if (coarse && width < 768) return "mobile";
  if (coarse && width < 1200) return "tablet";
  return "desktop";
}

function trafficSource() {
  const params = new URLSearchParams(location.search);
  const utm = params.get("utm_source");
  if (utm) return utm.slice(0, 80);
  if (params.has("gclid")) return "google-ads";
  if (params.has("fbclid")) return "facebook";
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : "";
    if (host && host !== location.hostname) return host.replace(/^www\./, "").slice(0, 80);
  } catch {
    // unparsable referrer: treat as direct
  }
  return "direct";
}

function currentSection() {
  const line = window.innerHeight * 0.45;
  const atBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  if (atBottom && document.querySelector("footer")) return "footer";
  for (const [key, selector] of SECTIONS) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top <= line && rect.bottom > line) return key;
  }
  return null;
}

function scrollPercent() {
  const total = document.documentElement.scrollHeight;
  if (!total) return 0;
  return Math.min(100, Math.round(((window.scrollY + window.innerHeight) / total) * 100));
}

export function startVisitTracking() {
  if (!import.meta.env.PROD || trackingDisabled()) return;

  const id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  const state = {
    durationSec: 0,
    maxScroll: 0, // measured from the first second on: an empty, not yet drawn page counts as 100%
    furthest: currentSection() || "none",
    last: currentSection() || "none",
    dwell: {},
    actions: [],
  };
  let firebase = null; // set once the SDK is loaded
  let creating = false;
  let created = false;
  let lastSent = "";

  // Lets the Telegram message point at this visit's recording in Clarity (filter: visit = id).
  window.clarity?.("set", "visit", id);

  function flush() {
    if (!created) return;
    const snapshot = JSON.stringify(state);
    if (snapshot === lastSent) return;
    lastSent = snapshot;
    firebase.updateVisit(id, JSON.parse(snapshot)).catch(() => {});
  }

  function addAction(action, sendNow) {
    if (state.actions.includes(action)) return;
    state.actions.push(action);
    if (sendNow) flush();
  }

  const visitor = {
    v: 1,
    device: deviceType(),
    source: trafficSource(),
    page: (location.pathname || "/").slice(0, 60),
  };

  // The record is created once the page is idle, or right away if the visitor is
  // already leaving. What happened until then is counted in `state`.
  async function create() {
    if (creating) return;
    creating = true;
    try {
      firebase = await loadFirebase();
      await firebase.createVisit(id, { ...visitor, ...structuredClone(state) });
      created = true;
      flush();
    } catch {
      // tracking is best effort
    }
  }
  afterLoad.then(create);

  window.setInterval(() => {
    if (document.visibilityState !== "visible" || state.durationSec >= MAX_SECONDS) return;
    state.durationSec += 1;
    state.maxScroll = Math.max(state.maxScroll, scrollPercent());
    const section = currentSection();
    if (section) {
      state.last = section;
      state.dwell[section] = (state.dwell[section] || 0) + 1;
      if (SECTION_ORDER.indexOf(section) > SECTION_ORDER.indexOf(state.furthest)) {
        state.furthest = section;
      }
    }
    if (state.durationSec % HEARTBEAT_SECONDS === 0) flush();
  }, 1000);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") return;
    create();
    flush();
  });
  window.addEventListener("pagehide", flush);

  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest?.("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href === "#contact") addAction("cta", false);
      else if (href.includes("wa.me")) addAction("whatsapp", true);
      else if (href.startsWith("tel:")) addAction("phone", true);
    },
    true
  );
  document.addEventListener("focusin", (event) => {
    if (event.target.closest?.(".lead-form")) addAction("form_start", false);
  });
  window.addEventListener("zohar:lead", () => addAction("lead", true));
}
