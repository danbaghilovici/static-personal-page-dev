/* ==========================================================================
   Cookie consent — Google Analytics loads only after the visitor allows it.
   The answer (allowed or refused) is kept for a year and can be changed from
   any [data-cookie-preferences] button. The analytics id comes from the script
   tag's data-analytics-id, which is set in production only.
   ========================================================================== */
(function () {
  "use strict";

  var COOKIE = "cookie-status-2108";
  var DAYS = 365;
  var analyticsId = document.currentScript.getAttribute("data-analytics-id");
  var dialog = document.getElementById("cookieDialog");
  var root = document.documentElement;
  var analyticsLoaded = false;
  var opener = null;

  // "true" = allowed, "false" = refused, "" = not answered yet
  function readChoice() {
    var match = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=([^;]*)"));
    return match ? match[1] : "";
  }

  function saveChoice(value) {
    document.cookie = COOKIE + "=" + value + "; max-age=" + DAYS * 86400 + "; path=/; SameSite=Lax";
  }

  function startAnalytics() {
    if (!analyticsId) return;
    window["ga-disable-" + analyticsId] = false;
    if (analyticsLoaded) return;
    analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", analyticsId);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + analyticsId;
    document.head.appendChild(script);
  }

  // Stops tracking on this page and removes the cookies analytics has set.
  function stopAnalytics() {
    if (analyticsId) window["ga-disable-" + analyticsId] = true;
    var parts = location.hostname.split(".");
    document.cookie.split("; ").forEach(function (pair) {
      var name = pair.split("=")[0];
      if (!/^_ga(_|$)/.test(name)) return;
      var expired = name + "=; max-age=0; path=/";
      document.cookie = expired;
      for (var i = 0; i < parts.length - 1; i++) {
        document.cookie = expired + "; domain=" + parts.slice(i).join(".");
      }
    });
  }

  function applyChoice(value) {
    if (value === "true") startAnalytics();
    else stopAnalytics();
  }

  // Leaves room under the footer so the dialog never covers the end of the page.
  // Runs whenever the dialog opens, closes or changes height.
  function reserveSpace() {
    root.style.setProperty("--cookie-dialog-space", dialog.offsetHeight + "px");
  }

  function open() { dialog.hidden = false; }

  function close() {
    dialog.hidden = true;
    if (opener) opener.focus();
    opener = null;
  }

  applyChoice(readChoice());
  if (!dialog) return;

  dialog.querySelectorAll("[data-cookie-choice]").forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-cookie-choice");
      saveChoice(value);
      applyChoice(value);
      close();
    });
  });

  document.querySelectorAll("[data-cookie-preferences]").forEach(function (button) {
    button.addEventListener("click", function () {
      opener = button;
      open();
      dialog.focus();
    });
  });

  new ResizeObserver(reserveSpace).observe(dialog);
  if (readChoice() === "") open();
})();
