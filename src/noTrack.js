// "Don't count my own visits": open the site once with ?notrack=1 on each device and
// browser you use (?track=1 turns counting back on). Applies to Google Analytics,
// Clarity and the Telegram visit alerts.
const NO_TRACK_KEY = "zohar-notrack";

function readNoTrack() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.has("notrack")) localStorage.setItem(NO_TRACK_KEY, "1");
    if (params.has("track")) localStorage.removeItem(NO_TRACK_KEY);
    return localStorage.getItem(NO_TRACK_KEY) === "1";
  } catch {
    return false;
  }
}

export const noTrack = readNoTrack();
