// Kept apart from firebase.js so the page can read the key without loading the Firebase SDK.
export const appCheckSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
