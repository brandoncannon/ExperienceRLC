#!/usr/bin/env python3
"""Builds the static site.

Each file in _src/pages/ is a page body. Its first lines are settings:

    <!-- title: Plan Your Visit -->
    <!-- description: One sentence for search engines. -->

The output path comes from the file name: index.html -> /index.html,
new-here.html -> /new-here/index.html (so URLs match the old WordPress site).

Run:  python3 _src/build.py
"""
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
SITE_NAME = "Real Life Church"
SITE_URL = "https://www.experiencerlc.com"

# Shared links, so a change here updates every page.
LINKS = {
    "give": "https://tithe.ly/give_new/www/#/tithely/give-one-time/306850",
    "app": "https://subsplash.com/reallifechurch/app",
    "events": "https://experiencerlc.churchcenter.com/registrations/events",
    "groups": "https://experiencerlc.churchcenter.com/groups",
    "connect_card": "https://experiencerlc.churchcenter.com/people/forms/443983",
    # Membership course (/membership/) sign-up form in Church Center.
    "membership_form": "https://experiencerlc.churchcenter.com/people/forms/1377966",
    "facebook": "https://www.facebook.com/reallifechurchbg/",
    "facebook_live": "https://www.facebook.com/experiencerlc",
    "instagram": "https://instagram.com/experience_rlc",
    "youtube": "https://www.youtube.com/myreallifechurch",
    "podcast": "https://itunes.apple.com/us/podcast/real-life-church-real-life/id747574962",
    "bible_podcast": "https://thebiblebreakdown.buzzsprout.com/share",
    "bb_facebook": "https://www.facebook.com/thebiblebreakdown",
    "blog": "https://brandoncannon.com",
    "text_alerts": "sms:94000?&body=reallife",
    "counseling_form": "https://forms.gle/Je6UF3yQepL8sQFy9",
    "maps": "https://maps.google.com/?q=2714+Scottsville+Road+Bowling+Green+KY+42104",
    # Message Notes everywhere (app home, app Messages tab, worship guide): the
    # website's own notes page, updated every Friday from the notes in Google Drive.
    "notes": "/notes/",
}

NAV = [
    ("About", [
        ("New Here?", "/new-here/"),
        ("Who We Are", "/about-us/"),
        ("Our Story", "/our-story/"),
        ("Leadership", "/leadership/"),
        ("Beliefs", "/beliefs/"),
        ("Events", LINKS["events"]),
    ]),
    ("Next Steps", [
        ("Next Steps", "/next-steps/"),
        ("Water Baptism", "/water-baptism/"),
        ("Membership", "/membership/"),
        ("Daily Reading & SOAP", "/daily/"),
        ("The Bible", "/the-bible/"),
        ("Biblical Worldview Course", "/worldview/"),
        ("Life Groups", "/life-groups/"),
        ("RLC Connect", "/rlcconnect/"),
        ("Serve", "/serve/"),
    ]),
    ("Ministries", [
        ("Kids Life", "/kidslife/"),
        ("Student Life", "/student-life/"),
        ("Prayer", "/prayer/"),
        ("Fasting Guide", "/fasting/"),
        ("Hope Cafe", "/hope-cafe/"),
        ("Counseling Center", "/rlcc/"),
    ]),
    ("Watch", [
        ("Watch Live", "/watch-live/"),
        ("Sermon Series Archive", LINKS["youtube"]),
        ("RLC Podcast", LINKS["podcast"]),
        ("The Bible Breakdown Podcast", LINKS["bible_podcast"]),
        ("Pastor Brandon's Blog", LINKS["blog"]),
        ("Get the App", "/app/"),
    ]),
    ("Contact", "/contact/"),
]

ICONS = {
    "chev": '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "arrow_circle": '<svg class="arrow" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 14h10M15 10l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "calendar": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    "facebook": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/></svg>',
    "instagram": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16M12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.3-1.46.72-2.12 1.38A5.86 5.86 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.3.79.72 1.46 1.38 2.12a5.86 5.86 0 0 0 2.13 1.38c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.86 5.86 0 0 0 2.12-1.38 5.86 5.86 0 0 0 1.38-2.12c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.86 5.86 0 0 0-1.38-2.13A5.86 5.86 0 0 0 19.86.63C19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z"/></svg>',
    "youtube": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/></svg>',
    "apple": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.6c-.02-2.4 1.96-3.56 2.05-3.62a4.42 4.42 0 0 0-3.47-1.88c-1.47-.15-2.88.87-3.63.87-.76 0-1.9-.85-3.13-.83a4.63 4.63 0 0 0-3.92 2.38c-1.68 2.9-.43 7.2 1.2 9.56.8 1.15 1.75 2.44 2.99 2.4 1.2-.05 1.66-.78 3.1-.78 1.46 0 1.86.78 3.13.75 1.3-.02 2.12-1.17 2.9-2.33a10.3 10.3 0 0 0 1.32-2.7 4.2 4.2 0 0 1-2.54-3.82zM14 5.56A4.28 4.28 0 0 0 14.98 2.5a4.36 4.36 0 0 0-2.82 1.46 4.08 4.08 0 0 0-1.01 2.96A3.6 3.6 0 0 0 14 5.56z"/></svg>',
    "play": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.6 1.8 13.8 12 3.6 22.2a1.6 1.6 0 0 1-.6-1.25V3.05c0-.5.22-.95.6-1.25zm11.4 11.4 2.6 2.6-11 6.3 8.4-8.9zm0-2.4L6.6 1.9l11 6.3-2.6 2.6zm3.95-1.9 3.1 1.78c.9.52.9 1.82 0 2.34l-3.1 1.78L16.2 12l2.75-2.7z"/></svg>',
    "menu": '<svg class="icon-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><svg class="icon-close" style="display:none" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    "kids": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 20c.6-4 3.2-6.2 6.5-6.2s5.9 2.2 6.5 6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    "group": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 19.5c.5-3.4 2.7-5.3 5.5-5.3s5 1.9 5.5 5.3M14.5 14.6c.8-.4 1.6-.6 2.5-.6 2.3 0 4 1.5 4.5 4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    "heart": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
}


def link_attrs(href):
    """External links open in a new tab."""
    if href.startswith("http"):
        return f'href="{href}" target="_blank" rel="noopener"'
    return f'href="{href}"'


def render_nav(current):
    out = ['<ul class="nav-list">']
    for i, (label, target) in enumerate(NAV):
        if isinstance(target, str):
            cur = ' aria-current="page"' if target == current else ""
            out.append(f'<li class="nav-item"><a class="nav-link" href="{target}"{cur}>{label}</a></li>')
            continue
        did = f"dd-{i}"
        out.append(
            f'<li class="nav-item has-dropdown"><button class="nav-link" type="button" '
            f'aria-expanded="false" aria-controls="{did}">{label}{ICONS["chev"]}</button>'
            f'<ul class="dropdown" id="{did}">'
        )
        for sub, href in target:
            cur = ' aria-current="page"' if href == current else ""
            out.append(f"<li><a {link_attrs(href)}{cur}>{sub}</a></li>")
        out.append("</ul></li>")
    out.append("</ul>")
    return "\n".join(out)


def render_footer_cols():
    cols = []
    for label, target in NAV:
        if isinstance(target, str):
            continue
        items = "".join(f"<li><a {link_attrs(h)}>{s}</a></li>" for s, h in target)
        cols.append(f'<div class="footer-col"><h2>{label}</h2><ul>{items}</ul></div>')
    return "\n".join(cols)


def socials(cls=""):
    items = [("Facebook", "facebook"), ("Instagram", "instagram"), ("YouTube", "youtube")]
    lis = "".join(
        f'<li><a href="{LINKS[k]}" target="_blank" rel="noopener" aria-label="{n}">{ICONS[k]}</a></li>'
        for n, k in items
    )
    return f'<ul class="socials {cls}">{lis}</ul>'


CHURCH_LD = {
    "@type": "Church",
    "@id": SITE_URL + "/#church",
    "name": SITE_NAME,
    "alternateName": "RLC",
    "url": SITE_URL + "/",
    "logo": SITE_URL + "/assets/img/logo.png",
    "image": SITE_URL + "/assets/img/baptism.jpg",
    "description": "A life-giving church in Bowling Green, Kentucky that exists to make disciples by knowing God, growing in freedom, and sharing Christ in everyday life.",
    "telephone": "+1-270-681-5298",
    "email": "info@experiencerlc.com",
    "foundingDate": "2012-02-05",
    "address": {
        "@type": "PostalAddress",
        "streetAddress": "2714 Scottsville Road",
        "addressLocality": "Bowling Green",
        "addressRegion": "KY",
        "postalCode": "42104",
        "addressCountry": "US",
    },
    "openingHoursSpecification": [
        {"@type": "OpeningHoursSpecification", "dayOfWeek": "Sunday", "opens": "09:15", "closes": "12:30"},
    ],
    "sameAs": [LINKS["facebook"], LINKS["instagram"], LINKS["youtube"]],
}


def page_section(path):
    """The menu section a page sits under, e.g. ("About", "/about-us/")."""
    for label, target in NAV:
        if isinstance(target, list) and any(h == path for _, h in target):
            first_local = next((h for _, h in target if h.startswith("/")), None)
            return label, first_local
    return None


# Reconstructing a Biblical Worldview (/worldview/): course details for search engines.
WORLDVIEW_LESSONS = [
    ("Laying the Foundation", "Why every belief system begins with shared meaning: how we think, the three kinds of doubt, and the laws of logic.", "BvVi-7COnCA"),
    ("12 Points That Show Christianity Is True (Part One)", "Truth is knowable, opposites can't both be true, God exists, miracles are possible, and the New Testament is reliable.", "DwEeNjV4_GQ"),
    ("12 Points That Show Christianity Is True (Part Two)", "Jesus claimed to be God and proved it, His authority, and why the Bible is God's Word.", "sho53Tu5Io0"),
    ("The Reliability and Inerrancy of the Bible", "Seven reasons the Bible can be trusted: manuscripts, archaeology, prophecy, unity, Jesus' own word, and more.", "tVwTrVH1VpM"),
    ("A Game Plan for Filtering Hard Topics", "A seven-step process for thinking through hard questions, cultural issues and doubts biblically.", "LieDOCnpQ0w"),
    ("Building a Resilient Faith", "Eight habits that keep your faith strong for the long run.", "jrYX0GVbGJE"),
]
WORLDVIEW_DESC = ("A free six-lesson online video course for anyone deconstructing their faith, doubting, or asking "
                  "honest questions: is truth knowable, does God exist, is Christianity true, and can I trust the Bible?")


def worldview_ld(path):
    course_id = SITE_URL + "/worldview/#course"
    if path == "/worldview/":
        return [{
            "@type": "Course",
            "@id": course_id,
            "name": "Reconstructing a Biblical Worldview",
            "description": WORLDVIEW_DESC,
            "url": SITE_URL + "/worldview/",
            "provider": {"@id": SITE_URL + "/#church"},
            "inLanguage": "en",
            "isAccessibleForFree": True,
            "educationalLevel": "Beginner",
            "teaches": ["Christian apologetics", "Biblical worldview", "Reliability of the Bible", "Dealing with doubt"],
            "about": ["Faith deconstruction", "Christian apologetics", "Biblical worldview"],
            "numberOfLessons": len(WORLDVIEW_LESSONS),
            "image": SITE_URL + "/assets/img/og/worldview.jpg",
            "offers": [{"@type": "Offer", "category": "Free", "price": 0, "priceCurrency": "USD"}],
            "hasCourseInstance": [{"@type": "CourseInstance", "courseMode": "Online", "courseWorkload": "PT2H"}],
            "syllabusSections": [
                {"@type": "Syllabus", "name": f"Lesson {i}: {t}", "description": d}
                for i, (t, d, _) in enumerate(WORLDVIEW_LESSONS, 1)
            ],
        }]
    for i, (t, d, vid) in enumerate(WORLDVIEW_LESSONS, 1):
        if path == f"/worldview/lesson-{i}/":
            return [{
                "@type": "LearningResource",
                "name": f"Lesson {i}: {t}",
                "description": d,
                "url": SITE_URL + path,
                "isPartOf": {"@id": course_id},
                "isAccessibleForFree": True,
                "learningResourceType": "Video lesson",
                "image": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                "position": i,
            }]
    return []


def structured_data(path, title):
    graph = [CHURCH_LD]
    if path == "/":
        graph.append({
            "@type": "WebSite",
            "@id": SITE_URL + "/#website",
            "name": SITE_NAME,
            "alternateName": ["RLC", "Experience RLC"],
            "url": SITE_URL + "/",
            "publisher": {"@id": SITE_URL + "/#church"},
        })
    else:
        crumbs = [("Home", "/")]
        if path.startswith("/worldview/"):
            graph.extend(worldview_ld(path))
            if path != "/worldview/":
                crumbs.append(("Reconstructing a Biblical Worldview", "/worldview/"))
        if path.startswith("/fasting/") and path != "/fasting/":
            crumbs.append((FASTING_TITLE, "/fasting/"))
        sec = page_section(path)
        if sec and sec[1] and sec[1] != path:
            crumbs.append(sec)
        crumbs.append((title, path))
        graph.append({
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE_URL + u}
                for i, (n, u) in enumerate(crumbs)
            ],
        })
    data = {"@context": "https://schema.org", "@graph": graph}
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>"


LAYOUT = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="date=no">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">
<meta name="twitter:card" content="summary_large_image">
{robots}{ld}
<meta name="theme-color" content="#153c5d">
<link rel="icon" href="/assets/img/favicon.png" sizes="32x32">
<link rel="icon" href="/assets/img/app-icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="RLC">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/style.css">
<script>document.documentElement.classList.add('js')</script>
{head_extra}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="/" aria-label="Real Life Church home"><img src="/assets/img/logo.png" alt="Real Life Church" width="600" height="220"></a>
    <nav class="primary-nav" aria-label="Main">
{nav}
    </nav>
    <div class="header-actions">
      <a class="btn btn-tint btn-watch" href="/watch-live/">Watch Live</a>
      <a class="btn btn-dark" {give}>Give</a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-label="Open menu">{menu_icon}</button>
    </div>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-top">
{footer_cols}
      <div class="footer-brand">
        <img src="/assets/img/logo.png" alt="Real Life Church" width="600" height="220" loading="lazy">
        <p class="tag">Making disciples by knowing God, growing in freedom, and sharing Christ in everyday life.</p>
        {socials}
      </div>
    </div>
    <div class="footer-bottom">
      <a class="btn btn-tint btn-sm" href="/contact/">Contact Us</a>
      <a href="tel:+12706815298">(270) 681-5298</a>
      <a {maps}>2714 Scottsville Road, Bowling Green, KY 42104</a>
      <span>Mail: P.O. Box 50597, Bowling Green, KY 42104</span>
      <span class="copy">&copy; <span data-year>2026</span> Real Life Church</span>
    </div>
  </div>
</footer>
<script src="/assets/js/main.js" defer></script>
<script src="/assets/js/count.js" defer></script>
<script src="/assets/js/app.js" defer></script>
</body>
</html>
"""


_VERSIONS = {}


def version_assets(html):
    """Adds ?v=<content hash> to the site's own CSS and JS links, so phones and the
    RLC app load a fresh copy whenever the file changes instead of an old saved one."""
    import hashlib

    def tag(m):
        path = m.group(1)
        if path not in _VERSIONS:
            f = ROOT / path.lstrip("/")
            _VERSIONS[path] = hashlib.md5(f.read_bytes()).hexdigest()[:8] if f.exists() else ""
        v = _VERSIONS[path]
        return f'"{path}?v={v}"' if v else m.group(0)

    return re.sub(r'"(/assets/(?:css|js)/[\w.-]+\.(?:css|js))"', tag, html)


def relativize(html, depth):
    """Turn root-relative links ("/about-us/") into relative ones ("../about-us/")
    so the site works at any address, e.g. a GitHub Pages test URL."""
    prefix = "../" * depth

    def fix(m):
        attr, path = m.group(1), m.group(2)
        new = prefix + path if (prefix + path) else "./"
        return f'{attr}="{new}'

    return re.sub(r'\b(href|src|content)="/(?!/)([^"]*)', lambda m: fix(m) if m.group(1) != "content" or m.group(2).startswith(("assets", "prayer", "life-groups")) else m.group(0), html)


def worship_guide_parts():
    """{{announcements}} ("Get Connected" cards) for the Worship Guide page."""
    out = {"announcements": ""}
    src = SRC / "worship-guide" / "announcements.txt"
    items, cur = [], None
    for line in (src.read_text(encoding="utf-8").splitlines() if src.exists() else []):
        t = line.strip()
        if t.startswith("## "):
            cur = {"title": t[3:].strip(), "text": [], "link": None, "image": None}
            items.append(cur)
        elif not t or t.startswith("#") or cur is None:
            continue
        elif t.lower().startswith("link:"):
            label, _, url = t[5:].partition("|")
            cur["link"] = (label.strip(), url.strip())
        elif t.lower().startswith("image:"):
            cur["image"] = t[6:].strip()
        else:
            cur["text"].append(t)
    cards = []
    for it in items:
        img = f'<img src="/assets/img/{html_escape(it["image"])}" alt="" loading="lazy">' if it["image"] else ""
        btn = ""
        if it["link"]:
            label, url = it["link"]
            btn = f'<a class="btn btn-outline btn-sm" {link_attrs(url)}>{html_escape(label)}</a>'
        text = "".join(f"<p>{html_escape(t)}</p>" for t in it["text"])
        cards.append(f'      <article class="guide-card">{img}<div><h3>{html_escape(it["title"])}</h3>{text}{btn}</div></article>')
    out["announcements"] = '    <div class="guide-cards">\n' + "\n".join(cards) + "\n    </div>\n"
    return out


def christmas_eve_eve():
    """Christmas Eve Eve service card with an "Invite a friend" button. Put {{christmas_eve_eve}}
    in a page. It is hidden in the markup; main.js shows it until its data-until time
    (midnight Central, Dec 24, 2026), so it turns itself off on Christmas Eve."""
    from urllib.parse import quote
    invite = ("Hey! I'd love for you to join me at Real Life Church's Christmas Eve Eve service on "
              "Wednesday, December 23. There's one at 6:00pm and one at 7:30pm. It's at 2714 Scottsville "
              "Road in Bowling Green. Want to come with me? https://www.experiencerlc.com/new-here/")
    attr = invite.replace("&", "&amp;").replace('"', "&quot;")
    # Hides at 10:00 PM Central on Wed, Dec 23 (04:00 UTC Dec 24); the Dec 27 online-only card
    # (sunday_online_dec27, below) takes its place at that moment.
    return f"""<section class="event-card" data-until="2026-12-24T04:00:00Z" hidden>
    <div class="event-card-text">
      <span class="eyebrow">Special Service</span>
      <h2>Christmas Eve Eve</h2>
      <p class="event-card-when">Wednesday, December 23<br><strong>6:00pm &amp; 7:30pm</strong></p>
      <p>Celebrate the birth of Jesus with us the night before Christmas Eve. Bring your family and invite a friend.</p>
    </div>
    <a class="btn btn-white btn-sm js-invite" href="sms:?&amp;body={quote(invite)}" data-text="{attr}">Invite a friend {ICONS["arrow"]}</a>
  </section>""" + sunday_online_dec27()


def sunday_online_dec27():
    """Sunday, Dec 27, 2026: services online only (a replay of the year's most celebrated service).
    Shown from 10:00 PM Central Dec 23 (when the Christmas Eve Eve card hides) through 1:00 PM Central Sunday, Dec 27 (19:00 UTC).
    Appears wherever {{christmas_eve_eve}} is."""
    return f"""
<section class="event-card event-card-online" data-from="2026-12-24T04:00:00Z" data-until="2026-12-27T19:00:00Z" hidden>
    <div class="event-card-text">
      <span class="eyebrow">Online Only</span>
      <h2>Join us online this Sunday</h2>
      <p class="event-card-when">Sunday, December 27<br><strong>No in-person services</strong></p>
      <p>We'll be playing a replay of our most celebrated service from the past year. Gather your family and watch with us from home.</p>
    </div>
    <a class="btn btn-white btn-sm" href="{LINKS["youtube"]}" target="_blank" rel="noopener">Watch on YouTube {ICONS["arrow"]}</a>
  </section>"""


def worldview_promo(kind=None):
    """Banner for the free Reconstructing a Biblical Worldview course (/worldview/).
    Put {{worldview_promo}} in a page, or {{worldview_promo:seeker}} for people new to faith."""
    if kind == "seeker":
        eyebrow, title = "Have questions about faith?", "Start with a free course."
        text = ("Reconstructing a Biblical Worldview is six short video lessons for honest seekers "
                "and curious skeptics. Look at the big questions through logic and Scripture, at your own pace.")
    else:
        eyebrow, title = "Free online course", "Reconstructing a Biblical Worldview"
        text = ("Six short video lessons for honest seekers, curious skeptics, and believers who aren't sure "
                "what they believe anymore. Is truth knowable? Can I trust the Bible? How do I handle the hard questions?")
    return (
        '<div class="wv-promo reveal">'
        '<div class="wv-promo-text">'
        f'<span class="eyebrow">{eyebrow}</span>'
        f'<h2>{title}</h2>'
        f'<p>{text}</p>'
        '<div class="btn-row"><a class="btn btn-accent" href="/worldview/">Start the course</a>'
        '<a class="btn btn-outline-light" href="/worldview/lesson-1/">Watch Lesson 1</a></div>'
        '</div>'
        '<ol class="wv-promo-list" aria-label="The six lessons">'
        '<li>Laying the Foundation</li><li>12 Points That Show Christianity Is True, Part One</li>'
        '<li>12 Points That Show Christianity Is True, Part Two</li><li>The Reliability of the Bible</li>'
        '<li>Filtering Hard Topics</li><li>Building a Resilient Faith</li>'
        '</ol>'
        '</div>'
    )


# A Practical Guide to Fasting (/fasting/): the parts, in order. Each is a page in
# _src/pages/fasting/<slug>.html. The 21-day journal is _src/fasting-journal.json.
FASTING_PARTS = [
    ("what-is-fasting", "What Fasting Is (and Isn't)", "A plain definition, what Jesus said about it, and five things fasting is not."),
    ("why-fast", "Why Fasting Matters", "What fasting does in you, when people in the Bible fasted, and the wrong reasons to do it."),
    ("first-fruits", "First Fruits: Why We Fast in January", "Giving God the first of the year, and where the 21 days come from."),
    ("types", "Types of Fasting", "Food fasts, the Daniel fast, the media (soul) fast, and how to choose the right one for you."),
    ("benefits", "The Benefits of Fasting", "What fasting does for your walk with God, your habits, and the people around you."),
    ("getting-started", "Getting Started: Make Your Plan", "Seven steps to get ready, plus a fill-in plan you can save and print."),
    ("prayer", "Fasting and Prayer", "How to fill the space fasting opens up: simple ways to pray every day of your fast."),
    ("when-its-hard", "When It Gets Hard", "What to expect week by week, practical tips, and answers to the questions everyone asks."),
    ("finishing-well", "Finishing Well", "How to break your fast, what to keep, and how to carry it into the rest of the year."),
]
FASTING_TITLE = "A Practical Guide to Fasting"
NLT_NOTICE = ("Scripture quotations are taken from the Holy Bible, New Living Translation, copyright &copy; 1996, 2004, 2015 "
              "by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. "
              "All rights reserved.")
FASTING_SCRIPT = '<script src="/assets/js/fasting.js"></script>'


def fasting_top(n):
    """{{fasting_top:3}}: the heading and part buttons at the top of part 3. Close with {{fasting_bottom:3}}."""
    n = int(n)
    title = FASTING_PARTS[n - 1][1]
    cur = ' aria-current="page"'
    steps = "".join(
        f'<a data-fs-part="{slug}" href="/fasting/{slug}/"{cur if i == n else ""} title="Part {i}: {t}">{i}</a>'
        for i, (slug, t, _) in enumerate(FASTING_PARTS, 1)
    )
    steps += '<a class="fs-jstep" href="/fasting/assessment/" title="Which fast is right for me?">Assessment</a>'
    steps += '<a class="fs-jstep" href="/fasting/journal/" title="The 21-day journal">21-Day Journal</a>'
    return (
        '<section class="wv-lhero">\n  <div class="wrap-narrow">\n'
        f'    <a class="wv-back" href="/fasting/">&larr; {FASTING_TITLE}</a>\n'
        f'    <span class="eyebrow">Part {n} of {len(FASTING_PARTS)}</span>\n'
        f'    <h1>{title}</h1>\n'
        f'    <nav class="wv-steps" aria-label="Parts of the guide">{steps}</nav>\n'
        '  </div>\n</section>\n\n'
        f'<section class="section-tight mb-part wv-lesson-page fs-page" data-fs-page="{FASTING_PARTS[n - 1][0]}">\n  <div class="wrap-narrow">'
    )


def fasting_bottom(n):
    n = int(n)
    if n == 1:
        prev = '<a class="wv-pn wv-prev" href="/fasting/"><span>Back to</span><strong>The whole guide</strong></a>'
    else:
        slug, t, _ = FASTING_PARTS[n - 2]
        prev = f'<a class="wv-pn wv-prev" href="/fasting/{slug}/"><span>Previous</span><strong>{n - 1}. {t}</strong></a>'
    if n == len(FASTING_PARTS):
        nxt = '<a class="wv-pn wv-next" href="/fasting/journal/"><span>Next</span><strong>The 21-Day Journal</strong></a>'
    else:
        slug, t, _ = FASTING_PARTS[n]
        nxt = f'<a class="wv-pn wv-next" href="/fasting/{slug}/"><span>Next</span><strong>{n + 1}. {t}</strong></a>'
    return (
        f'    <div class="wv-pager" data-fs-end>{prev}{nxt}</div>\n'
        f'    <p class="fs-notice">This guide is pastoral encouragement, not medical advice. {NLT_NOTICE}</p>\n'
        '  </div>\n</section>\n\n' + FASTING_SCRIPT
    )


def fasting_list():
    """{{fasting_list}}: the list of parts on the guide's front page."""
    icon = ('<svg class="wv-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" '
            'stroke="currentColor" stroke-width="1.8"/><path d="M8 12.5l2.8 2.8L16.5 9.5" fill="none" stroke="currentColor" '
            'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    rows = []
    for i, (slug, t, blurb) in enumerate(FASTING_PARTS, 1):
        rows.append(
            f'<a class="wv-row fs-row" data-fs-part="{slug}" href="/fasting/{slug}/">{icon}'
            f'<span class="wv-t"><strong>{i}. {t}</strong><em>{blurb}</em></span><span class="wv-pill">Read</span></a>'
        )
    rows.append(
        f'<a class="wv-row fs-row fs-row-journal" href="/fasting/journal/">{icon}'
        '<span class="wv-t"><strong>The 21-Day Journal</strong><em>A reading, a prayer focus, and a writing prompt for every day of the fast.</em></span>'
        '<span class="wv-pill">Open</span></a>'
    )
    return '<div class="wv-lesson fs-list">' + "\n".join(rows) + "</div>"


def fasting_journal():
    """{{fasting_journal}}: the 21 days, from _src/fasting-journal.json."""
    data = json.loads((SRC / "fasting-journal.json").read_text(encoding="utf-8"))
    out = []
    for week in data["weeks"]:
        out.append(f'<div class="fs-week"><span class="eyebrow">Week {week["week"]}</span>'
                   f'<h2>{html_escape(week["title"])}</h2><p>{html_escape(week["intro"])}</p></div>')
        for d in week["days"]:
            n = d["day"]
            bg = "https://www.biblegateway.com/passage/?search=" + d["read"].replace(" ", "+").replace(":", "%3A") + "&version=NLT"
            out.append(
                f'<details class="fs-day" id="day-{n}" data-day="{n}">'
                f'<summary><span class="fs-daynum">Day {n}</span><span class="fs-daytitle">{html_escape(d["title"])}'
                f'<em data-fs-date></em></span><span class="fs-check" aria-hidden="true">&#10003;</span></summary>'
                '<div class="fs-daybody">'
                f'<p class="fs-read"><strong>Read</strong> <a href="{bg}" target="_blank" rel="noopener">{html_escape(d["read"])}</a></p>'
                f'<blockquote class="fs-verse">{html_escape(d["verse"])}<cite>{html_escape(d["ref"])} (NLT)</cite></blockquote>'
                f'<p>{html_escape(d["thought"])}</p>'
                f'<p class="fs-pray"><strong>Pray</strong> {html_escape(d["pray"])}</p>'
                f'<label class="fs-prompt" for="fs-j-{n}"><strong>Write</strong> {html_escape(d["write"])}</label>'
                f'<textarea id="fs-j-{n}" data-fs-journal="{n}" rows="6" placeholder="Write here. It saves on this device as you type."></textarea>'
                '<div class="fs-lines" aria-hidden="true"></div>'
                f'<label class="fs-donebox"><input type="checkbox" data-fs-done="{n}"> I finished Day {n}</label>'
                '</div></details>'
            )
    return "\n".join(out)


FASTING_PLAN_SHEET = """<div class="bk-sheet">
<p class="bk-q">1. Why I'm fasting: what I'm asking God for</p><div class="bk-lines bk-l2"></div>
<p class="bk-q">2. My fast</p>
<ul class="bk-boxes"><li>Daniel fast</li><li>One meal a day</li><li>Sunrise to sunset</li><li>Full fast (liquids only)</li><li>Giving up one thing</li><li>Media fast</li><li>Spending fast</li></ul>
<p class="bk-q">Exactly what I'm giving up, and what I'm still allowing</p><div class="bk-lines bk-l2"></div>
<p class="bk-q">3. I start on <span class="bk-blank"></span> for <span class="bk-blank bk-short"></span> days</p>
<p class="bk-q">4. When and where I'll meet with God each day</p><div class="bk-lines bk-l2"></div>
<p class="bk-q">5. What I'll do with the time I get back</p><div class="bk-lines bk-l2"></div>
<p class="bk-q">6. The people I'm praying for</p><div class="bk-lines bk-l2"></div>
<p class="bk-q">7. Who knows I'm fasting and will check in on me</p><div class="bk-lines bk-l1"></div>
<p class="fs-pledge"><strong>If I slip,</strong> I won't quit. I'll receive God's grace and start again at the next meal.</p>
</div>"""


def fasting_booklet():
    """{{fasting_booklet}}: every part of the guide, the plan as a worksheet and the 21-day
    journal on one page, laid out for printing (see _src/pages/fasting/booklet.html)."""
    out = ['<section class="bk-page bk-contents"><h2>Contents</h2><ol>']
    out += [f"<li><strong>{t}</strong><span>{blurb}</span></li>" for _, t, blurb in FASTING_PARTS]
    out.append("<li><strong>The 21-Day Journal</strong><span>A reading, a prayer focus, and a question to write on for every day of the fast.</span></li></ol>"
               '<p class="bk-small">This booklet is pastoral encouragement, not medical advice. If you are pregnant or nursing, have diabetes or '
               "another medical condition, take medication that has to be taken with food, or have ever struggled with an eating disorder, "
               "talk with your doctor before any fast from food.</p></section>")
    for i, (slug, title, _) in enumerate(FASTING_PARTS, 1):
        body = (SRC / "pages" / "fasting" / f"{slug}.html").read_text(encoding="utf-8")
        body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
        body = re.sub(r"\{\{fasting_(top|bottom):\d+\}\}", "", body)
        body = re.sub(r'<div class="fs-quizlink">.*?</a>\s*</div>', "", body, flags=re.S)
        body = body.replace('<h3 class="mb-h3" id="plan">', '<h3 class="mb-h3 bk-newpage">')
        body = re.sub(r'<form class="fs-plan".*?</form>', FASTING_PLAN_SHEET, body, flags=re.S)
        body = body.replace("<p>Fill this in and it will be here when you come back. Your answers are saved only in this browser on this device. Nothing is sent to the church or anyone else.</p>", "")
        body = body.replace("<details>", "<details open>")
        body = body.replace(' or take the <a href="/fasting/assessment/">assessment</a>', "")
        body = body.replace("Tap the reference to open it.", "")
        body = re.sub(r"\{\{link:(\w+)\}\}", lambda m: LINKS[m.group(1)], body)
        # A few lines to answer each part's closing question.
        body = re.sub(r'(<p class="mb-reflect">.*?</p>)', r'<div class="bk-reflect">\1<div class="bk-lines bk-l3"></div></div>', body, flags=re.S)
        out.append(f'<section class="bk-page bk-part mb-part fs-page"><p class="bk-kicker">Part {i}</p><h2>{title}</h2>{body.strip()}</section>')
    data = json.loads((SRC / "fasting-journal.json").read_text(encoding="utf-8"))
    out.append('<section class="bk-page bk-jintro"><p class="bk-kicker">21 days of prayer and fasting</p><h2>The 21-Day Journal</h2>'
               "<p>One passage, one prayer focus, and one question each day. Ten to fifteen minutes is all it takes.</p>"
               '<ul class="wv-list"><li><strong>Read</strong> the passage slowly.</li><li><strong>Pray</strong> the day\'s focus, then pray through your own list.</li>'
               "<li><strong>Write</strong> a few honest sentences. Nobody is grading it.</li><li><strong>Sit quietly</strong> for a few minutes before you get up.</li></ul>"
               '<p class="bk-q">My fast starts on <span class="bk-blank"></span></p>'
               '<p class="bk-q">Why I\'m fasting</p><div class="bk-lines bk-fill"></div></section>')
    for week in data["weeks"]:
        for d in week["days"]:
            head = ""
            if d is week["days"][0]:
                head = (f'<div class="bk-week"><p class="bk-kicker">Week {week["week"]}</p><h2>{html_escape(week["title"])}</h2>'
                        f'<p>{html_escape(week["intro"])}</p></div>')
            out.append(
                f'<section class="bk-page bk-day">{head}'
                f'<h3><span>Day {d["day"]}</span>{html_escape(d["title"])}<em>Date <i></i></em></h3>'
                f'<p class="fs-read"><strong>Read</strong> {html_escape(d["read"])}</p>'
                f'<blockquote class="fs-verse">{html_escape(d["verse"])}<cite>{html_escape(d["ref"])} (NLT)</cite></blockquote>'
                f'<p>{html_escape(d["thought"])}</p>'
                f'<p class="fs-pray"><strong>Pray</strong> {html_escape(d["pray"])}</p>'
                f'<p class="fs-prompt"><strong>Write</strong> {html_escape(d["write"])}</p>'
                '<div class="bk-lines bk-fill"></div></section>'
            )
    return "\n".join(out)


def html_escape(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def build():
    import build_notes  # Message Notes pages, written from _src/notes/*.txt
    entries = [
        (pg.relative_to(SRC / "pages").with_suffix("").as_posix(), pg.read_text(encoding="utf-8"))
        for pg in sorted((SRC / "pages").rglob("*.html"))
    ] + build_notes.pages()
    for slug, raw in entries:
        meta = dict(re.findall(r"<!--\s*(\w+):\s*(.*?)\s*-->", raw[:2000]))
        body = re.sub(r"\A(\s*<!--.*?-->\s*)+", "", raw, flags=re.S)
        # {{link:key}} and {{icon:key}} shortcuts
        body = re.sub(r"\{\{link:(\w+)\}\}", lambda m: LINKS[m.group(1)], body)
        body = re.sub(r"\{\{icon:(\w+)\}\}", lambda m: ICONS[m.group(1)], body)
        body = body.replace("{{socials}}", socials())
        body = body.replace("{{christmas_eve_eve}}", christmas_eve_eve())
        body = re.sub(r"\{\{worldview_promo(?::(\w+))?\}\}", lambda m: worldview_promo(m.group(1)), body)
        body = re.sub(r"\{\{fasting_top:(\d+)\}\}", lambda m: fasting_top(m.group(1)), body)
        body = re.sub(r"\{\{fasting_bottom:(\d+)\}\}", lambda m: fasting_bottom(m.group(1)), body)
        body = body.replace("{{fasting_list}}", fasting_list()) if "{{fasting_list}}" in body else body
        body = body.replace("{{fasting_journal}}", fasting_journal()) if "{{fasting_journal}}" in body else body
        body = body.replace("{{fasting_booklet}}", fasting_booklet()) if "{{fasting_booklet}}" in body else body
        body = body.replace("{{nlt_notice}}", NLT_NOTICE)
        body = body.replace("{{share_icon}}", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')
        if "{{announcements}}" in body:
            for k, v in worship_guide_parts().items():
                body = body.replace("{{" + k + "}}", v)
        path = "/" if slug == "index" else f"/{slug}/"
        title = meta.get("title", SITE_NAME)
        full_title = SITE_NAME + " | Bowling Green, KY" if slug == "index" else f"{title} | {SITE_NAME}"
        # "<!-- seotitle: ... -->": the exact title for search results and shares (no site name added).
        if meta.get("seotitle"):
            full_title = meta["seotitle"]
        hero = re.search(r'class="hero-media"><img src="/(assets/img/[^"]+)"', body)
        og_image = f"{SITE_URL}/{hero.group(1) if hero else 'assets/img/baptism.jpg'}"
        # "<!-- image: /assets/img/... -->": the picture shown when the page is shared.
        if meta.get("image"):
            og_image = SITE_URL + meta["image"]
        html = LAYOUT.format(
            title=full_title,
            description=meta.get("description", ""),
            canonical=SITE_URL + path,
            site=SITE_NAME,
            site_url=SITE_URL,
            head_extra=meta.get("head", ""),
            og_image=og_image,
            # Message Notes stay unlisted (link only) while they're being tried out.
            robots='<meta name="robots" content="noindex">\n' if slug in ("404", "offline") or slug.startswith(("notes", "worship-guide", "app-", "fasting/booklet")) else "",
            ld="" if slug == "404" else structured_data(path, title),
            nav=render_nav(path),
            give=link_attrs(LINKS["give"]),
            menu_icon=ICONS["menu"],
            body=body.strip(),
            footer_cols=render_footer_cols(),
            socials=socials("plain"),
            maps=link_attrs(LINKS["maps"]),
        )
        if slug in ("index", "404"):
            out = ROOT / f"{slug}.html"
        else:
            out = ROOT / slug / "index.html"
        # The 404 page is shown at any address, so it keeps site-root links.
        # "<!-- layout: bare -->": no site header/footer (pages shown inside the RLC app,
        # which has its own top bar and tabs).
        if meta.get("layout") == "bare":
            html = re.sub(r'<a class="skip-link".*?</a>\n', "", html)
            html = re.sub(r'<header class="site-header">.*?</header>\n', "", html, flags=re.S)
            html = re.sub(r'<footer class="site-footer">.*?</footer>\n', "", html, flags=re.S)
            html = html.replace("<body>", '<body class="bare">', 1)
        html = version_assets(html)
        if slug != "404":
            html = relativize(html, len(out.relative_to(ROOT).parts) - 1)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        print("built", out.relative_to(ROOT))

    # Sitemap for search engines.
    slugs = [sl for sl, _ in entries if sl != "offline" and not sl.startswith(("notes", "worship-guide", "app-", "fasting/booklet"))]
    urls = ["/" if sl == "index" else f"/{sl}/" for sl in slugs if sl != "404"]
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{SITE_URL}{u}</loc><lastmod>{date.today().isoformat()}</lastmod></url>\n" for u in urls)
        + "</urlset>\n",
        encoding="utf-8",
    )
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /preview/\nDisallow: /_src/\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")

    # Old WordPress URLs that moved.
    redirects = {
        "prayer-2": "/prayer/",
        "weekly-guide": "/worship-guide/",
        "commonly-asked-questions": "/life-groups/#questions",
    }
    for old, new in redirects.items():
        out = ROOT / old / "index.html"
        canonical = SITE_URL + new if new.startswith("/") else new
        if new.startswith("/"):
            new = "../" + new.lstrip("/")
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(
            f'<!doctype html><meta charset="utf-8"><title>Redirecting…</title><meta name="robots" content="noindex">'
            f'<meta http-equiv="refresh" content="0; url={new}"><link rel="canonical" href="{canonical}">'
            f'<a href="{new}">Continue</a>\n',
            encoding="utf-8",
        )
        print("redirect", old, "->", new)


if __name__ == "__main__":
    build()
    # Keep the preview/ copy (for raw.githack.com test links) in sync.
    import make_preview  # noqa: E402,F401  (runs on import)
