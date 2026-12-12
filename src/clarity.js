// Microsoft Clarity (heatmaps + session recordings).
// Loaded from a module instead of an inline <script>, so the CSP can keep
// script-src free of 'unsafe-inline'. Only runs in production builds, so local
// development sessions are not recorded.
const CLARITY_PROJECT_ID = "zrwkk29spe";

export function initClarity() {
  if (!import.meta.env.PROD || typeof window === "undefined" || window.clarity) return;

  window.clarity = function (...args) {
    (window.clarity.q = window.clarity.q || []).push(args);
  };

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  document.head.appendChild(script);
}
