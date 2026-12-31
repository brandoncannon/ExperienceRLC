"""Message Notes: turns each Sunday's notes in _src/notes/ into web pages.

Write one plain-text file per Sunday, named by its date (2026-11-15.txt).
It reads the way a printed handout does:

    Series: Thankful Anyway
    Part: 2 of 3
    Title: Thankful in the Middle
    Date: 2026-11-15
    Speaker: Pastor Brandon Cannon
    Video: https://...            (optional; add it once the message is posted)

    Big Idea: Gratitude isn't a feeling I wait for. It's a [choice] I make.

    An opening paragraph. Each line is its own paragraph.
    (Romans 1:16-17) The verse, typed the way you want it shown.
    (Philippians 4:6-7)            (reference only: the NLT text is filled in)
    (Hebrews 12:1-3 MSG) Text...   (another translation: put its short name after the reference)
    Principle: The main idea. People can share it or save it as a wallpaper.
    ### A small heading

    # (v6a) The first point, with a [blank] in it.
    Takeaway: A line to stand out, like "The Gospel gives us the ability to..."
    Quote: A line people can share or save as a phone wallpaper.
    - A bullet point

    ## Questions for Reflection
    - A Life Group question

    ## This Week
    Value: We love God                (the one church value that best fits the message:
                                       We love God, We see people, We make it better,
                                       We choose joy or We live to give)
    The weekly challenge.

    ## Promise Scripture             (the closing Scripture: its own box right after the last point)
    (Jeremiah 29:13) If you look for me wholeheartedly, [you will find me].

    ## Go Deeper                     (any other ## heading makes its own box)
    Link: Watch the bonus video | https://...
    Link: Read the article | https://...

Link: Button text | https://...  makes a button anywhere in the notes.
Link: Button text | /prayer/     links to a page on this site (opens in the same tab).
Label: Next steps                puts a small label above a group of buttons.
Card: Headline | One supporting line | /next-steps/check-in/
                                 makes a large card to tap, for the one link that
                                 matters most. A site page opens in the same tab.
Buttons, labels and cards show on the web page only; they aren't part of "Send my notes".
Notes can be for any date, not just Sundays (e.g. a Christmas Eve Eve service).

[Brackets] make a fill-in-the-blank, *stars* make italics.
[____] (brackets around underscores only) makes an open blank: people type their
own answer. It has no right answer, so it isn't checked, counted or shown by
"Show answers". It saves on the phone and is part of "Send my notes".

The first line with a blank before the points (the series idea) and each point
get a small Share button. It opens a picture to look at first, with Share and
Save buttons: the series graphic on top and the line, answer filled in, under it
(assets/js/notes.js).

In a point, a Label and Links at the very end come after the "My notes" box.

/notes/ shows the next message on or after today (then the newest); every file also gets its own page at
/notes/2026-11-15/. Scripture text comes from Tyndale's NLT API and is
saved in _src/notes/nlt-cache.json, so each passage is fetched only once.
"""
import html
import json
import re
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

SRC = Path(__file__).resolve().parent
NOTES = SRC / "notes"
CACHE = NOTES / "nlt-cache.json"
NLT_KEY = "362e29ab-dee0-4f7d-81fd-70d730331494"  # same key as assets/js/daily-config.js

NLT_NOTICE = (
    "Scripture quotations are taken from the <i>Holy Bible</i>, New Living Translation, "
    "copyright &copy;1996, 2004, 2015 by Tyndale House Foundation. Used by permission of "
    "Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved."
)


# ---------- Scripture ----------

def _load_cache():
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def nlt(ref, cache):
    """The passage as simple HTML (<p> with <sup> verse numbers), or "" if unavailable."""
    if ref in cache:
        return cache[ref]
    url = "https://api.nlt.to/api/passages?" + urllib.parse.urlencode({"ref": ref, "version": "NLT", "key": NLT_KEY})
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (site build)"})
        with urllib.request.urlopen(req, timeout=20) as r:
            raw = r.read().decode("utf-8")
    except Exception as e:  # noqa: BLE001 — a missing verse shouldn't stop the build
        print(f"  ! couldn't fetch {ref}: {e}")
        return ""
    m = re.search(r'<div id="bibletext".*?>(.*)</div>', raw, re.S)
    if not m or 'class="vn"' not in m.group(1):
        print(f"  ! no text for {ref}")
        return ""
    t = m.group(1)
    t = re.sub(r"<h[1-6][^>]*>.*?</h[1-6]>", " ", t, flags=re.S)       # headings
    t = re.sub(r'<span class="tn">(?:<span[^>]*>.*?</span>|.)*?</span>', "", t, flags=re.S)  # footnotes
    t = re.sub(r'<a class="a-tn">.*?</a>', "", t, flags=re.S)
    t = re.sub(r'<span class="vn">(\d+)</span>', "\x00\\1\x01", t)
    t = re.sub(r"<[^>]+>", " ", t)
    t = html.unescape(re.sub(r"\s+", " ", t)).strip()
    t = html.escape(t, quote=False).replace("\x00", "<sup>").replace("\x01", "</sup>")
    cache[ref] = f"<p>{t}</p>"
    return cache[ref]


# ---------- Reading the notes file ----------

def inline(text, blanks):
    """Escape text, then turn [answer] into a blank and *word* into italics."""
    out = html.escape(text, quote=False)

    def blank(m):
        blanks.append(m.group(1))
        ans = html.escape(m.group(1))
        return (
            f'<span class="blank" data-answer="{ans}" style="--len:{max(len(m.group(1)), 5)}"><input type="text" class="blank-input" '
            'aria-label="Fill in the blank" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></span>'
        )

    # [____] is an open blank: a line to type your own answer on, with no right answer.
    out = re.sub(
        r"\[_+\]",
        '<span class="n-open"><textarea class="n-open-input" rows="1" aria-label="Your answer" '
        'placeholder="Type your answer\u2026" autocomplete="off" enterkeyhint="done"></textarea></span>',
        out,
    )
    out = re.sub(r"\[([^\]]+)\]", blank, out)
    # Keep punctuation right after a blank on the same line as the blank
    # (otherwise a lone period or comma can wrap onto its own line on phones).
    out = re.sub(r'(<span class="blank"[^>]*><input[^>]*></span>)([.,;:!?\u201d\u2019)]+)', r'<span class="n-nowrap">\1\2</span>', out)
    return re.sub(r"\*([^*]+)\*", r"<em>\1</em>", out)


def plain(text):
    return re.sub(r"[\[\]*]", "", text)


def share_card_button(text, what):
    """A small Share button that makes a picture of this line with its answers filled in."""
    return (
        f'<button type="button" class="n-share-card" data-share-card="{html.escape(plain(text))}" data-share-what="{what}" '
        f'aria-label="Share {what} as a picture" title="Share as a picture">{ICON["share"]}</button>'
    )


# "(Romans 1:16-17) For I am not ashamed..." — a reference in parentheses, then the verse as you want it shown.
SCRIPTURE_LINE = re.compile(r"^\(((?:[1-3] ?)?[A-Z][A-Za-z]+(?: (?:of )?[A-Z][a-z]+)* ?\d+[:\d\w ,\-–]*)\)\s*(.*)$")


def parse(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    meta, i = {}, 0
    while i < len(lines) and lines[i].strip():
        k, _, v = lines[i].partition(":")
        meta[k.strip().lower()] = v.strip()
        i += 1
    msg = {"meta": meta, "intro": [], "points": [], "questions": [], "challenge": [], "extras": [], "talk_title": "Talk It Over"}
    target = msg["intro"]
    section = None
    for line in lines[i:]:
        s = line.strip()
        if not s:
            continue
        low = s.lower()
        ref = SCRIPTURE_LINE.match(s)
        if low.startswith(("big idea:", "principle:")):
            label, _, text = s.partition(":")
            target.append(("bigidea", (label.strip(), text.strip())))
        elif s.startswith("### "):
            target.append(("heading", s[4:].strip()))
        elif s.startswith("## "):
            section = s[3:].strip().lower()
            if "question" in section or "talk" in section:
                msg["talk_title"] = s[3:].strip()
                section = "talk"
                target = msg["questions"]
            elif "this week" in section or "challenge" in section:
                target = msg["challenge"]
            else:
                extra = {"title": s[3:].strip(), "items": []}
                msg["extras"].append(extra)
                section = None
                target = extra["items"]
        elif s.startswith("# "):
            section = None
            point = {"title": s[2:].strip(), "items": []}
            msg["points"].append(point)
            target = point["items"]
        elif low.startswith("card:") and s.count("|") >= 2:
            head, text, url = (x.strip() for x in s.split(":", 1)[1].rsplit("|", 2))
            target.append(("card", (head, text, url)))
        elif low.startswith("label:"):
            target.append(("label", s.split(":", 1)[1].strip()))
        elif low.startswith("link:") and ("http" in s or re.search(r"\|\s*/", s)):
            label, _, url = s.split(":", 1)[1].partition("|")
            if not url.strip():
                label, url = "Open link", label
            target.append(("link", (label.strip(), url.strip())))
        elif low.startswith("value:"):
            msg["value"] = s.split(":", 1)[1].strip()
        elif section == "talk":
            target.append(s.lstrip("- ").strip())
        elif low.startswith("scripture:"):
            target.append(("scripture", (s.split(":", 1)[1].strip(), "")))
        elif ref:
            target.append(("scripture", (ref.group(1).strip(), ref.group(2).strip())))
        elif low.startswith("takeaway:"):
            target.append(("takeaway", s.split(":", 1)[1].strip()))
        elif low.startswith("quote:"):
            target.append(("quote", s.split(":", 1)[1].strip()))
        elif s.startswith("- "):
            target.append(("bullet", s[2:].strip()))
        else:
            target.append(("p", s))
    return msg


# ---------- Writing the page ----------

ICON = {
    "share": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    "pen": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
    "image": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 18h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    "insta": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>',
    "moon": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    "text": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 19 8 5h2l5 14h-2.2l-1.3-3.8H6.5L5.2 19H3zm4.2-5.8h3.6L9 7.9l-1.8 5.3zM16 19l3-8h1.6l3 8H22l-.7-2h-3l-.7 2H16zm2.1-3.4h2.2l-1.1-3.1-1.1 3.1z"/></svg>',
    "eye": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    "compass": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="m15.9 8.1-2.2 5.6-5.6 2.2 2.2-5.6z"/></svg>',
    "play": '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>',
}


# The five values (from the Next Steps page) and the part of the mission statement
# ("know God, grow in freedom, and share Christ in everyday life") each one lives out.
VALUES = {
    "we love god": ("We love God", "Know God", "Daily time in the Word and prayer, and a public yes to Jesus in baptism.", "spend time with Him every day."),
    "we see people": ("We see people", "Share Christ", "Real community in a Life Group, and noticing the people around you who need Jesus and a friend.", "notice someone who needs Jesus and a friend."),
    "we make it better": ("We make it better", "Grow in freedom", "Using your gifts to serve, and getting equipped so what you do keeps improving.", "use your gifts to serve."),
    "we choose joy": ("We choose joy", "Grow in freedom", "Regular gratitude, rest, and celebration, even when circumstances are hard.", "choose gratitude, even when it's hard."),
    "we live to give": ("We live to give", "Share Christ", "Generous giving of your money, your time, and your life so others can follow Jesus.", "give generously so others can follow Jesus."),
}


def share_buttons():
    """Share, Instagram and wallpaper buttons for a quotable line."""
    return (
        f'<button type="button" class="n-chip" data-share-quote>{ICON["share"]}Share</button>'
        f'<button type="button" class="n-chip" data-instagram>{ICON["insta"]}Share on Instagram</button>'
        f'<button type="button" class="n-chip" data-wallpaper>{ICON["image"]}Save as wallpaper</button>'
    )


def render_items(items, blanks, cache, point_id, share_idea=False):
    out, bullets = [], []
    mynote = ""
    if point_id:
        mynote = (
            f'<div class="n-mynote"><label class="n-note-label" for="note-{point_id}">{ICON["pen"]}My notes</label>'
            f'<textarea id="note-{point_id}" class="n-note-input" data-note="{point_id}" rows="2" placeholder="Write anything that stands out to you…"></textarea></div>'
        )
    # A label and links that end a point (the online next steps) go below "My notes".
    tail = len(items)
    while tail and items[tail - 1][0] in ("label", "link"):
        tail -= 1
    if tail == 0:
        tail = len(items)

    def flush():
        if bullets:
            out.append("<ul class=\"n-bullets\">" + "".join(f"<li data-keep>{b}</li>" for b in bullets) + "</ul>")
            bullets.clear()

    for idx, (kind, text) in enumerate(items):
        if kind != "bullet":
            flush()
        if idx == tail and mynote:
            out.append(mynote)
            mynote = ""
        if kind == "p":
            share = ""
            # The series idea: the first line with a blank, before the points.
            if share_idea and re.search(r"\[[^\]]*[^\]_][^\]]*\]", text):
                share, share_idea = share_card_button(text, "this"), False
            out.append(f"<p data-keep>{inline(text, blanks)}{share}</p>")
        elif kind == "heading":
            out.append(f'<h3 class="n-sub" data-keep>{inline(text, blanks)}</h3>')
        elif kind == "takeaway":
            out.append(
                f'<div class="n-takeaway" data-quote="{html.escape(plain(text))}"><p data-keep>{inline(text, blanks)}</p>'
                f'<p class="n-actions">{share_buttons()}</p></div>'
            )
        elif kind == "bigidea":
            label, idea = text
            out.append(
                f'<section class="n-bigidea" data-quote="{html.escape(plain(idea))}"><p class="n-label">{html.escape(label)}</p>'
                f'<p class="n-big" data-keep>{inline(idea, blanks)}</p><p class="n-actions">{share_buttons()}</p></section>'
            )
        elif kind == "bullet":
            bullets.append(inline(text, blanks))
        elif kind == "card":
            head, words, url = text
            new_tab = "" if url.startswith("/") else ' target="_blank" rel="noopener"'
            out.append(
                f'<a class="n-card" href="{html.escape(url)}"{new_tab}><span class="n-card-icon" aria-hidden="true">{ICON["compass"]}</span>'
                f'<span class="n-card-text"><strong>{html.escape(head)}</strong><small>{html.escape(words)}</small></span>'
                f'<span class="n-card-go" aria-hidden="true">Start &rarr;</span></a>'
            )
        elif kind == "label":
            out.append(f'<p class="n-label" style="margin:22px 0 -2px">{html.escape(text)}</p>')
        elif kind == "link":
            label, url = text
            # A page on this site ("/prayer/") opens in the same tab; anything else in a new one.
            new_tab = "" if url.startswith("/") else ' target="_blank" rel="noopener"'
            out.append(
                f'<a class="n-link" href="{html.escape(url)}"{new_tab}>'
                f'<span>{html.escape(label)}</span><span class="n-link-go" aria-hidden="true">&rarr;</span></a>'
            )
        elif kind == "quote":
            q = html.escape(text)
            out.append(
                f'<figure class="n-quote" data-quote="{q}"><blockquote>{q}</blockquote>'
                f'<figcaption>{share_buttons()}</figcaption></figure>'
            )
        elif kind == "scripture":
            ref, words = text
            if words:
                has_blank = "[" in words
                body = f'<p{" data-keep" if has_blank else ""}>{inline(words, blanks)}</p>'
            else:
                body = nlt(ref, cache) or '<p class="n-muted">Open it in your Bible app.</p>'
            # "(Hebrews 12:1-3 MSG)" marks another translation; NLT is the default.
            m = re.match(r"^(.*\d)\s+(MSG|ESV|NIV|NKJV|KJV|CSB|NASB|NET|AMP)$", ref)
            ref, version = (m.group(1), m.group(2)) if m else (ref, "NLT")
            if not words:
                version = "NLT"
            link = "https://www.biblegateway.com/passage/?" + urllib.parse.urlencode({"search": ref, "version": version})
            out.append(
                f'<div class="n-scripture"><p class="n-ref" data-keep><a href="{link}" target="_blank" rel="noopener">{html.escape(ref)}</a> <span>{version}</span></p>'
                f'<div class="n-verse">{body}</div></div>'
            )
    flush()
    out.append(mynote)
    return "".join(out)


def render(msg, cache, all_msgs):
    m = msg["meta"]
    blanks = []
    when = date.fromisoformat(m["date"])
    pretty = f"{when:%B} {when.day}, {when.year}"

    points = []
    intro = render_items(msg["intro"], blanks, cache, "intro", share_idea=True)
    heads = [x[1] for x in msg["intro"] if x[0] == "heading"]
    lead = re.sub(r"\s*(…|\.\.\.)$", "", plain(heads[-1])) if heads and re.search(r"(…|\.\.\.)$", heads[-1]) else ""
    for n, p in enumerate(msg["points"], 1):
        t = p["title"]
        tag = re.match(r"\((v[\w-]+)\)\s*", t)
        chip = f'<span class="n-vtag">{html.escape(tag.group(1))}</span>' if tag else ""
        if tag:
            t = t[tag.end():]
        # Share button for a point with a blank. A point that finishes the heading
        # above the points ("God is with us…" + "by His [presence].") shares as one sentence.
        share = ""
        if "[" in t:
            said = re.sub(r"^\(v[^)]*\)\s*", "", t)
            if lead and said[:1].islower():
                said = f"{lead} {said}"
            share = share_card_button(said, f"point {n}")
        points.append(
            f'<section class="n-point" id="point-{n}" data-point="{n}"><h2><span class="n-num" aria-hidden="true">{n}</span>'
            f'<span class="n-title">{chip}{inline(t, blanks)}</span>{share}</h2>'
            f'{render_items(p["items"], blanks, cache, str(n))}</section>'
        )

    questions = ""
    if msg["questions"]:
        links = [q for q in msg["questions"] if isinstance(q, tuple)]
        msg["questions"] = [q for q in msg["questions"] if not isinstance(q, tuple)]
        qs = "".join(f"<li>{inline(q, blanks)}</li>" for q in msg["questions"])
        if links:
            msg["extras"].append({"title": "More", "items": links})
        questions = (
            f'<details class="n-panel" id="talk"><summary><span><span class="n-label">For Life Groups &amp; family</span>{html.escape(msg["talk_title"])}</span>'
            f'<span class="n-count">{len(msg["questions"])} questions</span></summary><ol class="n-questions">{qs}</ol></details>'
        )

    challenge = ""
    if msg["challenge"]:
        days = []
        for k in range(1, 8):
            d = when + timedelta(days=k)
            days.append(
                f'<label class="n-day"><input type="checkbox" data-day="{d.isoformat()}"><span><b>{d:%a}</b>{d.day}</span></label>'
            )
        text = render_items(msg["challenge"], blanks, cache, None)
        # The challenge follows the message through the one church value that fits it
        # best (Brandon, Dec 31), shown as one line above the challenge. With no
        # "Value:" line it is "We see people".
        v = VALUES.get(msg.get("value", "we see people").lower().rstrip(".")) or VALUES["we see people"]
        value = f'<p class="n-value"><strong>{html.escape(v[0])}:</strong> {html.escape(v[3])}</p>'
        challenge = (
            '<section class="n-panel n-challenge" id="this-week"><p class="n-label">This week\u2019s challenge</p>'
            f'{value}{text}<div class="n-days" role="group" aria-label="Days you did it">{"".join(days)}</div>'
            '<p class="n-muted n-streak" aria-live="polite"></p></section>'
        )

    def boxes(xs):
        return "".join(
            f'<section class="n-panel n-extra"><p class="n-label">{html.escape(x["title"])}</p>'
            f'{render_items(x["items"], blanks, cache, None)}</section>'
            for x in xs if x["items"]
        )

    # "## Promise Scripture" (or any "## Closing ...") ends the message, so its box
    # comes right after the last point, ahead of this week's challenge.
    is_closing = lambda x: re.search(r"promise|closing", x["title"], re.I)  # noqa: E731
    closing = boxes([x for x in msg["extras"] if is_closing(x)])
    extras = boxes([x for x in msg["extras"] if not is_closing(x)])

    video = ""
    if m.get("video"):
        video = f'<a class="btn btn-tint btn-sm n-watch" href="{html.escape(m["video"])}" target="_blank" rel="noopener">{ICON["play"]}Watch this message</a>'

    others = [x for x in all_msgs if x["meta"]["date"] != m["date"]]
    past = ""
    if others:
        items = "".join(
            f'<li><a href="/notes/{x["meta"]["date"]}/">{html.escape(plain(x["meta"].get("title", "")))}</a>'
            f'<small>{html.escape(x["meta"].get("series", ""))} · {date.fromisoformat(x["meta"]["date"]):%B %-d, %Y}</small></li>'
            for x in others[:8]
        )
        past = f'<section class="n-past"><h2>Earlier messages</h2><ul class="archive-list">{items}</ul></section>'

    part = f'<span class="n-part">{html.escape(m["part"])}</span>' if m.get("part") else ""

    # Series graphic (assets/img/series/) and its two colors: "Colors: background, text".
    art, banner, theme, hero_cls = "", "", "", "n-hero"
    if m.get("art"):
        art = f'<img class="n-art" src="/assets/img/series/{html.escape(m["art"])}" alt="{html.escape(m.get("series", ""))} series graphic">'
        hero_cls += " has-art"
    # The full series graphic as the header background; the title sits below its logo.
    if m.get("banner"):
        banner = f'<img class="n-banner" src="/assets/img/series/{html.escape(m["banner"])}" alt="">'
        hero_cls += " has-banner"
        if "has-art" not in hero_cls:
            hero_cls += " has-art"  # use the series colors behind the graphic
    colors = [c.strip() for c in m.get("colors", "").split(",") if re.fullmatch(r"#[0-9a-fA-F]{6}", c.strip())]
    if len(colors) == 2:
        theme = f' style="--s-bg:{colors[0]};--s-fg:{colors[1]}"'

    # Weeks with no fill-in blanks (e.g. "At the Movies") skip the blank counter and tip.
    reveal = (f'<button type="button" class="n-tool" data-reveal aria-pressed="false">{ICON["eye"]}<span data-reveal-label>Show answers</span></button>' if blanks else "")
    progress = (f'<span class="n-progress" aria-live="polite"><b data-filled>0</b> of {len(blanks)} blanks filled</span>'
                if blanks else "")
    hint = ('<p class="n-hint">Tap a blank to fill it in. It turns green when it matches. Everything you type saves on this phone.</p>'
            if blanks else '<p class="n-hint">Everything you type saves on this phone.</p>')
    body = f"""
<div class="notes{' has-theme' if theme else ''}"{theme} data-date="{m['date']}" data-title="{html.escape(plain(m.get('title', '')))}" data-series="{html.escape(m.get('series', ''))}" data-speaker="{html.escape(m.get('speaker', ''))}">
<section class="{hero_cls}">
  {banner}
  <div class="wrap-narrow">
    {art}
    <p class="n-series"><span>{html.escape(m.get('series', ''))}</span>{part}</p>
    <h1>{html.escape(plain(m.get('title', '')))}</h1>
    <p class="n-meta">{html.escape(m.get('speaker', ''))} · {pretty}</p>
    {video}
  </div>
</section>

<div class="n-tools" role="toolbar" aria-label="Notes settings">
  <div class="wrap-narrow">
    {progress}
    <span class="n-tool-buttons">
{reveal}
      <button type="button" class="n-tool" data-textsize aria-label="Text size">{ICON['text']}<span>Size</span></button>
      <button type="button" class="n-tool" data-lights aria-pressed="false" aria-label="Dark mode">{ICON['moon']}<span>Dark</span></button>
    </span>
  </div>
</div>

<div class="wrap-narrow n-body">
  {hint}
  <div class="n-intro">{intro}</div>
  {''.join(points)}{closing}
  {challenge}
  {extras}
  {questions}

  <section class="n-panel n-nextstep" id="next-step">
    <p class="n-label">My next step</p>
    <h2 class="n-panel-title">What's one step you'll take this week?</h2>
    <p class="n-muted n-step-chosen" data-step-chosen hidden></p>
    <ul class="n-steps-list"><li><a class="n-step" href="https://experiencerlc.churchcenter.com/people/forms/443983" target="_blank" rel="noopener" data-step="yes"><span><strong>I said yes to Jesus</strong><small>Let us know so we can celebrate and help you take the next step.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="/water-baptism/" data-step="baptism"><span><strong>Get baptized</strong><small>Go public with your faith.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="https://experiencerlc.churchcenter.com/groups" target="_blank" rel="noopener" data-step="group"><span><strong>Join a Life Group</strong><small>Talk this message over with friends.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="/serve/" data-step="serve"><span><strong>Serve on a Dream Team</strong><small>Use your gifts to make a difference.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="/give/" data-step="give"><span><strong>Give</strong><small>Be part of what God is doing through RLC.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="https://www.brandoncannon.com/how-to-share-your-faith/" target="_blank" rel="noopener" data-step="share"><span><strong>Share my faith</strong><small>Invite someone, or learn how to share the Gospel.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li><li><a class="n-step" href="/next-steps/check-in/" data-step="unsure"><span><strong>I'm not sure yet</strong><small>Take the 5-minute check-in to find your next step.</small></span><span class="n-step-go" aria-hidden="true">&rarr;</span></a></li></ul>
  </section>

  <section class="n-panel n-ask" id="ask">
    <p class="n-label">Ask a question</p>
    <p>Have a question about this message? Ask Pastor Brandon. We copy the message title for you to paste in.</p>
    <a class="btn btn-dark btn-sm" href="https://experiencerlc.churchcenter.com/people/forms/608530" target="_blank" rel="noopener" data-ask>Ask a question</a>
  </section>

  <section class="n-panel n-send" id="send">
    <p class="n-label">Keep your notes</p>
    <p>Send your filled-in notes to yourself by email or text, or save them in your Notes app.</p>
    <div class="btn-row">
      <button class="btn btn-dark btn-sm" type="button" data-send-notes>Send my notes</button>
      <button class="btn btn-outline btn-sm" type="button" data-copy-notes>Copy</button>
    </div>
    <p class="n-mine-link"><a href="/notes/mine/">See all my notes from every week &rarr;</a></p>
    <p class="n-muted n-status" role="status" aria-live="polite"></p>
  </section>

  <section class="n-respond">
    <h2>Take a next step</h2>
    <div class="n-respond-grid">
      <a href="{{{{link:connect_card}}}}" target="_blank" rel="noopener"><b>I said yes to Jesus</b><span>Let us know so we can celebrate and help.</span></a>
      <a href="/water-baptism/"><b>Get baptized</b><span>Sign up for the next baptism Sunday.</span></a>
      <a href="/prayer/"><b>Ask for prayer</b><span>Our prayer team would love to pray with you.</span></a>
      <a href="{{{{link:groups}}}}" target="_blank" rel="noopener"><b>Join a Life Group</b><span>Talk this message over with friends.</span></a>
    </div>
  </section>

  <p class="n-muted n-copyright">{NLT_NOTICE}</p>
  {past}
</div>
<dialog class="n-wall" aria-label="Phone wallpaper">
  <p class="n-wall-tip">Press and hold the image to save it, then set it as your lock screen.</p>
  <img alt="">
  <div class="btn-row"><button type="button" class="btn btn-dark btn-sm" data-wall-share hidden>Share</button><button type="button" class="btn btn-dark btn-sm" data-wall-save>Save image</button><a class="btn btn-outline btn-sm" data-wall-insta href="https://www.instagram.com/" target="_blank" rel="noopener" hidden>Open Instagram</a><button type="button" class="btn btn-outline btn-sm" data-wall-close>Close</button></div>
</dialog>
</div>
<script src="/assets/js/notes.js"></script>
"""
    title = plain(m.get("title", "Message Notes"))
    desc = f"Notes for “{title}” from {m.get('series', '')} at Real Life Church, {pretty}."
    head = '<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">'
    return f"<!-- title: {title} -->\n<!-- description: {desc} -->\n<!-- head: {head} -->\n" + body


def mine_page(msgs):
    """/notes/mine/: everything this person has typed, from every week, read from
    their own phone (assets/js/my-notes.js). The list below gives each week's title
    and points for weeks saved before notes.js began keeping its own copy."""
    def blanked(t):
        t = re.sub(r"^\((v[\w-]+)\)\s*", r"(\1) ", t)
        return re.sub(r"\*", "", re.sub(r"\[[^\]]+\]", "_____", t))
    index = [
        {
            "date": x["meta"]["date"],
            "title": plain(x["meta"].get("title", "")),
            "series": x["meta"].get("series", ""),
            "part": x["meta"].get("part", ""),
            "points": [blanked(pt["title"]) for pt in x["points"]],
        }
        for x in msgs
    ]
    data = json.dumps(index, ensure_ascii=False).replace("</", "<\\/")
    body = f"""
<section class="page-hero plain n-mine-hero">
  <div class="wrap-narrow">
    <span class="eyebrow">Message Notes</span>
    <h1>My Notes</h1>
    <p>Everything you've written in the Message Notes on this phone, from every week, in one place.</p>
  </div>
</section>
<div class="wrap-narrow n-mine" data-my-notes>
  <div class="n-mine-tools" hidden>
    <button class="btn btn-dark btn-sm" type="button" data-send-all>Send all my notes</button>
    <button class="btn btn-outline btn-sm" type="button" data-copy-all>Copy</button>
    <p class="n-muted n-status" role="status" aria-live="polite"></p>
  </div>
  <div data-mine-list></div>
  <div class="n-panel n-mine-empty" data-mine-empty hidden>
    <h2 class="n-panel-title">No notes on this phone yet</h2>
    <p>Open this week's Message Notes and fill in a blank or write in a "My notes" box. It shows up here automatically.</p>
    <a class="btn btn-dark btn-sm" href="/notes/">Open this week's notes</a>
  </div>
  <p class="n-muted n-mine-privacy">Your notes are saved only on this phone, in this app or browser. Nobody else can see them. Clearing your browser history erases them, so use "Send all my notes" to keep a copy.</p>
</div>
<script type="application/json" id="notes-index">{data}</script>
<script src="/assets/js/my-notes.js"></script>
"""
    return "<!-- title: My Notes -->\n<!-- description: Everything you've written in the Real Life Church Message Notes, from every week. -->\n" + body


def pages():
    """[(slug, page source)] for build.py: /notes/ (newest) and /notes/<date>/ for each."""
    files = sorted(NOTES.glob("[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].txt"), reverse=True)
    if not files:
        return []
    cache = _load_cache()
    msgs = [parse(f) for f in files]
    out = [(f"notes/{x['meta']['date']}", render(x, cache, msgs)) for x in msgs]
    # /notes/ is the next message on or after today (Central), so a midweek service
    # (Christmas Eve Eve) doesn't replace Sunday's notes early. The small script
    # moves to the next one once a date has passed, with no rebuild needed.
    today = (datetime.now(timezone.utc) - timedelta(hours=6)).date().isoformat()
    upcoming = [x for x in msgs if x["meta"]["date"] >= today]
    current = upcoming[-1] if upcoming else msgs[0]
    dates = sorted(x["meta"]["date"] for x in msgs)
    pick = (
        "<script>(function(){var d=%s,c='%s',t=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago'}).format(new Date()),"
        "n=null;for(var i=0;i<d.length;i++){if(d[i]>=t){n=d[i];break}}if(!n)n=d[d.length-1];"
        "if(n!==c)location.replace('./'+n+'/'+location.search+location.hash)})();</script>"
    ) % (json.dumps(dates), current["meta"]["date"])
    page = render(current, cache, msgs)
    # Put the script right after the page's settings comments at the top
    # (<!-- title -->, <!-- description -->, <!-- head -->), whatever follows them.
    front = re.match(r"(?:\s*<!--.*?-->)+", page, re.S)
    cut = front.end() if front else 0
    out.insert(0, ("notes", page[:cut] + "\n" + pick + page[cut:]))
    out.append(("notes/mine", mine_page(msgs)))
    CACHE.write_text(json.dumps(cache, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return out
