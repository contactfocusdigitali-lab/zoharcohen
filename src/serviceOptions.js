// The form's services. Must match allowedServices() in firestore.rules.
export const CLOSET_SERVICE = "סידורי ארונות";

export const SERVICE_OPTIONS = [
  "קיפול כביסה וגיהוץ",
  CLOSET_SERVICE,
  "הסעות לבית הספר ולחוגים",
  "עוד לא בטוחים",
];

const PRESELECT_EVENT = "zohar:service";

// Called by a button that is about one specific service, before it jumps to the form.
export function preselectService(service) {
  window.dispatchEvent(new CustomEvent(PRESELECT_EVENT, { detail: service }));
}

export function onPreselectService(callback) {
  const listener = (event) => callback(event.detail);
  window.addEventListener(PRESELECT_EVENT, listener);
  return () => window.removeEventListener(PRESELECT_EVENT, listener);
}
