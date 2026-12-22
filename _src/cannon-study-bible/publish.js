/* Cannon Study Bible — easier navigation (Obsidian Publish loads this file automatically
   on sites with a custom domain). It changes only how pages are shown, never your notes. */
(function () {
  var SITE = location.origin;
  var P = "/Public+%E2%9C%8D%EF%B8%8F/";
  var LINKS = [
    ["🏠", "Home", "/"],
    ["📚", "Bible Books", "/bible-books"],
    ["🙏", "SOAP Devotions", "/soap"],
    ["🔎", "Topics", "/topics"],
    ["🧠", "Apologetics", "/apologetics"],
    ["👋", "About", "/about"]
  ];
  var SOAP_HOME = "/soap";

  // Friendlier names for a few notes and folders (display only).
  var RENAME = { "🤔 ABOUT PAGE": "👋 About", "Index 📚": "🏠 Home", "Study the Bible One Chapter at a Time": "🏠 Home", "Public ✍️": "Browse the Site",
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
      a.setAttribute("href", SITE + SOAP_HOME); a.setAttribute("data-href", "\uD83D\uDE4F SOAP Devotions"); a.classList.remove("is-unresolved");
    });
    var h = document.querySelector(".markdown-preview-view h1, .markdown-preview-view .page-title");
    if (h && /^-/.test(h.textContent)) h.textContent = h.textContent.replace(/^-\s*/, "");
    if (/^-/.test(document.title)) document.title = document.title.replace(/^-\s*/, "");
  }

  // Side menu: same names as the top buttons, and the less-used folders set apart under "More".
  // Display only — matched by each item's real path, so nothing is renamed in the vault.
  var NAV_LABEL = {
    "Public ✍️/Study the Bible One Chapter at a Time.md": "🏠 Home",
    "Public ✍️/📚 Explore the Bible Books.md": "📚 Bible Books",
    "Public ✍️/📚 Bible Commentary": "📖 Commentary by Book",
    "Public ✍️/Devotions and SOAPs": "🙏 SOAP Devotions",
    "Public ✍️/Topics": "🔎 Topics",
    "Public ✍️/🧐 Resources Hub.md": "🧐 Resources"
  };
  // The Bible Books page becomes a grid of book buttons (styled in publish.css).
  function booksPage() {
    var here = decodeURIComponent(location.pathname.replace(/\+/g, " "));
    var on = /(Explore the Bible Books|\/bible-books\/?)$/.test(here);
    if (document.body.classList.contains("csb-page-books") !== on) document.body.classList.toggle("csb-page-books", on);
    if (!on) return;
    document.querySelectorAll(".markdown-preview-sizer li > a.internal-link").forEach(function (a) {
      if (a.children.length) return;
      var t = a.textContent.replace(/^-\s*/, "").replace(/\s+Overview$/, "");
      if (t !== a.textContent) a.textContent = t;
    });
  }

  var MORE_START = "Public ✍️/Miscellanies";
  function tidyNav() {
    document.querySelectorAll(".nav-view .tree-item-self[data-path]").forEach(function (self) {
      var path = self.getAttribute("data-path"), label = NAV_LABEL[path];
      if (label) {
        var inner = self.querySelector(".tree-item-inner");
        var leaf = inner && (inner.querySelector("a") || inner);
        if (leaf && !leaf.children.length && leaf.textContent !== label) leaf.textContent = label;
      }
      if (path === MORE_START && self.parentElement) self.parentElement.classList.add("csb-more-start");
    });
  }

  // Every book in Bible order with its number of chapters. Chapter pages live at /<book>-<n>.
  var BOOKS = [["Genesis",50],["Exodus",40],["Leviticus",27],["Numbers",36],["Deuteronomy",34],["Joshua",24],["Judges",21],["Ruth",4],
    ["1 Samuel",31],["2 Samuel",24],["1 Kings",22],["2 Kings",25],["1 Chronicles",29],["2 Chronicles",36],["Ezra",10],["Nehemiah",13],
    ["Esther",10],["Job",42],["Psalm",150],["Proverbs",31],["Ecclesiastes",12],["Song of Songs",8],["Isaiah",66],["Jeremiah",52],
    ["Lamentations",5],["Ezekiel",48],["Daniel",12],["Hosea",14],["Joel",3],["Amos",9],["Obadiah",1],["Jonah",4],["Micah",7],["Nahum",3],
    ["Habakkuk",3],["Zephaniah",3],["Haggai",2],["Zechariah",14],["Malachi",4],["Matthew",28],["Mark",16],["Luke",24],["John",21],
    ["Acts",28],["Romans",16],["1 Corinthians",16],["2 Corinthians",13],["Galatians",6],["Ephesians",6],["Philippians",4],
    ["Colossians",4],["1 Thessalonians",5],["2 Thessalonians",3],["1 Timothy",6],["2 Timothy",4],["Titus",3],["Philemon",1],
    ["Hebrews",13],["James",5],["1 Peter",5],["2 Peter",3],["1 John",5],["2 John",1],["3 John",1],["Jude",1],["Revelation",22]];
  function bookSlug(name) { return name.toLowerCase().replace(/ /g, "-"); }
  function chapterHref(i, n) { return SITE + "/" + bookSlug(BOOKS[i][0]) + "-" + n; }
  // Where am I? Returns the book, the chapter and the chapters before and after (crossing into the next book at the end).
  function chapterPlace() {
    var pm = location.pathname.match(/^\/([a-z0-9-]+?)-(\d+)\/?$/);
    if (!pm) return null;
    var idx = -1, ch = parseInt(pm[2], 10);
    BOOKS.forEach(function (b, i) { if (bookSlug(b[0]) === pm[1]) idx = i; });
    if (idx < 0 || ch < 1 || ch > BOOKS[idx][1]) return null;
    var place = { idx: idx, name: BOOKS[idx][0], ch: ch, count: BOOKS[idx][1], prev: null, next: null };
    if (ch > 1) place.prev = { href: chapterHref(idx, ch - 1), text: place.name + " " + (ch - 1), book: false };
    else if (idx > 0) place.prev = { href: chapterHref(idx - 1, BOOKS[idx - 1][1]), text: BOOKS[idx - 1][0] + " " + BOOKS[idx - 1][1], book: true };
    if (ch < place.count) place.next = { href: chapterHref(idx, ch + 1), text: place.name + " " + (ch + 1), book: false };
    else if (idx < BOOKS.length - 1) place.next = { href: chapterHref(idx + 1, 1), text: BOOKS[idx + 1][0] + " 1", book: true };
    return place;
  }

  // Chapter pages: a row of chapter numbers for this book (tap any one to jump there),
  // with Previous / Next links right at the top so nobody has to scroll to move on.
  function addChapterBar() {
    var view = document.querySelector(".markdown-preview-view");
    var sizer = view && view.querySelector(".markdown-preview-sizer");
    if (!sizer) return;
    var old = view.querySelector(".csb-chapbar");
    if (old && old.getAttribute("data-csb-path") === location.pathname) { centerChapter(old); return; }
    if (old) old.remove();
    var place = chapterPlace();
    if (!place) return;
    var bar = document.createElement("nav");
    bar.className = "csb-chapbar";
    bar.setAttribute("aria-label", "Chapters in " + place.name);
    bar.setAttribute("data-csb-path", location.pathname);
    var row = document.createElement("div"); row.className = "csb-chaprow";
    var label = document.createElement("span"); label.className = "csb-chaplabel"; label.textContent = place.name;
    var nums = document.createElement("div"); nums.className = "csb-chapnums";
    var active = null;
    for (var n = 1; n <= place.count; n++) {
      var a = document.createElement("a");
      a.href = chapterHref(place.idx, n); a.textContent = n;
      a.setAttribute("aria-label", place.name + " " + n);
      if (n === place.ch) { a.className = "is-active"; a.setAttribute("aria-current", "page"); active = a; }
      nums.appendChild(a);
    }
    row.appendChild(label); row.appendChild(nums); bar.appendChild(row);
    var step = document.createElement("div"); step.className = "csb-chapstep";
    [["prev", place.prev], ["next", place.next]].forEach(function (pair) {
      var l = pair[1], el = document.createElement(l ? "a" : "span");
      el.className = "csb-step-" + pair[0];
      if (l) { el.href = l.href; el.textContent = pair[0] === "prev" ? "← " + l.text : l.text + " →"; }
      step.appendChild(el);
    });
    bar.appendChild(step);
    view.insertBefore(bar, sizer);
    centerChapter(bar);
  }
  // Keep the current chapter in view inside the row (matters for Psalms and other long books).
  // Done once per page, after the row has its real width.
  function centerChapter(bar) {
    if (bar.getAttribute("data-csb-centered")) return;
    var nums = bar.querySelector(".csb-chapnums"), active = nums && nums.querySelector(".is-active");
    if (!active || !nums.clientWidth || !bar.style.width) return;
    nums.scrollLeft = Math.max(0, active.offsetLeft - nums.offsetLeft - nums.clientWidth / 2 + active.offsetWidth / 2);
    bar.setAttribute("data-csb-centered", "1");
  }

  // Text size: A- and A+ buttons at the end of the top menu. The choice is remembered on this device.
  var FS_STEPS = [0.9, 1, 1.15, 1.3, 1.5], fsBase = 0;
  function fsGet() { try { var i = parseInt(localStorage.getItem("csb-fs"), 10); return i >= 0 && i < FS_STEPS.length ? i : 1; } catch (e) { return 1; } }
  function fsApply(i) {
    var root = document.documentElement, view = document.querySelector(".markdown-preview-view");
    if (!fsBase && view) { root.classList.remove("csb-fs"); fsBase = parseFloat(getComputedStyle(view).fontSize) || 16; }
    if (!fsBase) return;
    if (i === 1) root.classList.remove("csb-fs");
    else { root.style.setProperty("--csb-fs-px", (fsBase * FS_STEPS[i]).toFixed(2) + "px"); root.classList.add("csb-fs"); }
    document.querySelectorAll(".csb-fs-btn").forEach(function (b) {
      b.disabled = (b.getAttribute("data-dir") === "-1" && i === 0) || (b.getAttribute("data-dir") === "1" && i === FS_STEPS.length - 1);
    });
  }
  function fsButtons(nav) {
    var box = document.createElement("span"); box.className = "csb-fs-box";
    [[-1, "A−", "Smaller text"], [1, "A+", "Larger text"]].forEach(function (d) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "csb-fs-btn"; b.setAttribute("data-dir", d[0]);
      b.textContent = d[1]; b.setAttribute("aria-label", d[2]); b.title = d[2];
      b.addEventListener("click", function () {
        var i = Math.min(FS_STEPS.length - 1, Math.max(0, fsGet() + d[0]));
        try { localStorage.setItem("csb-fs", String(i)); } catch (e) {}
        fsApply(i);
      });
      box.appendChild(b);
    });
    nav.appendChild(box);
  }

  // The note's own name ("John 03"), remembered before niceTitle() rewrites the browser title.
  var NOTE_NAMES = {};
  function noteName() {
    var m = document.title.match(/^(.*?)\s*-\s*Cannon Study Bible\s*$/);
    if (m) NOTE_NAMES[location.pathname] = m[1].replace(/^-\s*/, "").trim();
    return NOTE_NAMES[location.pathname] || "";
  }
  // Search-friendly titles for the browser tab and for Google:
  // "John 03" becomes "John 3 Commentary: Born from Above | Cannon Study Bible".
  function niceTitle() {
    noteName();
    var path = location.pathname, want = "", place = chapterPlace(), m;
    if (place) {
      var h1 = document.querySelector(".markdown-preview-sizer h1");
      var sub = h1 ? (h1.textContent.split(":").slice(1).join(":") || "").trim() : "";
      if (!h1) return;
      want = place.name + " " + place.ch + " Commentary" + (sub ? ": " + sub : "");
    } else if ((m = path.match(/^\/soap\/([a-z0-9-]+?)-(\d+)\/?$/))) {
      BOOKS.forEach(function (b) { if (bookSlug(b[0]) === m[1]) want = b[0] + " " + parseInt(m[2], 10) + " SOAP Devotion"; });
    } else if ((m = path.match(/^\/([a-z0-9-]+)\/?$/))) {
      BOOKS.forEach(function (b) { if (bookSlug(b[0]) === m[1]) want = (b[0] === "Psalm" ? "Psalms" : b[0]) + " Overview: Summary, Outline and Themes"; });
    }
    if (!want) return;
    want += " | Cannon Study Bible";
    if (document.title !== want) document.title = want;
  }

  // Chapter pages: a "Chapter at a glance" box at the top, built from what the note already says
  // (its Chapter Summary, Christ in This Chapter and Life Application sections).
  var GLANCE = {};
  function plain(md) {
    return md.replace(/!\[\[[^\]]*\]\]/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/%%[\s\S]*?%%/g, "").replace(/(\*\*|__|==|`)/g, "").replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,;:!?]|$)/g, "$1$2")
      .replace(/\[\^[^\]]*\]/g, "").replace(/\s+/g, " ").trim();
  }
  // Returns up to `max` text blocks from one "## ..." section; list items come back flagged as bullets.
  function glanceSection(md, re, max) {
    var lines = md.split("\n"), out = [], on = false, para = "";
    function flush() { var t = plain(para); if (t) out.push({ text: t, li: false }); para = ""; }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      if (/^##\s/.test(l)) { if (on) break; on = re.test(l); continue; }
      if (!on) continue;
      if (/Still growing/i.test(l)) return [];
      if (/^\s*>/.test(l) || /^#{3,6}\s/.test(l) || /^\s*(---|\*\*\*)\s*$/.test(l)) { flush(); continue; }
      var m = l.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/);
      if (m) { flush(); var t = plain(m[1]); if (t) out.push({ text: t, li: true }); }
      else if (!l.trim()) flush();
      else para += " " + l;
    }
    flush();
    return out.slice(0, max);
  }
  // Sections that hold nothing but the "Still growing" placeholder are hidden until they are written:
  // the heading, the placeholder, and the links to it in the Table of Contents box and the page outline.
  function headKey(t) { return (t || "").replace(/[^a-z0-9]+/gi, "").toLowerCase(); }
  function growingSections(md) {
    var lines = md.split("\n"), out = [], head = null, growing = false, other = false;
    function close() { if (head && growing && !other) out.push(headKey(head)); }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], m = l.match(/^#{1,6}\s+(.*)$/);
      if (m) { close(); head = m[1]; growing = false; other = false; }
      else if (/^>\s*\[!note\].*Still growing/i.test(l)) growing = true;
      else if (l.trim()) other = true;
    }
    close();
    return out;
  }
  function hideGrowing() {
    var data = GLANCE[location.pathname];
    if (!data || !data.empty || !data.empty.length || !chapterPlace()) return;
    var sizer = document.querySelector(".markdown-preview-view .markdown-preview-sizer");
    if (!sizer) return;
    function isEmpty(t) { return data.empty.indexOf(headKey(t)) >= 0; }
    function block(el) { while (el && el.parentElement !== sizer) el = el.parentElement; return el; }
    function hide(el) { if (el && !el.classList.contains("csb-hidden")) el.classList.add("csb-hidden"); }
    sizer.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(function (h) { if (isEmpty(h.textContent)) hide(block(h)); });
    sizer.querySelectorAll(".callout").forEach(function (c) {
      if (/Still growing\. This section is on its way/i.test(c.textContent) && c.textContent.length < 90) hide(block(c));
    });
    sizer.querySelectorAll(".callout a.internal-link").forEach(function (a) {
      var target = (a.getAttribute("data-href") || "");
      if (target.indexOf("#") < 0 || !isEmpty(target.split("#").pop())) return;
      hide(a);
      var n = a.nextSibling;
      while (n && n.nodeType === 3 && !n.textContent.trim()) n = n.nextSibling;
      if (n && n.nodeName === "BR") hide(n);
    });
    document.querySelectorAll(".outline-view-outer .tree-item").forEach(function (item) {
      var self = item.querySelector(":scope > .tree-item-self");
      if (self && isEmpty(self.textContent)) hide(item);
    });
  }

  function addGlance() {
    var view = document.querySelector(".markdown-preview-view");
    var sizer = view && view.querySelector(".markdown-preview-sizer");
    if (!sizer) return;
    var path = location.pathname, old = view.querySelector(".csb-glance");
    if (old && old.getAttribute("data-csb-path") === path) return;
    if (old) old.remove();
    if (!chapterPlace()) return;
    var data = GLANCE[path];
    if (data === undefined) {
      var si = window.siteInfo, file = window.publish && window.publish.currentFilepath;
      if (!si || !si.uid || !si.host || !file || !/\.md$/.test(file)) return;
      GLANCE[path] = null;   // being fetched
      fetch("https://" + si.host + "/access/" + si.uid + "/" + encodeURIComponent(file))
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (md) {
          GLANCE[path] = {
            summary: glanceSection(md, /Chapter Summary/i, 2),
            christ: glanceSection(md, /Christ in This Chapter/i, 1),
            apply: glanceSection(md, /Life Application/i, 3).filter(function (b) { return b.li; }),
            empty: growingSections(md)
          };
          setTimeout(run, 80);
        }).catch(function () { GLANCE[path] = { summary: [], christ: [], apply: [], empty: [] }; });
      return;
    }
    if (!data || (!data.summary.length && !data.christ.length && !data.apply.length)) return;
    var box = document.createElement("details");
    box.className = "csb-glance";
    box.setAttribute("data-csb-path", path);
    if (window.innerWidth > 750) box.open = true;
    var sum = document.createElement("summary"); sum.textContent = "Chapter at a glance"; box.appendChild(sum);
    [["Summary", data.summary], ["Christ in this chapter", data.christ], ["Life application", data.apply]].forEach(function (part) {
      if (!part[1].length) return;
      var h = document.createElement("div"); h.className = "csb-glance-h"; h.textContent = part[0]; box.appendChild(h);
      var ul = null;
      part[1].forEach(function (b) {
        if (b.li) { if (!ul) { ul = document.createElement("ul"); box.appendChild(ul); } var li = document.createElement("li"); li.textContent = b.text; ul.appendChild(li); }
        else { ul = null; var pEl = document.createElement("p"); pEl.textContent = b.text; box.appendChild(pEl); }
      });
    });
    view.insertBefore(box, sizer);
  }

  // Every page except About: a short line saying who wrote it, with a link to the About page.
  function addAuthor() {
    var footer = document.querySelector(".mod-footer");
    if (!footer) return;
    var old = footer.querySelector(".csb-author"), skip = /^\/about\/?$/.test(location.pathname) || /ABOUT PAGE$/.test(decodeURIComponent(location.pathname));
    if (skip) { if (old) old.remove(); return; }
    if (old) return;
    var el = document.createElement("p");
    el.className = "csb-author";
    el.appendChild(document.createTextNode("Written by Brandon Cannon, pastor at Real Life Church in Bowling Green, Kentucky. "));
    var a = document.createElement("a"); a.href = SITE + "/about"; a.textContent = "About the author"; el.appendChild(a);
    footer.insertBefore(el, footer.querySelector(".backlinks"));
  }

  function addTopNav() {
    // The menu sits just ABOVE the sizer, not inside it: Obsidian's renderer deletes
    // anything it did not put in the sizer while you scroll, which made the page jump.
    var col = document.querySelector(".publish-renderer .markdown-preview-sizer");
    var view = col && col.parentNode;
    if (!view) return;
    var nav = view.querySelector(".csb-topnav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "csb-topnav";
      nav.setAttribute("aria-label", "Main");
      LINKS.forEach(function (l) {
        var a = document.createElement("a");
        a.href = SITE + l[2]; a.textContent = l[0] + " " + l[1];
        nav.appendChild(a);
      });
      fsButtons(nav);
      view.insertBefore(nav, col);
      fsApply(fsGet());
    }
    // Line the menu up with the text column.
    var cs = getComputedStyle(col);
    var padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    var left = (col.offsetLeft + padL) + "px", width = Math.max(0, col.clientWidth - padL - padR) + "px";
    if (nav.style.marginLeft !== left) nav.style.marginLeft = left;
    if (nav.style.width !== width) nav.style.width = width;
    [".csb-crumbs", ".csb-chapbar", ".csb-glance"].forEach(function (sel) {
      var el = view.querySelector(sel);
      if (!el) return;
      if (el.style.marginLeft !== left) el.style.marginLeft = left;
      if (el.style.width !== width) el.style.width = width;
    });
    var here = decodeURIComponent(location.pathname.replace(/\+/g, " "));
    nav.querySelectorAll("a").forEach(function (a) {
      var p = decodeURIComponent(new URL(a.href).pathname.replace(/\+/g, " "));
      a.classList.toggle("is-active", p === here || (p === "/" && (here === "/" || here === "/home" || /Study the Bible One Chapter at a Time$/.test(here))));
    });
  }

  function linkInfo(a) { return { href: a.getAttribute("href"), text: a.textContent.trim(), el: a }; }

  // Chapter and SOAP pages: copy the Overview / Previous / Next links to the bottom as buttons,
  // and show a clear "Read today's SOAP" button.
  function addPager() {
    var view = document.querySelector(".markdown-preview-view");
    if (!view) return;
    var oldCrumbs = view.querySelector(".csb-crumbs");
    if (oldCrumbs && oldCrumbs.getAttribute("data-csb-path") !== location.pathname) oldCrumbs.remove();
    var old = view.querySelector(".csb-pager");
    if (old && old.getAttribute("data-csb-path") === location.pathname) return;
    if (old) old.remove();   // left over from the previous page
    var title = noteName();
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
    // Only once the page's own links are on screen (the Overview link is on every chapter); otherwise wait and try again.
    var place = (isSoap || !over) ? null : chapterPlace(), prevBook = false, nextBook = false;
    if (place && !prev && place.prev) { prev = { href: place.prev.href, text: place.prev.text, el: null }; prevBook = place.prev.book; }
    if (place && !next && place.next) { next = { href: place.next.href, text: place.next.text, el: null }; nextBook = place.next.book; }
    if (!prev && !next && !over && !soap && !chapter) return;
    var bar = document.createElement("div");
    bar.className = "csb-pager";
    bar.setAttribute("data-csb-path", location.pathname);
    function btn(l, label, cls) {
      if (!l) return;
      var a = document.createElement("a");
      a.href = l.href; a.className = "internal-link " + (cls || "");
      if (l.el) a.setAttribute("data-href", l.el.getAttribute("data-href") || ""); else a.className = cls || "";
      a.innerHTML = "<small>" + label + "</small><span></span>";
      a.querySelector("span").textContent = cleanLabel(l.text.replace(/^📝\s*/, ""));
      bar.appendChild(a);
    }
    btn(prev, prevBook ? "← Previous book" : "← Previous chapter", "csb-prev");
    btn(chapter, "Back to the chapter", "");
    btn(over, "Book overview", "");
    btn(soap, "SOAP devotion", "csb-soap");
    btn(next, nextBook ? "Next book →" : "Next chapter →", "csb-next");
    // Never a direct child of the sizer (the renderer would delete it while scrolling):
    // inside the footer, above the backlinks, or after the sizer when there is no footer.
    var back = view.querySelector(".mod-footer .backlinks"), foot = view.querySelector(".mod-footer");
    if (back) back.parentNode.insertBefore(bar, back);
    else if (foot) foot.appendChild(bar);
    else view.appendChild(bar);

    // "You are here" trail above the page: Home › Book › Chapter (› SOAP devotion).
    var sizer = view.querySelector(".markdown-preview-sizer");
    if (sizer && !view.querySelector(".csb-crumbs")) {
      var trail = document.createElement("nav");
      trail.className = "csb-crumbs";
      trail.setAttribute("aria-label", "You are here");
      trail.setAttribute("data-csb-path", location.pathname);
      var crumb = function (text, l) {
        if (trail.childNodes.length) {
          var sep = document.createElement("span"); sep.className = "csb-sep"; sep.textContent = "›";
          trail.appendChild(sep);
        }
        var el = document.createElement(l ? "a" : "span");
        if (l) {
          el.href = l.href;
          if (l.el) { el.className = "internal-link"; el.setAttribute("data-href", l.el.getAttribute("data-href") || ""); }
        } else el.className = "csb-here";
        el.textContent = text;
        trail.appendChild(el);
      };
      crumb("Home", { href: SITE + "/" });
      if (over) crumb(book, over);
      if (chapter) crumb(cleanLabel(chapter.text), chapter);
      crumb(isSoap ? "SOAP devotion" : cleanLabel(title));
      view.insertBefore(trail, view.querySelector(".csb-chapbar") || sizer);
    }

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

  // Site icon: Brandon's "BC" icon instead of the Obsidian one.
  var ICON = "data:image/png;base64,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";
  var TOUCH = "data:image/png;base64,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";
  function setIcon() {
    var links = document.querySelectorAll('link[rel~="icon"]');
    if (links.length && links[0].href === ICON && links.length === 1) return;
    links.forEach(function (l) { l.remove(); });
    var l = document.createElement("link"); l.rel = "icon"; l.type = "image/png"; l.href = ICON;
    document.head.appendChild(l);
    if (!document.querySelector('link[rel="apple-touch-icon"][data-csb]')) {
      var t = document.createElement("link"); t.rel = "apple-touch-icon"; t.href = TOUCH; t.setAttribute("data-csb", "1");
      document.head.appendChild(t);
    }
  }

  var busy = false;
  function run() {
    if (busy) return; busy = true;
    try { setIcon(); addTopNav(); tidyText(document); tidyNav(); booksPage(); addPager(); addChapterBar(); addGlance(); hideGrowing(); addAuthor(); niceTitle(); hideInternal(); } catch (e) { console.warn("csb", e); }
    setTimeout(function () { busy = false; }, 50);
  }
  new MutationObserver(function () { clearTimeout(run.t); run.t = setTimeout(run, 120); })
    .observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", function () { clearTimeout(run.t); run.t = setTimeout(run, 120); });
  run();
})();
