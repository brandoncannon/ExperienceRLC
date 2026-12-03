# Reconstructing a Biblical Worldview: sign-ups and lesson emails

When someone signs up on the course page, or taps **I finished this lesson** at the bottom of a lesson, the website sends it to a Google Sheet. The sheet records it and sends the person an email from your Gmail:

| When | Email they get | Button in the email |
|---|---|---|
| They sign up | Welcome | Start Lesson 1 |
| They finish Lesson 1–5 | Encouragement, things to try this week, resources | Start the next lesson |
| They finish Lesson 6 | Congratulations and next steps | Find a Life Group |

You also get an email when someone signs up and when someone finishes the whole course (you can turn either off).

The links in the emails remember the person, so they can start on a phone and finish on a computer.

## One-time setup (about 10 minutes, on a computer)

1. **Make the sheet.** Go to [sheets.new](https://sheets.new) while signed in to the Google account the emails should come from. Name it something like *Worldview Course*.
2. **Open Apps Script.** In the sheet: **Extensions → Apps Script**.
3. **Paste the script.** Delete what's in the editor. Copy everything in [`docs/worldview-course-apps-script.gs`](worldview-course-apps-script.gs) (on GitHub, use the **Copy raw file** button) and paste it in. Click **Save** (the disk icon).
4. **Run setup.** In the toolbar, choose **setup** from the function menu and click **Run**. Google asks for permission:
   - Click **Review permissions** and choose your account.
   - If you see "Google hasn't verified this app," click **Advanced → Go to (your project) (unsafe)**. It's your own script, so this is expected.
   - Click **Allow**. It needs your sheet (to record people) and Gmail (to send the emails).

   Back in the sheet you'll now see four tabs: **Students**, **Activity**, **Settings**, and **Emails**.
5. **Publish it.** In Apps Script: **Deploy → New deployment**. Click the gear next to "Select type" and choose **Web app**. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone

   Click **Deploy**, then copy the **Web app URL** (it ends in `/exec`).
6. **Send that URL to Claude** (or paste it into `assets/js/worldview-config.js` yourself, between the quotes), and rebuild the site.

That's it. The site can go live once the URL is in.

## Every day use

- **Students tab:** everyone who signed up, when, and the date they finished each lesson.
- **Activity tab:** a running log of sign-ups, finished lessons, and emails sent.
- **Emails tab:** the wording of every email. Edit it right in the sheet; the next email sent uses your new wording.
  - `{first_name}` becomes the person's first name.
  - A blank line starts a new paragraph. Lines that start with `- ` become a bulleted list.
  - Web addresses turn into links automatically.
  - **Button text** and **Button link** set the button at the bottom. Links that start with `/` go to the church website.
- **Settings tab:** who the email comes from, your sign-off, where your notices go, and whether you get them.

**To see what the emails look like,** in Apps Script choose **sendTestEmails** and click **Run**. All seven emails come to you.

## Good to know

- **Gmail sending limit:** about 100 emails a day on a regular Gmail account, 1,500 on Google Workspace. Each sign-up or finished lesson is one email, plus your notices.
- **Changing the script later:** after you change the code (not the sheet), go to **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same. Editing the Emails or Settings tabs never needs this.
- **People don't have to sign up.** Anyone can skip and watch. If they don't sign up, nothing is recorded and no emails are sent, but their checkmarks still show in their own browser.
- **Replies** to the emails come to the Gmail account that runs the script, unless you set a **Reply-to email** in Settings.
