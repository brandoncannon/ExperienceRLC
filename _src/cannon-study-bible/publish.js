/* Cannon Study Bible — easier navigation (Obsidian Publish loads this file automatically
   on sites with a custom domain). It changes only how pages are shown, never your notes. */
(function () {
  var SITE = location.origin;
  var P = "/Public+%E2%9C%8D%EF%B8%8F/";
  var LINKS = [
    ["🏠", "Home", "/"],
    ["📚", "Bible Books", P + "%F0%9F%93%9A+Explore+the+Bible+Books"],
    ["🙏", "SOAP Devotions", P + "Devotions+and+SOAPs/%F0%9F%99%8F+SOAP+Devotions"],
    ["🔎", "Topics", P + "Topics/Topics"],
    ["🧠", "Apologetics", P + "%F0%9F%A7%A0+Apologetics/%F0%9F%A7%A0+Apologetics"],
    ["👋", "About", P + "%F0%9F%A4%94+ABOUT+PAGE"]
  ];
  var SOAP_HOME = P + "Devotions+and+SOAPs/%F0%9F%99%8F+SOAP+Devotions";

  // Friendlier names for a few notes and folders (display only).
  var RENAME = { "🤔 ABOUT PAGE": "👋 About", "Index 📚": "🏠 Home", "Public ✍️": "Browse the Site",
                 "SOAP": "All SOAPs (A–Z)", "-SOAP HUB": "🙏 SOAP Devotions" };
  function cleanLabel(t) {
    var s = t.trim();
    if (RENAME[s]) return RENAME[s];
    return s.replace(/^-\s*/, "")              // "-Genesis Overview" -> "Genesis Overview"
            .replace(/\s*-\s*SOAP$/, " SOAP");  // "Leviticus 7- SOAP" -> "Leviticus 7 SOAP"
  }
  function tidyText(root) {
    root.querySelectorAll(".tree-item-inner, .tree-item-inner > a, a.internal-link, .backlinks a, .csb-pager span").forEach(function (el) {
      if (el.children.length) return;
      var t = el.textContent, c = cleanLabel(t);
      if (c !== t.trim()) el.textContent = c;
    });
    // Links to the empty "-SOAP HUB" page go to the real SOAP Devotions page instead.
    root.querySelectorAll('a[href*="-SOAP+HUB"], a[data-href="-SOAP HUB"]').forEach(function (a) {
      a.setAttribute("href", SITE + SOAP_HOME); a.removeAttribute("data-href");
    });
    var h = document.querySelector(".markdown-preview-view h1, .markdown-preview-view .page-title");
    if (h && /^-/.test(h.textContent)) h.textContent = h.textContent.replace(/^-\s*/, "");
    if (/^-/.test(document.title)) document.title = document.title.replace(/^-\s*/, "");
  }

  function addTopNav() {
    var col = document.querySelector(".publish-renderer .markdown-preview-sizer");
    if (!col) return;
    var nav = col.querySelector(".csb-topnav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "csb-topnav";
      nav.setAttribute("aria-label", "Main");
      LINKS.forEach(function (l) {
        var a = document.createElement("a");
        a.href = SITE + l[2]; a.textContent = l[0] + " " + l[1];
        nav.appendChild(a);
      });
      col.insertBefore(nav, col.firstChild);
    }
    var here = decodeURIComponent(location.pathname.replace(/\+/g, " "));
    nav.querySelectorAll("a").forEach(function (a) {
      var p = decodeURIComponent(new URL(a.href).pathname.replace(/\+/g, " "));
      a.classList.toggle("is-active", p === here || (p === "/" && (here === "/" || /Index 📚/.test(here))));
    });
  }

  function linkInfo(a) { return { href: a.getAttribute("href"), text: a.textContent.trim(), el: a }; }

  // Chapter and SOAP pages: copy the Overview / Previous / Next links to the bottom as buttons,
  // and show a clear "Read today's SOAP" button.
  function addPager() {
    var view = document.querySelector(".markdown-preview-view");
    if (!view || view.querySelector(".csb-pager")) return;
    var title = document.title.replace(/\s*-\s*Cannon Study Bible\s*$/, "").trim();
    var isSoap = /SOAP$/i.test(title);
    var m = title.match(/^(.+?)\s0*(\d+)/);
    if (!m) return;
    var book = m[1], ch = parseInt(m[2], 10);
    var links = [].slice.call(view.querySelectorAll("a.internal-link")).slice(0, 8).map(linkInfo);
    var re = function (n) { return new RegExp("^" + book.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s0*" + n + "(\\D|$)"); };
    var prev = links.find(function (l) { return re(ch - 1).test(l.text) && !/SOAP/i.test(l.text); });
    var next = links.find(function (l) { return re(ch + 1).test(l.text) && !/SOAP/i.test(l.text); });
    var over = links.find(function (l) { return /Overview$/i.test(l.text); });
    var chapter = isSoap ? links.find(function (l) { return re(ch).test(l.text) && !/SOAP/i.test(l.text); }) : null;
    var soap = null;
    if (!isSoap) {
      soap = [].slice.call(view.querySelectorAll("a.internal-link")).map(linkInfo)
        .find(function (l) { return /^📝\s*SOAP/i.test(l.text) || (re(ch).test(l.text) && /SOAP$/i.test(l.text)); });
    }
    if (!prev && !next && !over && !soap && !chapter) return;
    var bar = document.createElement("div");
    bar.className = "csb-pager";
    function btn(l, label, cls) {
      if (!l) return;
      var a = document.createElement("a");
      a.href = l.href; a.className = "internal-link " + (cls || "");
      a.setAttribute("data-href", l.el.getAttribute("data-href") || "");
      a.innerHTML = "<small>" + label + "</small><span></span>";
      a.querySelector("span").textContent = cleanLabel(l.text.replace(/^📝\s*/, ""));
      bar.appendChild(a);
    }
    btn(prev, "← Previous chapter", "csb-prev");
    btn(chapter, "Back to the chapter", "");
    btn(over, "Book overview", "");
    btn(soap, "SOAP devotion", "csb-soap");
    btn(next, "Next chapter →", "csb-next");
    var end = view.querySelector(".backlinks") || view.querySelector(".mod-footer");
    if (end && end.parentNode) end.parentNode.insertBefore(bar, end); else view.appendChild(bar);

    // Also put a "Read the SOAP" button near the top of chapter pages.
    if (soap && !view.querySelector(".csb-soap-top")) {
      var first = links[links.length - 1] ? links[0].el.closest("p") : null;
      if (first) {
        var t = document.createElement("a");
        t.href = soap.href; t.className = "internal-link csb-soap-top";
        t.setAttribute("data-href", soap.el.getAttribute("data-href") || "");
        t.textContent = "🙏 Read the SOAP devotion for this chapter";
        first.parentNode.insertBefore(t, first.nextSibling);
      }
    }
  }

  // Hide the empty "Internal Notes" heading (and its table-of-contents entries) on public pages.
  function hideInternal() {
    var isIt = function (el) { return /^\W*Internal Notes\s*$/.test(el.textContent.trim()); };
    document.querySelectorAll(".markdown-preview-view h1, .markdown-preview-view h2, .markdown-preview-view h3").forEach(function (h) {
      if (!isIt(h)) return;
      var block = h.parentElement && h.parentElement.children.length === 1 && !h.parentElement.classList.contains("markdown-preview-sizer") ? h.parentElement : h;
      block.style.display = "none";
    });
    document.querySelectorAll(".markdown-preview-view li").forEach(function (li) {
      if (li.children.length <= 2 && isIt(li)) li.style.display = "none";
    });
    document.querySelectorAll(".outline-view-outer .tree-item-self").forEach(function (s) {
      if (isIt(s)) (s.parentElement || s).style.display = "none";
    });
  }

  var busy = false;
  function run() {
    if (busy) return; busy = true;
    try { addTopNav(); tidyText(document); addPager(); hideInternal(); } catch (e) { console.warn("csb", e); }
    setTimeout(function () { busy = false; }, 50);
  }
  new MutationObserver(function () { clearTimeout(run.t); run.t = setTimeout(run, 120); })
    .observe(document.body, { childList: true, subtree: true });
  run();
})();
