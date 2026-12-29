(() => {
  "use strict";
  const button = document.getElementById("analytics-preference");
  const status = document.getElementById("analytics-status");
  if (!button || !status) return;
  const key = "keegan-site-analytics-optout";
  const privacySignal = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => v === "1" || v === "yes");
  const refresh = () => {
    try {
      const off = localStorage.getItem(key) === "1";
      button.textContent = off ? "Allow page analytics" : "Opt out of page analytics";
      status.textContent = privacySignal() ? "Your browser privacy signal prevents analytics." :
        off ? "Page analytics is off in this browser." : "Page analytics is on in this browser.";
      button.disabled = privacySignal();
    } catch (_) { button.disabled = true; status.textContent = "Browser storage unavailable; page analytics is off."; }
  };
  button.addEventListener("click", () => {
    try {
      if (localStorage.getItem(key) === "1") localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
    } catch (_) {}
    refresh();
  });
  refresh();
})();
