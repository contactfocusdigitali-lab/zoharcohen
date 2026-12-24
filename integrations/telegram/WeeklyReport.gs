// Zohar landing page: weekly email summary of website visits.
// Lives in the SAME Apps Script project as Code.gs (it uses its helpers and labels).
// Every Sunday morning it emails the previous 7 full days, compared with the 7 before.
//
// Install:
//   1. Apps Script editor → + → Script → name it WeeklyReport → paste this file.
//   2. Replace appsscript.json with the updated one (it adds permission to send email).
//   3. ⚙️ Project Settings → Script Properties → add REPORT_EMAIL = the address that
//      gets the report. It is kept there, never in this file (the repo is public).
//   4. Choose setupWeeklyReport → Run → approve. A first report is sent right away.

const REPORT_SUBJECT = "דוח שבועי זוהר לבית";
const REPORT_TZ = "Asia/Jerusalem";
const REPORT_PAGE_SIZE = 300;
const DAY_MS = 86400000;

// Run ONCE. Safe to run again: it replaces only its own timer.
function setupWeeklyReport() {
  const email = reportEmail_(); // stop here if the address is missing
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === "sendWeeklyReport")
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("sendWeeklyReport").timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(7).create();
  sendWeeklyReport();
  Logger.log("✅ הדוח השבועי הופעל, ודוח ראשון נשלח אל " + email);
}

function sendWeeklyReport() {
  // Midnight today in Israel, so the report covers whole days only.
  const end = new Date(Utilities.formatDate(new Date(), REPORT_TZ, "yyyy-MM-dd'T'00:00:00XXX"));
  const start = new Date(end.getTime() - 7 * DAY_MS);
  const prevStart = new Date(end.getTime() - 14 * DAY_MS);
  const now = summarizeVisits_(fetchVisitsStarted_(start, end));
  const prev = summarizeVisits_(fetchVisitsStarted_(prevStart, start));
  const day = (d) => Utilities.formatDate(d, REPORT_TZ, "dd/MM/yyyy");
  const range = day(start) + "–" + day(new Date(end.getTime() - 1));
  MailApp.sendEmail({
    to: reportEmail_(),
    subject: REPORT_SUBJECT + " · " + range,
    htmlBody: weeklyHtml_(range, now, prev),
    name: "זוהר לבית",
  });
}

function reportEmail_() {
  const email = PropertiesService.getScriptProperties().getProperty("REPORT_EMAIL");
  if (!email) throw new Error("חסר REPORT_EMAIL ב־Script Properties (⚙️ Project Settings).");
  return email;
}

function fetchVisitsStarted_(from, to) {
  const range = (op, d) => ({
    fieldFilter: { field: { fieldPath: "startedAt" }, op: op, value: { timestampValue: d.toISOString() } },
  });
  const all = [];
  for (;;) {
    const page = runQuery_({
      from: [{ collectionId: "visits" }],
      where: { compositeFilter: { op: "AND", filters: [range("GREATER_THAN_OR_EQUAL", from), range("LESS_THAN", to)] } },
      orderBy: [{ field: { fieldPath: "startedAt" }, direction: "ASCENDING" }],
      offset: all.length,
      limit: REPORT_PAGE_SIZE,
    });
    page.forEach((d) => all.push(parseVisit_(d)));
    if (page.length < REPORT_PAGE_SIZE) return all;
  }
}

function summarizeVisits_(visits) {
  const s = { visits: visits.length, sec: 0, scroll: 0, quick: 0, actions: {}, sources: {}, devices: {}, dwell: {}, last: {} };
  const add = (map, key, n) => (map[key] = (map[key] || 0) + n);
  visits.forEach((v) => {
    s.sec += v.durationSec;
    s.scroll += v.maxScroll;
    if (v.durationSec < 5) s.quick++;
    v.actions.forEach((a) => add(s.actions, a, 1));
    const src = (s.sources[v.source] = s.sources[v.source] || { visits: 0, contacts: 0 });
    src.visits++;
    if (["lead", "whatsapp", "phone"].some((a) => v.actions.includes(a))) src.contacts++;
    add(s.devices, v.device, 1);
    add(s.last, v.last, 1);
    Object.keys(v.dwell).forEach((k) => add(s.dwell, k, v.dwell[k]));
  });
  s.avgSec = s.visits ? Math.round(s.sec / s.visits) : 0;
  s.avgScroll = s.visits ? Math.round(s.scroll / s.visits) : 0;
  return s;
}

function weeklyHtml_(range, now, prev) {
  const pct = (n) => (now.visits ? Math.round((n / now.visits) * 100) + "%" : "—");
  const table = (title, head, rows) =>
    "<h3>" + title + "</h3>" +
    '<table border="1" cellpadding="6" style="border-collapse:collapse"><tr>' +
    head.map((h) => "<th>" + h + "</th>").join("") + "</tr>" +
    (rows.length ? rows : [head.map((_, i) => (i ? "" : "אין נתונים"))])
      .map((r) => "<tr>" + r.map((c) => "<td>" + esc_(c) + "</td>").join("") + "</tr>").join("") +
    "</table>";
  const byCount = (map) => Object.keys(map).sort((a, b) => map[b] - map[a]);
  const actions = Object.keys(ACTION_LABELS).sort((a, b) => (now.actions[b] || 0) - (now.actions[a] || 0));

  return (
    '<div dir="rtl" style="font-family:Arial,sans-serif">' +
    "<h2>זוהר לבית: " + range + "</h2>" +
    table("סיכום", ["מדד", "השבוע", "שבוע קודם"], [
      ["ביקורים", now.visits, prev.visits],
      ["השאירו פרטים", now.actions.lead || 0, prev.actions.lead || 0],
      ["זמן ממוצע באתר", duration_(now.avgSec), duration_(prev.avgSec)],
      ["גלילה ממוצעת", now.avgScroll + "%", prev.avgScroll + "%"],
      ["יצאו תוך פחות מ־5 שניות", now.quick, prev.quick],
    ]) +
    table("על מה לחצו (מספר ביקורים)", ["פעולה", "השבוע", "אחוז מהביקורים", "שבוע קודם"],
      actions.map((a) => [ACTION_LABELS[a], now.actions[a] || 0, pct(now.actions[a] || 0), prev.actions[a] || 0])) +
    table("מאיפה הגיעו", ["מקור", "ביקורים", "מתוכם פנו (טופס, וואטסאפ או טלפון)"],
      Object.keys(now.sources).sort((a, b) => now.sources[b].visits - now.sources[a].visits).slice(0, 15)
        .map((k) => [k === "direct" ? "כניסה ישירה" : k, now.sources[k].visits, now.sources[k].contacts])) +
    table("מכשירים", ["מכשיר", "ביקורים"], byCount(now.devices).map((k) => [DEVICE_LABELS[k] || k, now.devices[k]])) +
    table("כמה זמן בכל אזור (סך הכול)", ["אזור", "זמן"],
      byCount(now.dwell).map((k) => [SECTION_LABELS[k] || k, duration_(now.dwell[k])])) +
    table("איפה עצרו לפני שיצאו", ["אזור", "ביקורים"], byCount(now.last).map((k) => [SECTION_LABELS[k] || k, now.last[k]])) +
    "</div>"
  );
}
