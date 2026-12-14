// Zohar landing page: one Telegram message per website visit.
// Runs every minute on a timer under your own Google account, reads finished
// visits from Firebase (the /visits records written by src/visitTracker.js)
// and posts a short summary to your Telegram group. Nothing is exposed to the internet.
//
// The bot token and chat ID are kept in Script Properties, never in this file:
//   Apps Script editor → ⚙️ Project Settings → Script Properties:
//     TELEGRAM_BOT_TOKEN = the token @BotFather gave you
//     TELEGRAM_CHAT_ID   = the group's chat ID (run findChatId to get it)
// Copy this whole file into a NEW Apps Script project (Ctrl+A in the editor, then paste),
// and replace the project's appsscript.json with the one next to this file.

const FIREBASE_PROJECT = "zohar-landing-page";
const CHECK_EVERY_MINUTES = 1;
const IDLE_SECONDS = 75; // a visit with no update for this long is treated as over
const MAX_MESSAGES_PER_RUN = 15; // Telegram allows ~20 messages a minute per group
const RETENTION_DAYS = 30; // visit records older than this are deleted (see privacy policy)
const CURSOR_KEY = "lastReportedSeenAt";

const SECTION_LABELS = {
  none: "—",
  hero: "פתיח (לפני ואחרי)",
  morning: "אותו בוקר",
  services: "שירותים",
  how: "איך זה עובד",
  trust: "בטיחות וילדים",
  reviews: "ביקורות",
  contact: "טופס יצירת קשר",
  footer: "תחתית הדף",
};
const ACTION_LABELS = {
  cta: "👆 לחץ על ״בואו נדבר״",
  form_start: "✍️ התחיל למלא טופס",
  whatsapp: "💬 לחץ על וואטסאפ",
  phone: "📞 לחץ על טלפון",
  lead: "✅ השאיר פרטים",
};
const DEVICE_LABELS = { mobile: "📱 נייד", tablet: "📱 טאבלט", desktop: "💻 מחשב" };

// ---------- one-time setup ----------

// Step 1: add the bot to your group, send /start in the group, then run this.
// It prints the chat IDs the bot can see; copy the group's ID into TELEGRAM_CHAT_ID.
function findChatId() {
  const res = telegram_("getUpdates", {});
  const chats = {};
  (res.result || []).forEach((u) => {
    const m = u.message || u.my_chat_member || u.channel_post;
    if (m && m.chat) chats[m.chat.id] = m.chat.title || m.chat.username || m.chat.first_name;
  });
  const ids = Object.keys(chats);
  if (ids.length === 0) {
    Logger.log("לא נמצאו צ'אטים. ודאו שהבוט נוסף לקבוצה ושלחו בקבוצה את ההודעה /start, ואז הריצו שוב.");
    return;
  }
  ids.forEach((id) => Logger.log("צ'אט: " + chats[id] + " → TELEGRAM_CHAT_ID = " + id));
}

// Step 2: sends a test message to the group. Run it to check the token and chat ID.
function sendTestMessage() {
  sendMessage_("✅ <b>הודעת בדיקה</b>\nהבוט של זוהר לבית מחובר לקבוצה הזאת.");
  Logger.log("✅ הודעת הבדיקה נשלחה.");
}

// Step 3: run ONCE. Approves permissions and turns on the automatic checks.
function setup() {
  ScriptApp.getProjectTriggers()
    .filter((t) => ["checkVisits", "cleanupOldVisits"].includes(t.getHandlerFunction()))
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("checkVisits").timeBased().everyMinutes(CHECK_EVERY_MINUTES).create();
  ScriptApp.newTrigger("cleanupOldVisits").timeBased().everyDays(1).atHour(4).create();
  PropertiesService.getScriptProperties().setProperty(CURSOR_KEY, new Date().toISOString());
  sendMessage_("🚀 <b>התראות ביקורים הופעלו</b>\nמעכשיו תגיע לכאן הודעה על כל ביקור באתר, כדקה אחרי שהגולש עוזב.");
  Logger.log("✅ הכול מוכן. בדיקה כל " + CHECK_EVERY_MINUTES + " דקה.");
}

// ---------- runs automatically ----------

function checkVisits() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const cursor = props.getProperty(CURSOR_KEY) || new Date(Date.now() - 10 * 60000).toISOString();
    const until = new Date(Date.now() - IDLE_SECONDS * 1000).toISOString();
    const visits = fetchVisits_(cursor, until);
    if (visits.length === 0) return;

    const cache = CacheService.getScriptCache();
    visits.slice(0, MAX_MESSAGES_PER_RUN).forEach((visit) => {
      const isUpdate = cache.get("v_" + visit.id) === "1";
      sendMessage_(formatVisit_(visit, isUpdate));
      cache.put("v_" + visit.id, "1", 21600);
    });
    const skipped = visits.length - MAX_MESSAGES_PER_RUN;
    if (skipped > 0) sendMessage_("➕ ועוד " + skipped + " ביקורים בדקה האחרונה (לא פורטו כדי לא להציף).");

    props.setProperty(CURSOR_KEY, visits[visits.length - 1].lastSeenAt);
  } finally {
    lock.releaseLock();
  }
}

// Deletes visit records older than RETENTION_DAYS. Runs daily.
function cleanupOldVisits() {
  const before = new Date(Date.now() - RETENTION_DAYS * 86400000).toISOString();
  for (let round = 0; round < 10; round++) {
    const docs = runQuery_({
      from: [{ collectionId: "visits" }],
      where: { fieldFilter: { field: { fieldPath: "startedAt" }, op: "LESS_THAN", value: { timestampValue: before } } },
      select: { fields: [{ fieldPath: "startedAt" }] },
      limit: 300,
    });
    if (docs.length === 0) return;
    firestore_(":commit", { writes: docs.map((d) => ({ delete: d.name })) });
  }
}

// ---------- helpers ----------

function fetchVisits_(after, until) {
  const range = (op, ts) => ({
    fieldFilter: { field: { fieldPath: "lastSeenAt" }, op: op, value: { timestampValue: ts } },
  });
  return runQuery_({
    from: [{ collectionId: "visits" }],
    where: { compositeFilter: { op: "AND", filters: [range("GREATER_THAN", after), range("LESS_THAN_OR_EQUAL", until)] } },
    orderBy: [{ field: { fieldPath: "lastSeenAt" }, direction: "ASCENDING" }],
    limit: 100,
  }).map(parseVisit_);
}

function parseVisit_(d) {
  const f = d.fields || {};
  const str = (k) => (f[k] && f[k].stringValue) || "";
  const num = (v) => Number((v && v.integerValue) || 0);
  const dwell = {};
  const dwellFields = (f.dwell && f.dwell.mapValue && f.dwell.mapValue.fields) || {};
  Object.keys(dwellFields).forEach((k) => (dwell[k] = num(dwellFields[k])));
  const actions = ((f.actions && f.actions.arrayValue && f.actions.arrayValue.values) || []).map((v) => v.stringValue);
  return {
    id: d.name.split("/").pop(),
    startedAt: f.startedAt && f.startedAt.timestampValue,
    lastSeenAt: f.lastSeenAt && f.lastSeenAt.timestampValue,
    device: str("device"),
    source: str("source"),
    page: str("page"),
    durationSec: num(f.durationSec),
    maxScroll: num(f.maxScroll),
    furthest: str("furthest"),
    last: str("last"),
    dwell: dwell,
    actions: actions,
  };
}

function formatVisit_(v, isUpdate) {
  const when = v.startedAt ? Utilities.formatDate(new Date(v.startedAt), "Asia/Jerusalem", "dd/MM HH:mm") : "";
  const lead = v.actions.includes("lead");
  const title = lead ? "🔥 <b>ליד חדש מהאתר!</b>" : isUpdate ? "🔄 <b>המשך ביקור</b>" : "🟢 <b>ביקור באתר</b>";
  const source = v.source === "direct" ? "כניסה ישירה" : esc_(v.source);
  const top = Object.keys(v.dwell).sort((a, b) => v.dwell[b] - v.dwell[a])[0];

  const lines = [
    title + " · " + when,
    (DEVICE_LABELS[v.device] || esc_(v.device)) + " · הגיע מ: " + source,
    "⏱ זמן באתר: " + duration_(v.durationSec) + " · גלל עד " + v.maxScroll + "%",
    "🛑 עצר ב: " + label_(v.last),
  ];
  if (top && top !== v.last) lines.push("👀 הכי הרבה זמן: " + label_(top) + " (" + duration_(v.dwell[top]) + ")");
  if (v.furthest && v.furthest !== v.last) lines.push("📍 הגיע הכי רחוק עד: " + label_(v.furthest));
  if (v.page && v.page !== "/") lines.push("📄 עמוד: " + esc_(v.page));
  if (v.actions.length) lines.push(v.actions.map((a) => ACTION_LABELS[a] || esc_(a)).join("\n"));
  if (v.durationSec < 5) lines.push("⚡ יצא מהר (פחות מ־5 שניות)");
  lines.push("🎥 הקלטה ב־Clarity: סננו לפי visit = <code>" + esc_(v.id) + "</code>");
  return lines.join("\n");
}

function label_(key) {
  return SECTION_LABELS[key] || esc_(key || "—");
}

function duration_(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? m + ":" + String(s).padStart(2, "0") + " דק׳" : s + " שנ׳";
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function runQuery_(structuredQuery) {
  return firestore_(":runQuery", { structuredQuery: structuredQuery })
    .filter((r) => r.document)
    .map((r) => r.document);
}

function firestore_(method, body) {
  const url =
    "https://firestore.googleapis.com/v1/projects/" + FIREBASE_PROJECT + "/databases/(default)/documents" + method;
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error(
      "קריאה מ-Firebase נכשלה (קוד " + res.getResponseCode() + "). " +
      "ודאו שחשבון הגוגל הזה הוא הבעלים של פרויקט Firebase. " + res.getContentText().slice(0, 200)
    );
  }
  return JSON.parse(res.getContentText());
}

function sendMessage_(html) {
  const chatId = PropertiesService.getScriptProperties().getProperty("TELEGRAM_CHAT_ID");
  if (!chatId) throw new Error("חסר TELEGRAM_CHAT_ID ב־Script Properties. הריצו findChatId כדי למצוא אותו.");
  telegram_("sendMessage", { chat_id: chatId, text: html, parse_mode: "HTML", disable_web_page_preview: true });
}

function telegram_(method, body) {
  const token = PropertiesService.getScriptProperties().getProperty("TELEGRAM_BOT_TOKEN");
  if (!token) throw new Error("חסר TELEGRAM_BOT_TOKEN ב־Script Properties (⚙️ Project Settings).");
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(body),
      muteHttpExceptions: true,
    });
    const data = JSON.parse(res.getContentText() || "{}");
    if (res.getResponseCode() === 429 && attempt === 0) {
      Utilities.sleep(((data.parameters && data.parameters.retry_after) || 3) * 1000);
      continue;
    }
    if (!data.ok) throw new Error("טלגרם החזיר שגיאה: " + (data.description || res.getResponseCode()));
    return data;
  }
}
