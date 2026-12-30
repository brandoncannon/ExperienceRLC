/* A Practical Guide to Fasting (/fasting/): which parts have been read, the fill-in plan,
   the assessment, and the 21-day journal. Everything is kept in this browser only
   (localStorage); nothing is sent anywhere. */
(function () {
  var KEY = "rlc-fasting";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
  var state = load();
  state.read = state.read || [];
  state.plan = state.plan || {};
  state.journal = state.journal || {};
  state.done = state.done || [];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function later(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  // "2027-01-04" -> a date in the reader's own time zone.
  function parseDate(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function dayNumber() {
    var start = parseDate(state.plan.start);
    if (!start) return 0;
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((today - start) / 86400000) + 1;
  }
  function niceDate(d) { return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); }

  /* ---- Parts read ---- */
  function paintRead() {
    $$("[data-fs-part]").forEach(function (el) {
      var done = state.read.indexOf(el.getAttribute("data-fs-part")) >= 0;
      el.classList.toggle("is-done", done);
      var pill = $(".wv-pill", el);
      if (pill) pill.textContent = done ? "Read again" : "Read";
    });
    var resume = $("[data-fs-resume]");
    if (resume && state.read.length) {
      var next = $$(".fs-row[data-fs-part]").filter(function (a) { return !a.classList.contains("is-done"); })[0];
      resume.hidden = false;
      resume.textContent = "";
      if (next) {
        resume.appendChild(document.createTextNode("Welcome back. Pick up where you left off: "));
        var a = document.createElement("a");
        a.href = next.href; a.textContent = $("strong", next).textContent;
        resume.appendChild(a);
      } else {
        resume.textContent = "You've read every part. The journal is ready when you are.";
      }
    }
  }
  var page = $("[data-fs-page]");
  var end = $("[data-fs-end]");
  if (page && end && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      var slug = page.getAttribute("data-fs-page");
      if (state.read.indexOf(slug) < 0) { state.read.push(slug); save(); paintRead(); }
      io.disconnect();
    });
    io.observe(end);
  }
  paintRead();

  /* ---- Printing ---- */
  function printWith(cls) {
    document.body.classList.add(cls);
    var off = function () { document.body.classList.remove(cls); window.removeEventListener("afterprint", off); };
    window.addEventListener("afterprint", off);
    window.print();
  }

  /* ---- The fill-in plan (Part 6) ---- */
  var plan = $("#fs-plan");
  if (plan) {
    var saved = $("[data-fs-saved]", plan);
    $$("input, textarea", plan).forEach(function (el) {
      if (el.type === "checkbox") el.checked = (state.plan.type || []).indexOf(el.value) >= 0;
      else if (state.plan[el.name] != null) el.value = state.plan[el.name];
    });
    var store = function () {
      $$("input, textarea", plan).forEach(function (el) { if (el.type !== "checkbox") state.plan[el.name] = el.value; });
      state.plan.type = $$("input[type=checkbox]:checked", plan).map(function (el) { return el.value; });
      if (saved) saved.textContent = save() ? "Saved on this device." : "This browser isn't saving your answers. Print your plan to keep it.";
    };
    plan.addEventListener("input", later(store, 400));
    plan.addEventListener("change", store);
    plan.addEventListener("submit", function (e) { e.preventDefault(); });
    var pb = $("[data-fs-print]", plan);
    if (pb) pb.addEventListener("click", function () { store(); printWith("fs-print-plan"); });
  }

  /* ---- The assessment ---- */
  var quiz = $("#fs-quiz");
  if (quiz) {
    var result = $("[data-fs-result]");
    var FOOD = {
      onemeal: ["One meal a day", "Give up one meal each day, lunch for most people, and spend that time in prayer."],
      daniel: ["Daniel fast", "No meat, sweets, or bread for the whole fast. Build your meals around fruits, vegetables, whole grains, beans, nuts, and water."],
      sunrise: ["Sunrise to sunset", "One day each week, eat nothing from sunrise to sundown and give your mealtimes to prayer."],
      full: ["Full fast (liquids only)", "Begin with one to three days of liquids only, then continue with the Daniel fast. Drink plenty of water, and check with your doctor before going longer."],
      one: ["Giving up one thing", "Give up coffee, soda, or sweets for the whole fast. You told us that's what you reach for, so it's worth laying down."]
    };
    var MEDIA = [
      ["A quiet first half hour", "No screens for the first thirty minutes of your day. Give that time to God before anything else gets your attention."],
      ["Media fast: your one biggest habit", "Give up the one app, show, or game that takes most of your time. Delete it for the 21 days."],
      ["Media fast: all entertainment", "No social media, streaming, TV, games, or videos for fun. Calls, texts, work, and school still happen."],
      ["Media fast: all entertainment, screens off at night", "No social media, streaming, TV, games, or videos for fun, and every screen goes off at 8:00pm until after your time with God the next morning."]
    ];

    var suggest = function (a) {
      var items = [], types = [], why = [];
      var health = a.health === "yes", heavy = a.work === "heavy", ready = +a.ready;
      var score = (+a.screen - 1) + (/phone|tv/.test(a.reach) ? 2 : 0) + (/phone|tv/.test(a.hard) ? 2 : 0) + (a.time === "quiet" ? 1 : 0);
      var tier = score >= 5 ? 3 : score >= 3 ? 2 : score >= 1 ? 1 : 0;
      if (ready === 1 && tier === 3) tier = 2;
      if (health && tier < 2) tier = ready === 1 ? 1 : 2;

      var food = [];
      if (!health) {
        if (a.exp === "never") food = ready === 1 ? ["onemeal"] : ["daniel"];
        else if (a.exp === "some") food = ready === 1 ? ["onemeal"] : ready === 2 ? ["daniel"] : ["daniel", "sunrise"];
        else food = ready === 1 ? ["daniel"] : ready === 2 ? ["daniel", "sunrise"] : ["full", "daniel"];
        if (heavy) food = food.filter(function (f) { return f !== "full" && f !== "sunrise"; });
        if (a.hope === "need" && !heavy && a.exp !== "never" && food.indexOf("sunrise") < 0 && food.indexOf("full") < 0) food.push("sunrise");
        if (/sweet/.test(a.reach + a.hard) && food.indexOf("daniel") < 0) food.push("one");
      }
      food.forEach(function (f) { items.push(FOOD[f]); types.push(FOOD[f][0]); });
      if (health) {
        items.push(["Giving up one thing", "If your doctor is fine with it, give up one treat for the whole fast, such as sweets or soda, without skipping any meals."]);
        types.push("Giving up one thing");
      }
      items.push(MEDIA[tier]);
      if (tier > 0) types.push("Media fast");
      if (/shop/.test(a.reach + a.hard)) {
        items.push(["Spending fast", "Buy only what you truly need for 21 days, and give away what you would have spent."]);
        types.push("Spending fast");
      }

      // Title and opening line.
      var mediaFirst = health || (tier >= 2 && /phone|tv/.test(a.hard));
      var foodName = food.indexOf("full") >= 0 ? "a short full fast, then a Daniel fast" : food.indexOf("daniel") >= 0 ? "a Daniel fast" : "one meal a day";
      var title;
      if (health) title = "A media fast, and giving up one thing";
      else if (tier >= 2) title = mediaFirst ? "A media fast with " + foodName : cap(foodName) + " with a media fast";
      else title = cap(foodName);
      var lead = mediaFirst
        ? "From your answers, screens are the loudest voice in your life right now. That's where your fast will do the most good."
        : tier >= 2
          ? "From your answers, both food and screens have a strong pull on you. Laying down some of each will open up real room for God."
          : "From your answers, food is where a fast will cost you something, and you're ready for it.";

      if (a.exp === "never") why.push("This is your first fast, so we've kept it to something you can finish. Finishing matters more than how impressive it looks.");
      if (a.exp === "often" && ready === 3 && !health && !heavy) why.push("You've fasted before and you want to go all in, so this starts with a short full fast. Keep that part short unless your doctor says otherwise.");
      if (heavy && !health) why.push("Your days are physically demanding, so this plan keeps you eating enough to do your work safely. Eat full portions of the foods that are allowed.");
      if (a.time === "time") why.push("You said you need more time. The time you'd spend on the meal or the screens you give up is the time you now have. Put it on your calendar as an appointment with God.");
      if (a.time === "quiet") why.push("You said you need more quiet. Turning off the screens will do more for that than anything on your plate.");
      if (a.time === "hunger") why.push("You said you have the time but not the hunger. Going without is one of the best ways to wake that up. Let every craving remind you to pray.");
      if (a.hope === "hear") why.push("You're asking God for direction. Add five minutes of silence after you pray each day, and write down what comes to mind.");
      if (a.hope === "need") why.push("You're carrying an urgent need. Write it at the top of your plan and pray for it by name every day.");
      if (a.hope === "free") why.push("You want freedom from a habit. Make sure that habit itself is on the list of what you're giving up, and tell one person you trust so you aren't fighting it alone.");
      if (a.hope === "unsure") why.push("You're not sure yet what you're hoping for, and that's fine. Part 6 of the guide has a few questions that will help you name it.");
      return { title: title, lead: lead, items: items, why: why, types: types, health: health };
    };
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    var show = function (r, scroll) {
      $("[data-fs-rtitle]", result).textContent = r.title;
      $("[data-fs-rlead]", result).textContent = r.lead;
      var body = $("[data-fs-rbody]", result);
      body.textContent = "";
      var ul = document.createElement("ul"); ul.className = "mb-values";
      r.items.forEach(function (it) {
        var li = document.createElement("li"), s = document.createElement("strong"), sp = document.createElement("span");
        s.textContent = it[0]; sp.textContent = it[1]; li.appendChild(s); li.appendChild(sp); ul.appendChild(li);
      });
      body.appendChild(ul);
      if (r.why.length) {
        var h = document.createElement("h3"); h.className = "mb-h3"; h.textContent = "Why this fits you"; body.appendChild(h);
        var wl = document.createElement("ul"); wl.className = "wv-list";
        r.why.forEach(function (w) { var li = document.createElement("li"); li.textContent = w; wl.appendChild(li); });
        body.appendChild(wl);
      }
      $("[data-fs-rhealth]", result).hidden = !r.health;
      result.hidden = false;
      quiz.hidden = true;
      if (scroll) { result.focus({ preventScroll: true }); result.scrollIntoView({ block: "start" }); }
    };

    quiz.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = {}, missing = null;
      $$(".fs-q", quiz).forEach(function (q) {
        var picked = $("input:checked", q);
        q.classList.toggle("is-missing", !picked);
        if (picked) a[q.getAttribute("data-q")] = picked.value; else if (!missing) missing = q;
      });
      $("[data-fs-qmsg]", quiz).hidden = !missing;
      if (missing) { missing.scrollIntoView({ block: "center" }); return; }
      state.quiz = a; save();
      show(suggest(a), true);
    });
    quiz.addEventListener("change", function (e) {
      var q = e.target.closest && e.target.closest(".fs-q");
      if (q) q.classList.remove("is-missing");
    });
    $("[data-fs-retake]", result).addEventListener("click", function () {
      delete state.quiz; save();
      quiz.reset(); quiz.hidden = false; result.hidden = true;
      quiz.scrollIntoView({ block: "start" });
    });
    $("[data-fs-useplan]", result).addEventListener("click", function () {
      var r = suggest(state.quiz || {});
      state.plan.type = r.types;
      if (!(state.plan.details || "").trim()) state.plan.details = r.items.map(function (it) { return it[0] + ": " + it[1]; }).join("\n");
      save();
    });
    if (state.quiz && state.quiz.ready) {
      $$(".fs-q", quiz).forEach(function (q) {
        var el = $('input[value="' + state.quiz[q.getAttribute("data-q")] + '"]', q);
        if (el) el.checked = true;
      });
      show(suggest(state.quiz), false);
    }
  }

  /* ---- The 21-day journal ---- */
  var journal = $(".fs-journal");
  if (journal) {
    var days = $$(".fs-day", journal);
    var startInput = $("[data-fs-start]", journal);
    var paintJournal = function () {
      var start = parseDate(state.plan.start), n = dayNumber();
      days.forEach(function (d) {
        var i = +d.getAttribute("data-day");
        var label = $("[data-fs-date]", d);
        if (label) label.textContent = start ? niceDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i - 1)) : "";
        d.classList.toggle("is-today", i === n);
        d.classList.toggle("is-done", state.done.indexOf(i) >= 0);
      });
      var msg = $("[data-fs-today]", journal);
      if (msg) {
        if (!start) msg.textContent = "Pick your start date and the journal will show you which day you're on.";
        else if (n < 1) msg.textContent = "Your fast begins " + niceDate(start) + ". Use the days before it to get ready.";
        else if (n > days.length) msg.textContent = "Your " + days.length + " days are complete. Well done. Read back through what you wrote.";
        else msg.textContent = "Today is Day " + n + ".";
      }
      var count = state.done.filter(function (i) { return i >= 1 && i <= days.length; }).length;
      $("[data-fs-count]", journal).textContent = count + " of " + days.length + " days finished";
      $("[data-fs-bar]", journal).style.width = (100 * count / days.length) + "%";
      var why = (state.plan.why || "").trim();
      $("[data-fs-why]", journal).hidden = !why;
      $("[data-fs-whytext]", journal).textContent = why;
      $("[data-fs-noplan]", journal).hidden = !!why;
    };
    if (startInput) {
      startInput.value = state.plan.start || "";
      startInput.addEventListener("change", function () { state.plan.start = startInput.value; save(); paintJournal(); });
    }
    $$("[data-fs-journal]", journal).forEach(function (ta) {
      var i = ta.getAttribute("data-fs-journal");
      ta.value = state.journal[i] || "";
      ta.addEventListener("input", later(function () { state.journal[i] = ta.value; save(); }, 400));
      ta.addEventListener("change", function () { state.journal[i] = ta.value; save(); });
    });
    $$("[data-fs-done]", journal).forEach(function (cb) {
      var i = +cb.getAttribute("data-fs-done");
      cb.checked = state.done.indexOf(i) >= 0;
      cb.addEventListener("change", function () {
        state.done = state.done.filter(function (x) { return x !== i; });
        if (cb.checked) state.done.push(i);
        save(); paintJournal();
      });
    });
    paintJournal();

    // Open the right day: the one in the link, else today, else the first unfinished day.
    var hash = /^#day-(\d+)$/.exec(location.hash), n0 = dayNumber();
    var open = hash ? +hash[1] : (n0 >= 1 && n0 <= days.length) ? n0 : 0;
    if (!open) for (var k = 1; k <= days.length; k++) if (state.done.indexOf(k) < 0) { open = k; break; }
    var target = $("#day-" + open);
    if (target) {
      target.open = true;
      if (hash || (n0 > 1 && n0 <= days.length)) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 0);
    }

    // Printing: every day open, and what was typed shown in full (or blank lines to write on).
    var wasOpen = null;
    window.addEventListener("beforeprint", function () {
      if (document.body.classList.contains("fs-print-plan")) return;
      wasOpen = days.map(function (d) { return d.open; });
      days.forEach(function (d) {
        d.open = true;
        var ta = $("textarea", d), lines = $(".fs-lines", d);
        lines.textContent = ta.value;
        lines.classList.toggle("has-text", !!ta.value.trim());
      });
    });
    window.addEventListener("afterprint", function () {
      if (wasOpen) days.forEach(function (d, i) { d.open = wasOpen[i]; });
      wasOpen = null;
    });
    $("[data-fs-print]", journal).addEventListener("click", function () { window.print(); });

    $("[data-fs-export]", journal).addEventListener("click", function () {
      var out = ["21-Day Prayer and Fasting Journal", "Real Life Church", ""];
      if ((state.plan.why || "").trim()) out.push("Why I'm fasting: " + state.plan.why.trim(), "");
      days.forEach(function (d) {
        var i = d.getAttribute("data-day");
        out.push("Day " + i + ": " + $(".fs-daytitle", d).firstChild.textContent.trim());
        out.push($(".fs-read a", d).textContent);
        out.push($(".fs-prompt", d).textContent.replace(/^Write\s*/, "Question: "));
        out.push((state.journal[i] || "").trim() || "(nothing written yet)", "");
      });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([out.join("\r\n")], { type: "text/plain" }));
      a.download = "fasting-journal.txt";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }
})();
