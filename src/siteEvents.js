// Contact actions sent to Google Analytics as events:
//   generate_lead     the form was sent and saved
//   contact_whatsapp  a WhatsApp link was clicked
//   contact_phone     a phone link was clicked
//   form_start        first time someone enters the form in a visit
//   instagram_click   the Instagram link was clicked
// Only the action itself is sent, never what was typed in the form.
import { loadFirebase } from "./afterLoad.js";
import { noTrack } from "./noTrack.js";

const send = (name) =>
  loadFirebase()
    .then((firebase) => firebase.logSiteEvent(name))
    .catch(() => {}); // measuring is best effort

export function startSiteEvents() {
  if (!import.meta.env.PROD || noTrack) return;

  document.addEventListener(
    "click",
    (event) => {
      const href = event.target.closest?.("a")?.getAttribute("href") || "";
      if (href.includes("wa.me")) send("contact_whatsapp");
      else if (href.startsWith("tel:")) send("contact_phone");
      else if (href.includes("instagram.com")) send("instagram_click");
    },
    true
  );

  const onFocus = (event) => {
    if (!event.target.closest?.(".lead-form")) return;
    document.removeEventListener("focusin", onFocus);
    send("form_start");
  };
  document.addEventListener("focusin", onFocus);

  window.addEventListener("zohar:lead", () => send("generate_lead"));
}
