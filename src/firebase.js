import { initializeApp } from "firebase/app";
import { getAnalytics, logEvent, isSupported as isAnalyticsSupported } from "firebase/analytics";
import {
  getFirestore,
  addDoc,
  collection,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { appCheckSiteKey } from "./appCheckKey.js";
import { noTrack } from "./noTrack.js";

// Loaded on demand through loadFirebase() in afterLoad.js. Do not import this file
// directly from a component: that would pull the SDK back into the first download.

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);

// Firebase App Check (anti-spam). Only active when a reCAPTCHA v3 site key is set.
// In the Firebase console it stays in MONITORING mode (requests are measured,
// nothing is blocked) until someone explicitly clicks "Enforce" for Firestore.
if (appCheckSiteKey) {
  if (import.meta.env.DEV) {
    // Local development: print a debug token to register in the console instead of solving reCAPTCHA.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

const db = getFirestore(app);

export const saveLead = (lead) =>
  addDoc(collection(db, "leads"), { ...lead, createdAt: serverTimestamp() });

export const createVisit = (id, visit) =>
  setDoc(doc(db, "visits", id), {
    ...visit,
    startedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
  });

export const updateVisit = (id, changes) =>
  updateDoc(doc(db, "visits", id), { ...changes, lastSeenAt: serverTimestamp() });

const analyticsReady = noTrack
  ? Promise.resolve(null)
  : isAnalyticsSupported()
      .then((supported) => (supported ? getAnalytics(app) : null))
      .catch(() => null);

// Event names: see siteEvents.js
export const logSiteEvent = (name) =>
  analyticsReady.then((analytics) => {
    if (analytics) logEvent(analytics, name);
  });
