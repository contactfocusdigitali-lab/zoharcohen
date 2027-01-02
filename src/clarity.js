// Microsoft Clarity (heatmaps + session recordings).
// Loaded from a module instead of an inline <script>, so the CSP can keep
// script-src free of 'unsafe-inline'. Only runs in production builds, so local
// development sessions are not recorded.
import { afterLoad } from "./afterLoad.js";
import { noTrack } from "./noTrack.js";

const CLARITY_PROJECT_ID = "zrwkk29spe";

export function initClarity() {
  if (!import.meta.env.PROD || noTrack || typeof window === "undefined" || window.clarity) return;

  window.clarity = function (...args) {
    (window.clarity.q = window.clarity.q || []).push(args);
  };

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  // Calls made before the script arrives wait in window.clarity.q.
  afterLoad.then(() => document.head.appendChild(script));
}
