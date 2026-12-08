// How You Can Make A Difference (/next-steps/make-a-difference/)
// Gifts + personality (DISC) + passions = a triangle. The Dream Teams where all
// three overlap are shown as the person's "sweet spot".
// The two assessments save their results on this device (localStorage), so the
// person doesn't retype anything. Anyone who took them on paper can pick instead.
(function () {
  "use strict";
  var app = document.getElementById("md-app");
  if (!app) return;

  /* ------------------------------ data ---------------------------------- */
  var GIFTS = {
    leadership: "Leadership", administration: "Administration", teaching: "Teaching",
    wisdom: "Wisdom", prophecy: "Prophecy", discernment: "Discernment",
    exhortation: "Encouragement", shepherding: "Shepherding", faith: "Faith",
    evangelism: "Evangelism", service: "Service (Helps)", mercy: "Mercy", giving: "Giving"
  };
  var DISC = {
    D: { name: "Dominance", fit: "your drive to take charge and get things done" },
    I: { name: "Influence", fit: "the way people energize you" },
    S: { name: "Steadiness", fit: "your steady, caring way with people" },
    C: { name: "Conscientiousness", fit: "your careful, organized way of working" }
  };
  var PASSIONS = {
    guests: "Making people feel welcome",
    kids: "Kids and families",
    students: "Teenagers",
    lost: "People who don't know Jesus yet",
    hurting: "People who are hurting",
    growth: "Helping people grow in God's Word",
    worship: "Music and worship",
    food: "Food and coffee",
    missions: "Missions and meeting needs",
    details: "Taking care of places and details",
    outdoors: "Being outdoors and active",
    safety: "Health and safety"
  };
  // Draft matching. Adjust freely: gifts, DISC styles and passions that fit each team.
  var TEAMS = [
    { key: "first_responders", name: "First Responders", gifts: ["mercy", "service", "discernment"], disc: ["C", "S", "D"], passions: ["safety", "hurting", "details"],
      what: "Gives basic medical help to guests if there's an accident or emergency at RLC." },
    { key: "greeters", name: "Greeters", gifts: ["exhortation", "evangelism", "mercy"], disc: ["I", "S"], passions: ["guests", "lost"],
      what: "Welcomes guests with a smile, encouragement, and a personal touch so hearts are open to the Gospel." },
    { key: "hospitality", name: "Hospitality", gifts: ["service", "exhortation", "giving"], disc: ["I", "S"], passions: ["guests", "food"],
      what: "Serves coffee and connects with guests through warm conversation and an authentic welcome." },
    { key: "hope_cafe", name: "Hope Cafe", gifts: ["service", "giving", "administration"], disc: ["S", "I", "C"], passions: ["food", "missions"],
      what: "Serves food and coffee every week. Every dollar supports local, national, and international missions." },
    { key: "rlc_connect", name: "RLC Connect Team", gifts: ["administration", "service", "exhortation", "shepherding"], disc: ["S", "C", "I"], passions: ["guests", "growth"],
      what: "Hosts RLC Connect: greets guests and handles materials, refreshments, and help." },
    { key: "kids_life", name: "Kids Life", gifts: ["teaching", "shepherding", "exhortation", "faith"], disc: ["I", "S"], passions: ["kids", "growth"],
      what: "Shows children the real love of Jesus through worship, videos, skits, Life Groups, and games." },
    { key: "worship", name: "RLC Worship", gifts: ["exhortation", "prophecy", "faith"], disc: ["I", "S", "C"], passions: ["worship"],
      what: "With vocals or instruments, prepares the way for people to encounter God's presence." },
    { key: "kids_checkin", name: "Kids Check-In", gifts: ["administration", "service", "mercy"], disc: ["S", "C"], passions: ["kids", "guests", "details"],
      what: "Welcomes families and runs check-in so every child is cared for well." },
    { key: "facilities", name: "Facilities Team", gifts: ["service", "giving", "administration"], disc: ["C", "S", "D"], passions: ["details"],
      what: "Cares for the RLC campus through cleaning, maintenance, and excellence." },
    { key: "parking", name: "Parking Team", gifts: ["service", "exhortation", "evangelism"], disc: ["I", "D"], passions: ["outdoors", "guests"],
      what: "The first impression of RLC: outdoors, in uniform, helping people find their way." },
    { key: "life_group_leader", name: "Life Group Leader", gifts: ["shepherding", "teaching", "leadership", "wisdom"], disc: ["S", "I", "D"], passions: ["growth", "hurting", "lost"],
      what: "Leads a group where real life change happens in relationships." },
    { key: "students", name: "Student Ministries", gifts: ["teaching", "shepherding", "leadership", "exhortation"], disc: ["I", "D"], passions: ["students", "growth"],
      what: "Builds the next generation through worship and relevant Life Groups." },
    { key: "security", name: "Security Team", gifts: ["discernment", "service", "leadership"], disc: ["D", "C", "S"], passions: ["safety", "details"],
      what: "Keeps everyone at RLC safe by watching over the building, the parking lot, and Kids Life during services." },
    { key: "reset", name: "Reset Team", gifts: ["service", "giving", "administration"], disc: ["S", "C", "D"], passions: ["details", "guests"],
      what: "Cleans up and resets the auditorium between services so it's ready for the next group of guests." }
  ];
  var CONNECT_CARD = "https://experiencerlc.churchcenter.com/people/forms/443983";

  /* ------------------------------ state --------------------------------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var giftsSaved = load("rlc_gifts_v1");
  var discSaved = load("rlc_disc_v1");
  var state = {
    gifts: giftsSaved && giftsSaved.top ? giftsSaved.top.map(function (g) { return g.key; }).filter(function (k) { return GIFTS[k]; }).slice(0, 3) : [],
    giftsFromTest: !!(giftsSaved && giftsSaved.top),
    disc: discSaved && DISC[discSaved.primary] ? discSaved.primary : "",
    disc2: discSaved && DISC[discSaved.secondary] ? discSaved.secondary : "",
    discFromTest: !!(discSaved && discSaved.primary),
    blend: discSaved && discSaved.blend || "",
    passions: (load("rlc_passions_v1") || []).filter(function (k) { return PASSIONS[k]; }).slice(0, 3),
    name: (giftsSaved && giftsSaved.name) || (discSaved && discSaved.name) || "",
    email: (giftsSaved && giftsSaved.email) || (discSaved && discSaved.email) || "",
    editGifts: false, editDisc: false
  };

  function h(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return app.querySelector(sel); }

  /* ------------------------------ sides --------------------------------- */
  function renderGifts() {
    var el = $('[data-body="gifts"]');
    if (state.gifts.length && !state.editGifts) {
      el.innerHTML = '<ul class="md-chosen">' + state.gifts.map(function (k) { return "<li>" + h(GIFTS[k]) + "</li>"; }).join("") + "</ul>" +
        '<p class="md-small">' + (state.giftsFromTest ? "From your spiritual gift assessment. " : "") +
        '<button type="button" class="md-link" data-md="edit-gifts">Change</button> · <a href="/next-steps/spiritual-gifts/">' + (state.giftsFromTest ? "Retake it" : "Take the assessment") + "</a></p>";
      return;
    }
    el.innerHTML = (state.gifts.length || state.editGifts ? "" :
      '<a class="btn btn-outline md-take" href="/next-steps/spiritual-gifts/">Take the spiritual gift assessment</a><p class="md-small">About 8 minutes. Already know your gifts? Pick up to three:</p>') +
      '<div class="md-chips" data-group="gifts">' + Object.keys(GIFTS).map(function (k) {
        return chip("gifts", k, GIFTS[k], state.gifts.indexOf(k) !== -1);
      }).join("") + "</div>" +
      (state.editGifts ? '<p class="md-small"><button type="button" class="md-link" data-md="done-gifts">Done</button></p>' : "");
  }

  function renderDisc() {
    var el = $('[data-body="disc"]');
    if (state.disc && !state.editDisc) {
      var d = DISC[state.disc];
      el.innerHTML = '<p class="md-style"><span class="md-letter md-' + state.disc + '">' + state.disc + "</span>" + h(state.blend || d.name) + "</p>" +
        '<p class="md-small">' + (state.discFromTest ? "From your DISC assessment. " : "") +
        '<button type="button" class="md-link" data-md="edit-disc">Change</button> · <a href="/next-steps/disc/">' + (state.discFromTest ? "Retake it" : "Take the assessment") + "</a></p>";
      return;
    }
    el.innerHTML = (state.disc || state.editDisc ? "" :
      '<a class="btn btn-outline md-take" href="/next-steps/disc/">Take the DISC assessment</a><p class="md-small">About 8 minutes. Already know your style? Pick it:</p>') +
      '<div class="md-chips" data-group="disc">' + Object.keys(DISC).map(function (k) {
        return chip("disc", k, k + " · " + DISC[k].name, state.disc === k);
      }).join("") + "</div>";
  }

  function renderPassions() {
    $('[data-body="passions"]').innerHTML = '<div class="md-chips" data-group="passions">' + Object.keys(PASSIONS).map(function (k) {
      return chip("passions", k, PASSIONS[k], state.passions.indexOf(k) !== -1);
    }).join("") + "</div>";
  }

  function chip(group, key, label, on) {
    return '<button type="button" class="md-chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-chip="' + group + '" data-key="' + key + '">' + h(label) + "</button>";
  }

  function renderAll() { renderGifts(); renderDisc(); renderPassions(); updateHint(); }

  function updateHint() {
    var missing = [];
    if (!state.gifts.length) missing.push("your spiritual gifts");
    if (!state.disc) missing.push("your personality style");
    if (!state.passions.length) missing.push("at least one passion");
    $('[data-md="hint"]').textContent = missing.length ? "Still needed: " + missing.join(", ") + "." : "";
  }

  /* ------------------------------ match --------------------------------- */
  function match() {
    var gw = [3, 2, 1];
    return TEAMS.map(function (t) {
      var score = 0, why = [];
      state.gifts.forEach(function (g, i) {
        if (t.gifts.indexOf(g) !== -1) { score += gw[i] * 2; why.push({ side: "gift", text: GIFTS[g] }); }
      });
      if (state.disc && t.disc.indexOf(state.disc) !== -1) {
        score += t.disc.indexOf(state.disc) === 0 ? 5 : 3;
        why.push({ side: "disc", text: DISC[state.disc].fit });
      } else if (state.disc2 && t.disc.indexOf(state.disc2) !== -1) {
        score += 1.5;
        why.push({ side: "disc", text: DISC[state.disc2].fit });
      }
      state.passions.forEach(function (p) {
        if (t.passions.indexOf(p) !== -1) { score += 5; why.push({ side: "passion", text: PASSIONS[p].charAt(0).toLowerCase() + PASSIONS[p].slice(1) }); }
      });
      var sides = {};
      why.forEach(function (w) { sides[w.side] = true; });
      return { team: t, score: score + Object.keys(sides).length * 2, why: why, sides: Object.keys(sides).length };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 3);
  }

  function andList(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + (a.length > 2 ? "," : "") + " and " + a[a.length - 1]; }
  function sentence(why) {
    var by = function (side) { return why.filter(function (w) { return w.side === side; }).map(function (w) { return w.text; }); };
    var g = by("gift"), d = by("disc"), p = by("passion"), parts = [];
    if (g.length) parts.push((g.length > 1 ? "your gifts of " : "your gift of ") + andList(g));
    if (p.length) parts.push("your heart for " + andList(p));
    if (d.length) parts.push(d[0]);
    return "It fits " + andList(parts) + ".";
  }

  /* ------------------------------ result -------------------------------- */
  function triangle(top) {
    var giftsTxt = state.gifts.map(function (k) { return GIFTS[k]; }).join(" · ") || "Spiritual gifts";
    var discTxt = state.disc ? state.disc + " · " + DISC[state.disc].name : "Personality";
    var passTxt = state.passions.map(function (k) { return PASSIONS[k]; }).join(" · ") || "Passions";
    return '<figure class="md-tri" aria-label="Your gifts, personality and passions meet in your sweet spot: ' + h(top ? top.team.name : "") + '">' +
      '<div class="md-tri-art"><svg viewBox="0 0 400 350" aria-hidden="true"><polygon points="200,18 384,332 16,332" class="md-tri-shape"/>' +
      '<circle cx="200" cy="228" r="66" class="md-tri-spot"/></svg>' +
      '<div class="md-tri-center"><span>Your sweet spot</span><strong>' + h(top ? top.team.name : "") + "</strong></div></div>" +
      '<figcaption class="md-tri-c md-tri-top"><b>Spiritual gifts</b>' + h(giftsTxt) + "</figcaption>" +
      '<figcaption class="md-tri-c md-tri-left"><b>Personality</b>' + h(discTxt) + "</figcaption>" +
      '<figcaption class="md-tri-c md-tri-right"><b>Passions</b>' + h(passTxt) + "</figcaption>" +
      "</figure>";
  }

  function showResult() {
    var res = match();
    var el = $('[data-md="result"]');
    if (!res.length) {
      el.innerHTML = '<p class="md-empty">Pick your gifts, your style, and at least one passion above, and we\'ll show you where they meet.</p>';
      el.hidden = false; return;
    }
    var hasEndpoint = !!window.RLC_PCO_ENDPOINT;
    el.innerHTML =
      '<h2 class="ns-h2">Where you can make a difference</h2>' +
      triangle(res[0]) +
      '<div class="md-teams">' + res.map(function (r, i) {
        return '<article class="md-team' + (i === 0 ? " top" : "") + '">' +
          (i === 0 ? '<span class="md-badge">Best fit</span>' : "") +
          "<h3>" + h(r.team.name) + "</h3><p>" + h(r.team.what) + '</p><p class="md-why">' + h(sentence(r.why)) + "</p>" +
          '<label class="md-pick"><input type="checkbox" name="md-team" value="' + r.team.key + '"' + (i === 0 ? " checked" : "") + "> I'd like to try this team</label>" +
          "</article>";
      }).join("") + "</div>" +
      (hasEndpoint ?
        '<form class="md-form" data-md="form" novalidate><h3>Want to try serving?</h3><p>A Dream Team leader will reach out to help you get started. No pressure, and you can try a team before you commit.</p>' +
        '<div class="md-fields"><label>Your name<input name="name" autocomplete="name" required maxlength="80" value="' + h(state.name) + '"></label>' +
        '<label>Your email<input name="email" type="email" autocomplete="email" required maxlength="120" value="' + h(state.email) + '"></label>' +
        '<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>' +
        '<input name="website" tabindex="-1" autocomplete="off" class="md-hp" aria-hidden="true"></div>' +
        '<button class="btn btn-dark" type="submit">Have a Dream Team leader contact me</button><p class="md-small" data-md="formmsg" aria-live="polite"></p></form>'
        :
        '<div class="md-form"><h3>Want to try serving?</h3><p>Connect with a team member to discuss how we can help you take these next steps.</p>' +
        '<a class="btn btn-dark" data-md="mailto" href="#">Connect with a team member</a>' +
        '<p class="md-small">This opens an email with your results already filled in. Add anything you\'d like, then press send. You can also come to <a href="/rlcconnect/">RLC Connect</a>.</p></div>') +
      (hasEndpoint ? '<p class="md-small md-note">Prefer email? <a data-md="mailto" href="#">Connect with a team member</a> and your results will be filled in for you.</p>' : "") +
      '<p class="md-small md-note">These are suggestions, not rules. Every team needs every kind of person, and sometimes the best way to find your sweet spot is to try something.</p>';
    el.hidden = false;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function mailtoHref() {
    var teams = Array.prototype.map.call(app.querySelectorAll('input[name="md-team"]:checked'), function (c) {
      return TEAMS.filter(function (t) { return t.key === c.value; })[0].name;
    });
    var top = match().map(function (r) { return r.team.name; });
    var body = [
      "Hi! I used How You Can Make A Difference on the RLC website. I'd like to talk with someone about how I can serve.",
      "",
      "Name: " + (state.name || ""),
      "Email: " + (state.email || ""),
      "Phone: ",
      "",
      "Teams I'd like to try: " + (teams.length ? teams : top.slice(0, 1)).join(", "),
      "Teams that fit me best: " + top.join(", "),
      "My spiritual gifts: " + state.gifts.map(function (k) { return GIFTS[k]; }).join(", "),
      "My personality (DISC): " + (state.disc ? state.disc + " (" + (state.blend || DISC[state.disc].name) + ")" : ""),
      "My passions: " + state.passions.map(function (k) { return PASSIONS[k]; }).join(", "),
      "",
      "The best way and time to reach me: "
    ].join("\n");
    var to = window.RLC_CONNECT_TO ? window.RLC_CONNECT_TO("difference") : "";
    return "mailto:" + to + "?subject=" + encodeURIComponent("I'd like to serve" + (state.name ? " (" + state.name + ")" : "")) + "&body=" + encodeURIComponent(body);
  }

  function submitForm(form) {
    var msg = form.querySelector('[data-md="formmsg"]');
    var name = form.name.value.trim(), email = form.email.value.trim();
    var teams = Array.prototype.map.call(app.querySelectorAll('input[name="md-team"]:checked'), function (c) { return c.value; });
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please add your name and email."; return; }
    if (!teams.length) { msg.textContent = "Check at least one team you'd like to try."; return; }
    var names = teams.map(function (k) { return TEAMS.filter(function (t) { return t.key === k; })[0].name; });
    window.rlcPCO({
      tool: "difference", name: name, email: email, phone: form.phone.value.trim(), hp: form.website.value,
      teams: teams, teamNames: names,
      gifts: state.gifts.map(function (k) { return GIFTS[k]; }),
      disc: state.disc ? state.disc + " (" + (state.blend || DISC[state.disc].name) + ")" : "",
      passions: state.passions.map(function (k) { return PASSIONS[k]; })
    });
    form.innerHTML = "<h3>Thank you, " + h(name.split(" ")[0]) + "!</h3><p>A Dream Team leader will reach out about " + h(names.join(" or ")) + ". See you Sunday!</p>";
  }

  /* ------------------------------ events -------------------------------- */
  app.addEventListener("click", function (ev) {
    var c = ev.target.closest("[data-chip]");
    if (c) {
      var g = c.getAttribute("data-chip"), k = c.getAttribute("data-key");
      if (g === "disc") { state.disc = state.disc === k ? "" : k; state.disc2 = ""; state.blend = ""; state.discFromTest = false; state.editDisc = false; renderDisc(); }
      else {
        var list = state[g], i = list.indexOf(k);
        if (i !== -1) list.splice(i, 1);
        else { if (list.length >= 3) list.shift(); list.push(k); }
        if (g === "gifts") { state.giftsFromTest = false; state.editGifts = list.length < 3; renderGifts(); }
        else { save("rlc_passions_v1", list); renderPassions(); }
      }
      updateHint();
      return;
    }
    var a = ev.target.closest("[data-md]");
    if (!a) return;
    var act = a.getAttribute("data-md");
    if (act === "mailto") { a.setAttribute("href", mailtoHref()); return; } // builds the email as it's tapped, with the teams checked right now
    if (act === "edit-gifts") { state.editGifts = true; renderGifts(); }
    else if (act === "done-gifts") { state.editGifts = false; renderGifts(); }
    else if (act === "edit-disc") { state.editDisc = true; renderDisc(); }
    else if (act === "show") { showResult(); }
  });
  app.addEventListener("submit", function (ev) {
    if (ev.target.matches('[data-md="form"]')) { ev.preventDefault(); submitForm(ev.target); }
  });

  renderAll();
})();
