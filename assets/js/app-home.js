// Dated announcements (like Christmas Eve Eve): shown only until their data-until time.
document.querySelectorAll("[data-until]").forEach(function (el) {
  if (Date.now() < Date.parse(el.getAttribute("data-until"))) el.hidden = false;
});

// "Invite a friend": opens the phone's share sheet (text, Messenger, email...) with a
// ready-made invitation. Where sharing isn't available it falls back to a new text message.
(function () {
  var btn = document.getElementById("ah-invite");
  if (!btn || !navigator.share) return;
  btn.addEventListener("click", function (e) {
    e.preventDefault();
    navigator.share({ text: btn.getAttribute("data-text") }).catch(function (err) {
      if (err && err.name !== "AbortError") location.href = btn.href;
    });
  });
})();

// App home: fills in today's chapter and SOAP title from the Daily Reading data.
(function () {
  var ROOT = ((document.currentScript && document.currentScript.src) || "").replace(/assets\/js\/app-home\.js.*$/, "");
  var DATA = ROOT + "daily/data/";
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var d = new Date();
  var key = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  var ch = document.getElementById("ah-chapter"), soap = document.getElementById("ah-soap");
  if (!ch) return;
  fetch(DATA + "reading-plan.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (plan) {
    var day = plan[key];
    if (!day) return;
    if (day.title === "Catch-Up Day") { ch.textContent = "Catch-Up Day"; soap.textContent = "No new chapter today. Catch up on any readings you missed."; return; }
    var passages = Array.isArray(day) ? day : day.passages || [];
    if (passages.length) ch.textContent = passages.join(" · ");
    return fetch(DATA + "soaps/" + key.slice(0, 7) + ".json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (m) { if (m[key] && m[key].title) soap.textContent = "Today's SOAP: " + m[key].title; });
  }).catch(function () {});
})();

// The Subsplash app keeps this page open in the background, sometimes overnight.
// iPhones can leave a page like that blank (white) when the app comes back, and
// the reading would also be yesterday's. So when someone returns after 15 minutes
// or more, or on a new day, reload the page fresh.
(function () {
  var AWAY = 15 * 60 * 1000;
  var day = function () { return new Date().toDateString(); };
  var hiddenAt = 0, openedOn = day();
  function back() {
    if ((hiddenAt && Date.now() - hiddenAt > AWAY) || day() !== openedOn) location.reload();
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else back();
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) back(); });
  window.addEventListener("focus", back);
})();
