// Resolves once the page has finished loading and the browser is idle, so heavy
// extras (Firebase, analytics, Clarity) never compete with the first screen.
export const afterLoad = new Promise((resolve) => {
  const whenIdle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: 2000 });
    else window.setTimeout(resolve, 200);
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
});

// The Firebase SDK (about two thirds of the site's JavaScript) as a separate download.
export const loadFirebase = () => import("./firebase.js");
