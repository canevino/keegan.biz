/* Page-only traffic metrics. No third-party script or persistent identifier. */
(() => {
  "use strict";
  const website = "2da94b96-1b87-48bf-8ab3-a8bb5be5aca4";
  const endpoint = "https://gateway.umami.is/api/send";
  const titles = Object.freeze({
    "/": "keegan.biz", "/design/": "design", "/illustration/": "illustration",
    "/photography/": "photography", "/motion/": "motion", "/misc/": "misc"
  });
  const own = (path) => Object.prototype.hasOwnProperty.call(titles, path);
  const canonical = (path) => {
    if (own(path)) return path;
    if (path === "/index.html") return "/";
    if (!path.endsWith("/") && own(path + "/")) return path + "/";
    if (path.endsWith("/index.html") && own(path.slice(0, -10))) return path.slice(0, -10);
    return null;
  };
  if (window.top !== window || location.protocol !== "https:" ||
      location.hostname !== "keegan.biz" || location.port || location.search || location.hash) return;
  if (navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === "1" || v === "yes")) return;
  try {
    if (localStorage.getItem("keegan-site-analytics-optout") === "1") return;
  } catch (_) { return; }
  const path = canonical(location.pathname);
  if (!path || typeof fetch !== "function") return;
  let referrer = "";
  if (document.referrer) {
    try {
      const r = new URL(document.referrer);
      if (["https:", "http:"].includes(r.protocol) && !r.username && !r.password) {
        if (r.host === location.host) {
          const route = canonical(r.pathname);
          if (route) referrer = location.origin + route;
        } else {
          referrer = r.origin;
        }
      }
    } catch (_) {}
  }
  const payload = { hostname: "keegan.biz", url: path, title: titles[path], referrer, website };
  try {
    fetch(endpoint, {
      method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "event", payload }),
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
})();
