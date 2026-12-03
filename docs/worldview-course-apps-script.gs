/**
 * Reconstructing a Biblical Worldview: sign-ups, progress and lesson emails.
 *
 * Lives in a Google Sheet (Extensions > Apps Script). The website sends it:
 *   - "signup":   someone started the course (name + email)
 *   - "complete": someone tapped "I finished this lesson"
 *   - "status":   look up a person's progress (when they open a link from an email)
 * It records everything in the sheet and sends the emails from your Gmail.
 *
 * Setup steps are in "docs/Worldview Course Setup.md". In short:
 *   1. Paste this whole file into Apps Script and save.
 *   2. Run "setup" once (it makes the tabs and fills in the starter emails).
 *   3. Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 *   4. Send the web app URL to be added to the website.
 *
 * Edit email wording in the "Emails" tab and settings in the "Settings" tab;
 * no code changes needed.
 */

var LESSONS = 6;
var STUDENT_HEADERS = ['ID', 'Name', 'Email', 'Signed up'];
for (var i = 1; i <= LESSONS; i++) STUDENT_HEADERS.push('Lesson ' + i);
STUDENT_HEADERS.push('Last activity');

// ---------------------------------------------------------------- web app

function doGet() {
  return ContentService.createTextOutput('Reconstructing a Biblical Worldview: sign-up service is running.');
}

function doPost(e) {
  var out;
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.website) return json({ ok: true }); // spam trap: a hidden field people never fill in
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (data.action === 'signup') out = signup(data);
      else if (data.action === 'complete') out = complete(data);
      else if (data.action === 'status') out = status(data);
      else out = { ok: false, error: 'Unknown action' };
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    log('', '', 'Error: ' + err);
    out = { ok: false, error: String(err) };
  }
  return json(out);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------- actions

function signup(data) {
  var name = clean(data.name, 80);
  var email = clean(data.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };

  var found = findBy('Email', email);
  if (found) {
    touch(found.row);
    log(found.name, email, 'Came back and signed up again');
    return { ok: true, id: found.id, name: found.name || name, done: found.done };
  }

  var sheet = tab('Students');
  var id = Utilities.getUuid();
  var row = [id, name, email, new Date()];
  for (var i = 1; i <= LESSONS; i++) row.push('');
  row.push(new Date());
  sheet.appendRow(row);
  log(name, email, 'Signed up');

  var person = { id: id, name: name, email: email };
  if (!data.quiet) sendLessonEmail('Welcome', person);
  if (setting('Email me when someone signs up') === 'Yes') {
    notify('New sign-up: ' + (name || email), (name || '(no name)') + ' <' + email + '> just started Reconstructing a Biblical Worldview.');
  }
  return { ok: true, id: id, name: name, done: [] };
}

function complete(data) {
  var lesson = parseInt(data.lesson, 10);
  if (!(lesson >= 1 && lesson <= LESSONS)) return { ok: false, error: 'Unknown lesson' };
  var found = findBy('ID', clean(data.id, 60));
  if (!found) return { ok: false, error: 'not_found' };

  var sheet = tab('Students');
  var col = STUDENT_HEADERS.indexOf('Lesson ' + lesson) + 1;
  var already = sheet.getRange(found.row, col).getValue();
  if (!already) {
    sheet.getRange(found.row, col).setValue(new Date());
    touch(found.row);
    log(found.name, found.email, 'Finished Lesson ' + lesson);
    sendLessonEmail('Lesson ' + lesson, found);
    found.done.push(lesson);
    if (lesson === LESSONS && setting('Email me when someone finishes the course') === 'Yes') {
      notify((found.name || found.email) + ' finished the course!', (found.name || '(no name)') + ' <' + found.email + '> just finished all six lessons of Reconstructing a Biblical Worldview.');
    }
  }
  return { ok: true, id: found.id, name: found.name, done: found.done };
}

function status(data) {
  var found = findBy('ID', clean(data.id, 60));
  if (!found) return { ok: false, error: 'not_found' };
  return { ok: true, id: found.id, name: found.name, done: found.done };
}

// ---------------------------------------------------------------- email

function sendLessonEmail(key, person) {
  var rows = tab('Emails').getDataRange().getValues();
  var tpl = null;
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]).trim() === key) tpl = rows[i];
  if (!tpl || !String(tpl[1]).trim()) return;

  var site = String(setting('Website') || 'https://www.experiencerlc.com').replace(/\/+$/, '');
  var first = String(person.name || '').trim().split(/\s+/)[0] || 'friend';
  var fill = function (s) { return String(s || '').replace(/\{first_name\}/g, first); };
  var subject = fill(tpl[1]);
  var message = fill(tpl[2]);
  var buttonText = String(tpl[3] || '').trim();
  var buttonLink = String(tpl[4] || '').trim();
  if (buttonLink && buttonLink.charAt(0) === '/') buttonLink = site + buttonLink;
  // Course links carry the person's ID, so the website remembers them on any device.
  if (buttonLink.indexOf('/worldview/') !== -1) buttonLink += (buttonLink.indexOf('?') === -1 ? '?' : '&') + 'u=' + person.id;

  var signOff = String(setting('Sign-off') || '');
  var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#2b2b2b;max-width:560px">'
    + toHtml(message)
    + (buttonText && buttonLink ? '<p style="margin:28px 0"><a href="' + esc(buttonLink) + '" style="background:#153c5d;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px;display:inline-block">' + esc(buttonText) + '</a></p>' : '')
    + (signOff ? '<p>' + esc(signOff).replace(/\n/g, '<br>') + '</p>' : '')
    + '<p style="font-size:13px;color:#777;margin-top:32px">You\'re getting this because you signed up for Reconstructing a Biblical Worldview at '
    + '<a href="' + esc(site) + '/worldview/" style="color:#3f6f92">' + esc(site.replace(/^https?:\/\//, '')) + '/worldview/</a>. '
    + 'Just reply if you\'d rather not get these emails.</p></div>';
  var text = message + (buttonText && buttonLink ? '\n\n' + buttonText + ': ' + buttonLink : '') + (signOff ? '\n\n' + signOff : '');

  try {
    var opts = { to: person.email, subject: subject, htmlBody: html, body: text, name: String(setting('From name') || 'Real Life Church') };
    var replyTo = String(setting('Reply-to email') || '').trim();
    if (replyTo) opts.replyTo = replyTo;
    MailApp.sendEmail(opts);
    log(person.name, person.email, 'Sent email: ' + key);
  } catch (err) {
    log(person.name, person.email, 'Could not send email "' + key + '": ' + err);
  }
}

function toHtml(message) {
  var blocks = String(message).replace(/\r/g, '').split(/\n\s*\n/);
  return blocks.map(function (b) {
    var lines = b.split('\n').filter(function (l) { return l.trim(); });
    if (lines.length && lines.every(function (l) { return /^\s*-\s+/.test(l); })) {
      return '<ul style="padding-left:20px">' + lines.map(function (l) { return '<li style="margin-bottom:6px">' + linkify(esc(l.replace(/^\s*-\s+/, ''))) + '</li>'; }).join('') + '</ul>';
    }
    return '<p>' + linkify(esc(lines.join('\n'))).replace(/\n/g, '<br>') + '</p>';
  }).join('');
}

function linkify(s) {
  return s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:)])/g, '<a href="$1" style="color:#3f6f92">$1</a>');
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function notify(subject, body) {
  var to = String(setting('Notify email') || Session.getEffectiveUser().getEmail());
  try { MailApp.sendEmail(to, subject, body + '\n\nSee everyone in the "Students" tab: ' + SpreadsheetApp.getActive().getUrl()); } catch (err) { log('', to, 'Could not send notice: ' + err); }
}

// ---------------------------------------------------------------- sheet helpers

function tab(name) {
  return SpreadsheetApp.getActive().getSheetByName(name);
}

function findBy(header, value) {
  if (!value) return null;
  var rows = tab('Students').getDataRange().getValues();
  var c = STUDENT_HEADERS.indexOf(header);
  for (var r = 1; r < rows.length; r++) {
    if (String(rows[r][c]).trim().toLowerCase() === String(value).toLowerCase()) {
      var done = [];
      for (var l = 1; l <= LESSONS; l++) if (rows[r][STUDENT_HEADERS.indexOf('Lesson ' + l)]) done.push(l);
      return { row: r + 1, id: rows[r][0], name: rows[r][1], email: rows[r][2], done: done };
    }
  }
  return null;
}

function touch(row) {
  tab('Students').getRange(row, STUDENT_HEADERS.length).setValue(new Date());
}

function setting(key) {
  var rows = tab('Settings').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]).trim() === key) return rows[i][1];
  return '';
}

function log(name, email, what) {
  var t = tab('Activity');
  if (t) t.appendRow([new Date(), name || '', email || '', what]);
}

function clean(s, max) {
  return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);
}

// ---------------------------------------------------------------- one-time setup

/** Run once from the Apps Script editor. Safe to run again: it never erases anything. */
function setup() {
  var ss = SpreadsheetApp.getActive();
  function ensure(name, headers, rows) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(headers);
      sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#eef0f2');
      sh.setFrozenRows(1);
      if (rows && rows.length) sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
    }
    return sh;
  }
  var students = ensure('Students', STUDENT_HEADERS);
  students.hideColumns(1);
  ensure('Activity', ['When', 'Name', 'Email', 'What happened']);
  ensure('Settings', ['Setting', 'Value', 'Notes'], [
    ['Website', 'https://www.experiencerlc.com', 'The church website address.'],
    ['From name', 'Real Life Church', 'The name people see the email come from.'],
    ['Sign-off', 'Pastor Brandon\nReal Life Church', 'Added to the end of every email.'],
    ['Reply-to email', '', 'Leave blank to get replies at this Gmail address.'],
    ['Notify email', Session.getEffectiveUser().getEmail(), 'Where sign-up and finish notices go.'],
    ['Email me when someone signs up', 'Yes', 'Yes or No'],
    ['Email me when someone finishes the course', 'Yes', 'Yes or No']
  ]);
  var emails = ensure('Emails', ['Email', 'Subject', 'Message', 'Button text', 'Button link'], STARTER_EMAILS);
  emails.setColumnWidth(2, 260).setColumnWidth(3, 520).setColumnWidth(4, 160).setColumnWidth(5, 200);
  emails.getRange('C:C').setWrap(true);
  var sheet1 = ss.getSheetByName('Sheet1');
  if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sheet1);
  SpreadsheetApp.flush();
}

/** Optional: run this to send yourself every email, to see how they look. */
function sendTestEmails() {
  var me = { id: 'test', name: 'Test', email: Session.getEffectiveUser().getEmail() };
  sendLessonEmail('Welcome', me);
  for (var i = 1; i <= LESSONS; i++) sendLessonEmail('Lesson ' + i, me);
}

// Starter wording, copied into the "Emails" tab by setup(). After that, edit the tab, not this.
// {first_name} becomes the person's first name. A blank line starts a new paragraph,
// and lines that start with "- " become a bulleted list.
var STARTER_EMAILS = [
  ['Welcome', 'You\'re in: Reconstructing a Biblical Worldview',
    'Hi {first_name},\n\n'
    + 'Thanks for signing up for Reconstructing a Biblical Worldview. I\'m really glad you\'re here.\n\n'
    + 'Whether you\'re an honest seeker, a curious skeptic, or a believer who isn\'t sure what you believe anymore, you\'re in the right place. You don\'t have to have all the answers to begin. You only need a willingness to rebuild on truth.\n\n'
    + 'Here\'s how it works:\n\n'
    + '- Watch each lesson and read the summary under the video.\n'
    + '- Think through the "Before moving on" question. Better yet, talk it over with a friend.\n'
    + '- Tap "I finished this lesson" at the bottom, and I\'ll send you a note with a few resources and a link to the next lesson.\n\n'
    + 'Lesson 1 lays the foundation. Start whenever you\'re ready.',
    'Start Lesson 1', '/worldview/lesson-1/'],
  ['Lesson 1', 'Lesson 1 done. Here\'s what\'s next.',
    'Hi {first_name},\n\n'
    + 'You finished Lesson 1. That\'s a real step. Most people never stop to ask how they think, not just what they think, and you just did.\n\n'
    + 'Hold on to the big idea: you cannot live better than you think. And diagnosis comes before treatment. If you\'re carrying doubt, it helps to name which kind it is: factual, emotional, or volitional.\n\n'
    + 'Try this this week:\n\n'
    + '- Pick one thought you keep coming back to and test it. Is it true? Does it line up with Scripture?\n'
    + '- Read Philippians 4:8 and Romans 12:2 slowly, once a day.\n'
    + '- Tell one trusted friend a question you\'ve been carrying.\n\n'
    + 'Want to go deeper?\n\n'
    + '- Dealing with Doubt by Gary Habermas, on the three kinds of doubt from this lesson\n'
    + '- Read the Bible with us every day: https://www.experiencerlc.com/daily/\n\n'
    + 'Next up is Lesson 2: the first six of the 12 points that show Christianity is true.',
    'Start Lesson 2', '/worldview/lesson-2/'],
  ['Lesson 2', 'Lesson 2 done: halfway through the 12 points',
    'Hi {first_name},\n\n'
    + 'You finished Lesson 2, and you\'re already halfway through the twelve points.\n\n'
    + 'Look how far the case has come: truth is knowable, opposites can\'t both be true, God exists, miracles are possible, miracles confirm a message from God, and the New Testament is reliable. That isn\'t blind faith. It\'s a reasonable conclusion.\n\n'
    + 'Try this this week:\n\n'
    + '- Notice when you hear "my truth" or "your truth." What would point 1 say about it?\n'
    + '- Read 1 Corinthians 15:1-8, one of the earliest records of the resurrection.\n'
    + '- Explain the first three points to someone in your own words.\n\n'
    + 'Want to go deeper?\n\n'
    + '- I Don\'t Have Enough Faith to Be an Atheist by Norman Geisler and Frank Turek\n'
    + '- The Bible Breakdown podcast: https://thebiblebreakdown.buzzsprout.com/share\n\n'
    + 'Remember: you are not losing your faith. You are rebuilding it on something stronger than before.\n\n'
    + 'Next up is Lesson 3, where the last six points put Jesus at the center.',
    'Start Lesson 3', '/worldview/lesson-3/'],
  ['Lesson 3', 'Lesson 3 done: all 12 points',
    'Hi {first_name},\n\n'
    + 'You finished Lesson 3, and with it all twelve points. Take a minute to let that sink in.\n\n'
    + 'Truth is knowable. Opposites can\'t both be true. God exists. Miracles are possible, and they confirm God\'s message. The New Testament is reliable. Jesus claimed to be God, proved it by rising from the dead, and affirmed the Scriptures. So the Bible is God\'s Word.\n\n'
    + 'That chain is worth knowing by heart. Try writing all twelve from memory this week.\n\n'
    + 'Also try this:\n\n'
    + '- Read Mark 2:1-12 and John 8:58. Notice how Jesus talks about Himself.\n'
    + '- Ask yourself which teaching of Jesus is hardest for you to take at His word.\n\n'
    + 'Want to go deeper?\n\n'
    + '- The Case for Christ by Lee Strobel\n'
    + '- What we believe at Real Life Church: https://www.experiencerlc.com/beliefs/\n\n'
    + 'Next up is Lesson 4: can you really trust the Bible?',
    'Start Lesson 4', '/worldview/lesson-4/'],
  ['Lesson 4', 'Lesson 4 done: a Bible you can trust',
    'Hi {first_name},\n\n'
    + 'You finished Lesson 4. When Scripture is secure, everything else can be rebuilt with confidence. Now you know why it can be trusted: the manuscripts, archaeology, fulfilled prophecy, its unity, Jesus\' own word, its power to change lives, and 2,000 years of the church\'s testimony.\n\n'
    + 'The best next step is simple: read it. Confidence in the Bible grows most when you\'re actually in the Bible.\n\n'
    + 'Try this this week:\n\n'
    + '- Join our daily reading and SOAP devotional: https://www.experiencerlc.com/daily/\n'
    + '- Read Micah 5:2 and Isaiah 53, then find where they were fulfilled in the Gospels.\n\n'
    + 'Want to go deeper?\n\n'
    + '- Can We Trust the Gospels? by Peter J. Williams\n'
    + '- The Bible Breakdown podcast: https://thebiblebreakdown.buzzsprout.com/share\n\n'
    + 'Next up is Lesson 5: a game plan for the hard questions.',
    'Start Lesson 5', '/worldview/lesson-5/'],
  ['Lesson 5', 'Lesson 5 done: one lesson to go',
    'Hi {first_name},\n\n'
    + 'You finished Lesson 5. Now you have a game plan for hard questions, not just a list of answers.\n\n'
    + 'The seven steps: think clearly, let Scripture have the final word, find the biblical position, consider other views honestly, check your own bias, ask what hill it belongs on, and live it out.\n\n'
    + 'Try this this week:\n\n'
    + '- Pick one hard topic you\'ve been avoiding and walk it through all seven steps. Write down what you find.\n'
    + '- Sort three things you\'ve argued about into hills to die on, hills to debate on, and hills not worth fighting over.\n\n'
    + 'Want to go deeper?\n\n'
    + '- Tactics by Greg Koukl, on having thoughtful conversations about your faith\n'
    + '- Have a question you\'d like to talk through? Just reply to this email.\n\n'
    + 'Next up is the final lesson: building a faith that lasts.',
    'Start Lesson 6', '/worldview/lesson-6/'],
  ['Lesson 6', 'You finished the course!',
    '{first_name}, you did it. You finished Reconstructing a Biblical Worldview.\n\n'
    + 'You started with clarity and humility. You worked through the evidence for God, for Jesus, and for the Bible. You built a game plan for hard questions and eight habits for the long run. That\'s not a small thing.\n\n'
    + 'Reconstruction isn\'t about rebuilding once. It\'s about staying rooted for a lifetime. A few ways to keep going:\n\n'
    + '- Find a Life Group, so you don\'t walk this out alone: https://www.experiencerlc.com/life-groups/\n'
    + '- Read the Bible with us every day: https://www.experiencerlc.com/daily/\n'
    + '- Find your next step at Real Life Church: https://www.experiencerlc.com/next-steps/\n'
    + '- Know someone who\'s wrestling with doubt? Send them the course: https://www.experiencerlc.com/worldview/\n\n'
    + 'I\'d love to hear what God did in you through this course. Just hit reply.',
    'Find a Life Group', '/life-groups/']
];
