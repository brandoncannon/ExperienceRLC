# Real Life Church website

The website for [Real Life Church](https://www.experiencerlc.com) in Bowling Green, KY. It's a plain static site (HTML, CSS and a little JavaScript), so it can be hosted anywhere: GitHub Pages, Netlify, Cloudflare Pages, or any web host.

## Editing pages

Don't edit the generated `*/index.html` files directly. Edit the source and rebuild:

- **Page content** lives in `_src/pages/`, one file per page. `new-here.html` becomes `/new-here/`.
- **Menu, footer, and shared links** (giving, app, social media, Church Center) are at the top of `_src/build.py`.
- **Styles** are in `assets/css/style.css`. Brand colors are the variables at the top.
- **Photos** are in `assets/img/`.

Then rebuild (needs Python 3, nothing to install):

```sh
python3 _src/build.py
```

Preview locally:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## URLs

Page addresses match the old WordPress site (`/new-here/`, `/leadership/`, `/kidslife/` and so on) so existing links and search results keep working. `/prayer-2/` now redirects to `/prayer/`.

## Daily Reading & SOAP (`/daily/`)

`/daily/` shows today's Bible Breakdown chapter (in the NLT, from Tyndale's NLT API) and that day's SOAP devotion. Readers can step back through earlier days, and `/daily/archive/` lists past SOAPs. It works from the visitor's own date, so nothing needs updating day to day as long as entries are written ahead.

- **Reading plan:** `daily/data/reading-plan.json`, one entry per date.
- **SOAPs:** `daily/data/soaps/YYYY-MM.json`, one file per month, keyed by date:
  ```json
  "2026-11-22": {
    "title": "Your devotion title",
    "verseRef": "1 Peter 1:3",
    "verse": "The key verse text...",
    "version": "NET",
    "observation": "...",
    "application": "...",
    "prayer": "..."
  }
  ```
  These are filled in automatically from SOAPs published on cannonstudybible.com by `_src/sync_soaps.py` (`.github/workflows/sync-soaps.yml`, every two hours). Use `\n\n` for a new paragraph inside a field. A date without an entry shows "coming soon"; future dates never show early.
- **Backup Bible text:** `daily/data/bible/` (World English Bible, public domain), used only if the NLT can't load.
- **Podcast, YouTube & blog links:** `daily/data/media.json`, filled in automatically three times a day by the GitHub Action in `.github/workflows/update-media.yml` (it runs `_src/update_media.py`). It matches each day's chapter to the episode/video whose title starts with that chapter. To run it right away: GitHub → **Actions** → *Update daily podcast & video links* → **Run workflow**.
- **Settings:** `assets/js/daily-config.js` (author name, NLT API key, translation for the "read in another translation" link).

## Membership course (`/membership/`)

A four-part membership course: (1) the Gospel and why membership matters, (2) vision and values, (3) the four commitments, (4) beliefs, leadership, and how to join. Page content is in `_src/pages/membership.html`; video scripts are in `docs/Membership Video Scripts.md`.

- **Videos:** each part has a `<div class="mb-video">` holding its YouTube embed. To swap a video, change the video ID in the `src`:
  ```html
  <div class="mb-video"><iframe src="https://www.youtube.com/embed/VIDEO_ID" title="Membership Part 1" allowfullscreen></iframe></div>
  ```
- **Form:** the "Fill out the membership form" button uses `membership_form` in `_src/build.py`. It points to the Church Center membership form.

## A Practical Guide to Fasting (`/fasting/`)

A nine-part guide to fasting, an assessment that suggests a type of fast, a fill-in fasting plan, and a 21-day journal. It reuses the course styles.

- **Front page:** `_src/pages/fasting.html`.
- **The nine parts:** `_src/pages/fasting/*.html`. Their order, titles and one-line summaries are in `FASTING_PARTS` in `_src/build.py`; `{{fasting_top:N}}` and `{{fasting_bottom:N}}` add each part's heading, part buttons and previous/next links.
- **21-day journal:** the days (reading, verse, thought, prayer, question) are in `_src/fasting-journal.json`; the page around them is `_src/pages/fasting/journal.html`. "Print the journal" prints one day per page with lines to write on.
- **Assessment:** the questions are in `_src/pages/fasting/assessment.html`; how answers become a suggestion is in `assets/js/fasting.js`.
- **Printable booklet:** `/fasting/booklet/` puts every part, the plan (as a write-in worksheet) and the journal on half-letter pages (5.5 × 8.5 in); its print styles are `assets/css/fasting-booklet.css`. The PDF linked from the guide is `assets/pdf/fasting-guide-booklet.pdf`. After changing the guide, rebuild and run `node _src/make_fasting_booklet.js` to refresh it (or open `/fasting/booklet/` in Chrome and print to PDF). Then run `python3 _src/impose_fasting_booklet.py` to refresh `assets/pdf/fasting-guide-booklet-print-ready.pdf`, the same pages arranged two to a side on letter paper for printing double-sided (flip on short edge), folding and stapling. It is 64 pages; keep it a multiple of 4 so it folds as a booklet (add or remove a Notes page in `_src/pages/fasting/booklet.html`).
- **Privacy:** the plan, assessment answers and journal entries are saved only in the reader's browser. Nothing is sent anywhere.
- **Bible quotations** are NLT and carry Tyndale's copyright notice (`NLT_NOTICE` in `_src/build.py`).

## Reconstructing a Biblical Worldview (`/worldview/`)

A free six-part course: (1) laying the foundation, (2–3) Geisler's 12 points that show Christianity is true, (4) the reliability and inerrancy of the Bible, (5) a game plan for filtering hard topics, (6) building a resilient faith. It uses the membership course styles.

- **Course page:** `_src/pages/worldview.html`, a list of the six lessons.
- **Lessons:** one page each, `_src/pages/worldview/lesson-1.html` through `lesson-6.html` (served at `/worldview/lesson-1/` and so on). Each has its video, a summary, a "Before moving on" question, and previous/next links.
- **Videos:** each lesson embeds its YouTube video (`youtube-nocookie.com/embed/VIDEO_ID`). Swap the ID to change one.
- **Sign-ups and lesson emails:** the sign-up box (course page) and the "I finished this lesson" box (each lesson) send to a Google Sheet that records progress and emails the person from Gmail. The sheet's web address goes in `assets/js/worldview-config.js`. Setup and how to edit the emails: `docs/Worldview Course Setup.md`; the Google script is `docs/worldview-course-apps-script.gs`.
- **Promotion:** `{{worldview_promo}}` (or `{{worldview_promo:seeker}}`) in any page adds the course banner; it's on Home, The Bible, Daily Reading and New Here, and defined in `worldview_promo()` in `_src/build.py`. A Sunday slide, printable handout cards (4 per letter page) and the QR code are in `docs/promo/`.
