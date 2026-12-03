/* Reconstructing a Biblical Worldview: sign-up, "I finished this lesson", and
   progress (checkmarks). Progress is kept in this browser; when WV_ENDPOINT is set it
   is also sent to the Google Sheet, which emails the person after each lesson. */
(function () {
  var KEY = "rlc-worldview";
  var endpoint = (window.WV_ENDPOINT || "").trim();

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var state = load();
  state.done = state.done || [];

  function send(data) {
    if (!endpoint) return Promise.resolve({ ok: true, offline: true });
    return fetch(endpoint, { method: "POST", body: JSON.stringify(data) })
      .then(function (r) { return r.json(); });
  }
  function merge(res) {
    if (!res || !res.ok || res.offline) return;
    if (res.id) state.id = res.id;
    if (res.name) state.name = res.name;
    (res.done || []).forEach(function (n) { if (state.done.indexOf(n) < 0) state.done.push(n); });
    save(state);
  }
  // Use the page's own links, so this works wherever the site is hosted.
  function lessonHref(n) { var a = $('[data-wv-lesson="' + n + '"]'); return a ? a.href : "/worldview/lesson-" + n + "/"; }
  function groupsHref() { var a = $('a[href*="life-groups"]'); return a ? a.href : "/life-groups/"; }
  function firstName() { return String(state.name || "").trim().split(/\s+/)[0]; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function show(root, which) { $$("[data-wv-state]", root).forEach(function (el) { el.hidden = el.getAttribute("data-wv-state") !== which; }); }
  function setMsg(root, text, bad) { var m = $(".wv-msg", root); if (m) { m.textContent = text || ""; m.classList.toggle("is-bad", !!bad); } }
  function busy(form, on) { var b = $("button[type=submit]", form); if (b) { b.disabled = on; b.classList.toggle("is-busy", on); } }

  // A link from one of the emails carries ?u=<id>, so the course remembers the person on any device.
  var params = new URLSearchParams(location.search);
  var fromLink = params.get("u");
  if (fromLink && fromLink !== "test") {
    if (fromLink !== state.id) { state = { id: fromLink, done: [] }; save(state); }
    params.delete("u");
    history.replaceState(null, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash);
  }

  function paint() {
    // Checkmarks on the course list and the lesson number buttons.
    $$("[data-wv-lesson]").forEach(function (el) {
      var done = state.done.indexOf(+el.getAttribute("data-wv-lesson")) >= 0;
      el.classList.toggle("is-done", done);
      var pill = $(".wv-pill", el);
      if (pill) pill.textContent = done ? "Rewatch" : "Watch";
    });
    // The sign-up and "I finished" boxes stay hidden until the Google Sheet is connected.
    var signup = endpoint && $("#wv-signup");
    if (signup) {
      signup.hidden = false;
      if (state.id) {
        show(signup, "known");
        $("[data-name]", signup).textContent = firstName() ? ", " + firstName() : "";
        var next = 0;
        for (var i = 1; i <= 6; i++) if (state.done.indexOf(i) < 0) { next = i; break; }
        var go = $("[data-continue]", signup);
        var note = $("[data-progress]", signup);
        if (next) {
          go.href = lessonHref(next);
          go.textContent = (next === 1 ? "Start" : "Continue with") + " Lesson " + next;
          note.textContent = state.done.length ? "You've finished " + state.done.length + " of 6 lessons." : "You're signed up. Lesson 1 is ready when you are.";
        } else {
          go.href = groupsHref();
          go.textContent = "Find a Life Group";
          note.textContent = "You finished all six lessons. Way to go!";
        }
      } else {
        show(signup, "new");
      }
    }
    var fin = endpoint && $("#wv-finish");
    if (fin) {
      fin.hidden = false;
      var n = +fin.getAttribute("data-lesson");
      if (state.done.indexOf(n) >= 0) {
        show(fin, "done");
      } else {
        show(fin, "todo");
        $$(".wv-fields", fin).forEach(function (f) { f.hidden = !!state.id; $$("input[required]", f).forEach(function (i) { i.disabled = !!state.id; }); });
      }
    }
  }

  // Course page: sign up, then go to Lesson 1.
  var signupForm = $("#wv-signup form");
  if (signupForm) {
    signupForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = signupForm.elements, box = $("#wv-signup");
      busy(signupForm, true); setMsg(box, "");
      send({ action: "signup", name: f.name.value, email: f.email.value, website: f.website.value })
        .then(function (res) {
          if (res && res.ok === false) throw new Error(res.error || "");
          state.name = f.name.value.trim();
          merge(res);
          if (!state.id) state.id = "local";
          save(state);
          location.href = lessonHref(1);
        })
        .catch(function (err) {
          busy(signupForm, false);
          setMsg(box, (err && err.message && /email/i.test(err.message)) ? err.message : "Something went wrong. Please try again, or skip sign-up and start watching.", true);
        });
    });
    var forget = $("#wv-signup [data-forget]");
    if (forget) forget.addEventListener("click", function () { state = { done: [] }; save(state); paint(); });
  }

  // Lesson page: "I finished this lesson".
  var finForm = $("#wv-finish form");
  if (finForm) {
    var box = $("#wv-finish"), lesson = +box.getAttribute("data-lesson");
    finForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = finForm.elements;
      busy(finForm, true); setMsg(box, "");
      var first = Promise.resolve();
      if (!state.id || state.id === "local") {
        var email = f.email && !f.email.disabled ? f.email.value.trim() : "";
        if (email) {
          first = send({ action: "signup", name: f.name.value, email: email, website: f.website.value, quiet: true })
            .then(function (res) { if (res && res.ok === false) throw new Error(res.error || ""); state.name = f.name.value.trim(); merge(res); });
        }
      }
      first
        .then(function () { return state.id && state.id !== "local" ? send({ action: "complete", id: state.id, lesson: lesson }) : { ok: true }; })
        .then(function (res) {
          if (res && res.ok === false && res.error === "not_found") { state = { done: state.done }; }
          else if (res && res.ok === false) throw new Error(res.error || "");
          merge(res);
          if (state.done.indexOf(lesson) < 0) state.done.push(lesson);
          save(state);
          var msg = $("[data-done-msg]", box);
          if (msg && state.id && state.id !== "local" && endpoint) msg.textContent = msg.getAttribute("data-emailed");
          paint();
          var next = $(".wv-next"); if (next) next.classList.add("is-ready");
        })
        .catch(function (err) {
          busy(finForm, false);
          setMsg(box, (err && err.message && /email/i.test(err.message)) ? err.message : "Something went wrong. Please try again.", true);
        });
    });
  }

  if (endpoint) $$("[data-wv-if-signup]").forEach(function (el) { el.hidden = false; });
  paint();

  // Bring progress up to date (finished on another device, or just arrived from an email link).
  if (endpoint && state.id && state.id !== "local") {
    send({ action: "status", id: state.id }).then(function (res) {
      if (res && res.ok === false && res.error === "not_found") { state = { done: state.done }; save(state); }
      else merge(res);
      paint();
    }).catch(function () {});
  }
})();
