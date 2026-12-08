/**
 * RLC Planning Center Bridge
 * ---------------------------------------------------------------------------
 * Receives results from the three Next Steps tools on experiencerlc.com:
 *   - Next Step Check-In      (/next-steps/check-in/)
 *   - DISC Personality        (/next-steps/disc/)
 *   - Spiritual Gifts         (/next-steps/spiritual-gifts/)
 *   - How You Can Make A Difference (/next-steps/make-a-difference/)
 * and, for each result:
 *   1. finds the person in Planning Center People by email (or adds them),
 *   2. adds them to the Workflow you chose for their result, with a note,
 *   3. emails anyone you listed for that result,
 *   4. writes one row to the "Log" tab of this Google Sheet.
 *
 * The tools still send to their own Apps Scripts too (the person's results email
 * and the existing results sheets keep working). This script only adds the
 * Planning Center follow-up.
 *
 * Setup: see "docs/Planning Center Workflows Setup.md" in the website repository.
 * ---------------------------------------------------------------------------
 */

/* =========================== 1. ROUTING ===================================
 * For each result, fill in:
 *   workflow: the Planning Center Workflow ID (a number, as text, e.g. '412345').
 *             Run listWorkflows() to see every workflow and its ID.
 *   email:    who gets an email. One address, or several separated by commas.
 * Leave either one blank ('') to skip it. A result with both blank does nothing.
 */
// Who gets what (set up Dec 2026). Planning Center workflow IDs:
//   811207 Next Steps: Salvation      811191 Next Step: Baptism
//   811195 Next Step: LifeGroup       811196 Next Step: Membership
//   811200 Next Step: Dream Team Request
//   811205 Next Steps: Reach Out
const BRANDON = 'BRANDON_EMAIL';   // the filled-in copy is in Brandon's Google Drive
const WHITNEY = 'WHITNEY_EMAIL';
const AUTUMN = 'AUTUMN_EMAIL';
const BRITTONY = 'BRITTONY_EMAIL';
const TEAM = [BRANDON, WHITNEY, AUTUMN].join(',');

const ROUTES = {
  // ---- Next Step Check-In: the person's ONE next step ----
  trust:     { workflow: '811207', email: TEAM },                                    // Put your trust in Jesus -> Salvation
  baptism:   { workflow: '811191', email: [WHITNEY, AUTUMN].join(',') },            // Get baptized -> Baptism
  bible:     { workflow: '', email: '' }, // Read the Bible every day
  prayer:    { workflow: '', email: '' }, // Pray every day
  basics:    { workflow: '', email: '' }, // Learn the basics of your faith
  lifegroup: { workflow: '811195', email: [WHITNEY, AUTUMN, BRITTONY].join(',') },  // Join a LifeGroup -> LifeGroup
  church:    { workflow: '811196', email: TEAM },                                    // Become a member -> Membership
  wired:     { workflow: '811200', email: TEAM },                                    // Find out how God wired you -> Dream Team Request
  joy:       { workflow: '', email: '' }, // Make room for joy
  fasting:   { workflow: '', email: '' }, // Add fasting to your walk with God
  serve:     { workflow: '811200', email: TEAM },                                    // Serve on a team -> Dream Team Request
  give:      { workflow: '', email: '' }, // Give regularly
  share:     { workflow: '', email: '' }, // Share your faith
  equipped:  { workflow: '', email: '' }, // Get trained for ministry
  invest:    { workflow: '', email: '' }, // Invest in one person
  process:   { workflow: '', email: '' }, // Learn a simple way to make disciples
  multiply:  { workflow: '', email: '' }, // Help them disciple someone else
  deeper:    { workflow: '', email: '' }, // Go deeper in God's Word (finished the whole path)

  // ---- Check-In: extra alerts (IN ADDITION to the next-step route) ----
  wantsContact:      { workflow: '811205', email: TEAM }, // ticked "I'd like someone from RLC to reach out to me" -> Reach Out
  drifted:           { workflow: '811205', email: TEAM }, // "I trusted Jesus at one point, but I've drifted away" -> Reach Out
  membershipRequest: { workflow: '811196', email: TEAM }, // tapped "Ask about membership" -> Membership

  // ---- Assessments: not connected ----
  disc:  { workflow: '', email: '' },
  gifts: { workflow: '', email: '' },

  // ---- How You Can Make A Difference: "Have a Dream Team leader contact me" ----
  difference: { workflow: '811200', email: TEAM }, // -> Dream Team Request (lists every team they checked)
  // Optional, one per team (not connected): fire IN ADDITION to "difference".
  team_first_responders:  { workflow: '', email: '' },
  team_greeters:          { workflow: '', email: '' },
  team_hospitality:       { workflow: '', email: '' },
  team_hope_cafe:         { workflow: '', email: '' },
  team_rlc_connect:       { workflow: '', email: '' },
  team_kids_life:         { workflow: '', email: '' },
  team_worship:           { workflow: '', email: '' },
  team_kids_checkin:      { workflow: '', email: '' },
  team_facilities:        { workflow: '', email: '' },
  team_parking:           { workflow: '', email: '' },
  team_life_group_leader: { workflow: '', email: '' },
  team_students:          { workflow: '', email: '' },
  team_security:          { workflow: '', email: '' },
  team_reset:             { workflow: '', email: '' },
};

/* =========================== 2. OTHER SETTINGS ============================ */
// If Planning Center can't be reached (or isn't set up yet), copy the alert here
// so nothing is lost. Leave blank to skip.
const FALLBACK_EMAIL = BRANDON;
// Name shown as the sender of alert emails.
const SENDER_NAME = 'RLC Next Steps';
// Ignore a repeat of the same result from the same person within this many minutes.
const REPEAT_WINDOW_MINUTES = 30;

/* ======================== Nothing to change below ========================= */

const PCO_BASE = 'https://api.planningcenteronline.com';

const STEP_TITLES = {
  trust: 'Put your trust in Jesus', baptism: 'Get baptized', bible: 'Read the Bible every day',
  prayer: 'Pray every day', basics: 'Learn the basics of your faith', lifegroup: 'Join a LifeGroup',
  church: 'Become a member of RLC', wired: 'Find out how God wired you', joy: 'Make room for joy',
  fasting: 'Add fasting to your walk with God', serve: 'Serve on a team', give: 'Give regularly',
  share: 'Share your faith', equipped: 'Get trained for ministry', invest: 'Invest in one person',
  process: 'Learn a simple way to make disciples', multiply: 'Help them disciple someone else',
  deeper: "Go deeper in God's Word",
};

const GATE_TEXT = {
  exploring: "I'm still exploring. I'm not sure what I believe yet.",
  believe_about: "I believe Jesus is real, but I haven't personally trusted Him as my Savior.",
  unsure: "I'm not sure if I've really trusted Jesus.",
  drifted: "I trusted Jesus at one point, but I've drifted away from Him.",
  saved: "I've trusted Jesus as my Savior and Lord.",
};

/** Web app entry point. */
function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, reason: 'bad_request' });
  }
  if (data.hp) return json_({ ok: true }); // spam trap filled in
  if (data.type === 'membership') data.tool = 'membership';
  const email = String(data.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, reason: 'no_email' });
  data.email = email;
  data.name = String(data.name || '').trim().slice(0, 80) || email;
  data.phone = String(data.phone || '').trim().slice(0, 40);

  const keys = routeKeys_(data);
  const repeatKey = 'r:' + email + ':' + keys.join(',');
  const cache = CacheService.getScriptCache();
  if (cache.get(repeatKey)) return json_({ ok: true, repeat: true });
  cache.put(repeatKey, '1', REPEAT_WINDOW_MINUTES * 60);

  try {
    const result = handle_(data, keys);
    return json_({ ok: true, routed: result.length });
  } catch (err) {
    log_(data, keys, 'ERROR: ' + err.message);
    safeMail_(FALLBACK_EMAIL, 'Next Steps alert could not be processed: ' + data.name, summary_(data) + '\n\nError: ' + err.message);
    return json_({ ok: true }); // the person never sees an error for this
  }
}

/** Which ROUTES apply to this submission. */
function routeKeys_(d) {
  if (d.tool === 'checkin') {
    const keys = [];
    if (d.nextStep && ROUTES[d.nextStep]) keys.push(d.nextStep);
    if (d.wantsContact) keys.push('wantsContact');
    if (d.gate === 'drifted') keys.push('drifted');
    return keys;
  }
  if (d.tool === 'membership') return ['membershipRequest'];
  if (d.tool === 'disc') return ['disc'];
  if (d.tool === 'gifts') return ['gifts'];
  if (d.tool === 'difference') {
    return ['difference'].concat((d.teams || []).map(t => 'team_' + String(t).replace(/[^a-z_]/g, '')).filter(k => ROUTES[k]));
  }
  return [];
}

function handle_(d, keys) {
  const routes = keys.map(k => Object.assign({ key: k }, ROUTES[k] || {}))
    .filter(r => r.workflow || r.email);
  if (!routes.length) { log_(d, keys, 'No route set; nothing sent'); return []; }

  const text = summary_(d);
  const outcomes = [];
  let person = null;
  if (routes.some(r => r.workflow)) {
    try { person = findOrCreatePerson_(d); }
    catch (err) { outcomes.push('Planning Center person lookup failed: ' + err.message); }
  }

  // 1. Planning Center: one card per workflow, unless they already have an open one there.
  const done = {};
  let pcoFailed = false;
  routes.forEach(r => {
    if (!r.workflow || done[r.workflow]) return;
    done[r.workflow] = true;
    if (!person) { pcoFailed = true; return; }
    try {
      const open = openCardIn_(person.id, String(r.workflow));
      if (open) {
        addCardNote_(person.id, String(r.workflow), open, 'New website result:\n\n' + text);
        outcomes.push(r.key + ' -> already in workflow ' + r.workflow + ' (note added)');
      } else {
        const card = addToWorkflow_(person.id, String(r.workflow));
        try { addCardNote_(person.id, String(r.workflow), card, text); }
        catch (err) { outcomes.push('note not added: ' + err.message); }
        outcomes.push(r.key + ' -> workflow ' + r.workflow);
      }
    } catch (err) {
      pcoFailed = true;
      outcomes.push(r.key + ' -> workflow ' + r.workflow + ' FAILED: ' + err.message);
    }
  });

  // 2. Email: one message per person, listing every reason they're hearing about it.
  const byAddress = {};
  routes.forEach(r => String(r.email || '').split(',').map(x => x.trim()).filter(Boolean).forEach(a => {
    (byAddress[a.toLowerCase()] = byAddress[a.toLowerCase()] || []).push(r.key);
  }));
  const link = person ? '\n\nPlanning Center: https://people.planningcenteronline.com/people/AC' + person.id : '';
  const warn = pcoFailed ? '\n\nNOTE: this could not be added to Planning Center. Please follow up from this email.' : '';
  Object.keys(byAddress).forEach(a => {
    const ks = byAddress[a];
    safeMail_(a, subject_(d, ks[0]) + (ks.length > 1 ? ' (+' + (ks.length - 1) + ' more)' : ''), text + link + warn, d.email);
    outcomes.push('email ' + a);
  });
  if (pcoFailed && !Object.keys(byAddress).length) safeMail_(FALLBACK_EMAIL, 'Next Steps alert (Planning Center failed): ' + d.name, text);

  log_(d, keys, (person ? (person.created ? 'New person ' : 'Person ') + person.id + '; ' : '') + outcomes.join('; '));
  return outcomes;
}

/** ID of the person's open (not completed or removed) card in this workflow, or null. */
function openCardIn_(personId, workflowId) {
  const res = pco_('get', '/people/v2/people/' + personId + '/workflow_cards?per_page=100');
  const card = (res.data || []).find(c =>
    c.relationships && c.relationships.workflow && c.relationships.workflow.data &&
    String(c.relationships.workflow.data.id) === workflowId &&
    !c.attributes.completed_at && !c.attributes.removed_at);
  return card ? card.id : null;
}

/* ----------------------------- Messages ---------------------------------- */

function subject_(d, key) {
  if (key === 'wantsContact') return 'Please reach out: ' + d.name + ' (Next Step Check-In)';
  if (key === 'drifted') return 'Drifted from Jesus: ' + d.name + ' (Next Step Check-In)';
  if (key === 'membershipRequest') return 'Membership info request: ' + d.name;
  if (key === 'disc') return 'DISC result: ' + d.name;
  if (key === 'gifts') return 'Spiritual gifts result: ' + d.name;
  if (key === 'difference' || key.indexOf('team_') === 0) return 'Wants to try a Dream Team: ' + d.name + ' (' + (d.teamNames || []).join(', ') + ')';
  return 'Next step "' + (STEP_TITLES[key] || key) + '": ' + d.name;
}

function summary_(d) {
  const lines = [];
  lines.push('Name: ' + d.name);
  lines.push('Email: ' + d.email);
  if (d.phone) lines.push('Phone: ' + d.phone);
  if (d.tool === 'checkin') {
    lines.push('', 'NEXT STEP CHECK-IN');
    lines.push('Next step: ' + (d.nextStepTitle || STEP_TITLES[d.nextStep] || d.nextStep || '-'));
    lines.push('Stage: ' + (d.stage || '-') + (d.stageName ? ' (' + d.stageName + ')' : ''));
    if (d.selfStage && d.selfStage !== d.stage) lines.push('They picked stage ' + d.selfStage + ' to describe themselves.');
    if (d.gate) lines.push('Faith answer: ' + (GATE_TEXT[d.gate] || d.gate));
    if (d.onDeck && d.onDeck.length) lines.push('Coming up after that: ' + d.onDeck.join(', '));
    lines.push('Asked to be contacted: ' + (d.wantsContact ? 'YES' : 'no'));
  } else if (d.tool === 'membership') {
    lines.push('', 'ASKED ABOUT MEMBERSHIP (from the Next Step Check-In)');
    if (d.message) lines.push('Message: ' + d.message);
  } else if (d.tool === 'disc') {
    lines.push('', 'DISC PERSONALITY ASSESSMENT');
    lines.push('Primary style: ' + (d.primary || '-'));
    if (d.blend) lines.push('Blend: ' + d.blend + (d.secondary ? ' (with ' + d.secondary + ')' : ''));
  } else if (d.tool === 'gifts') {
    lines.push('', 'SPIRITUAL GIFT ASSESSMENT');
    lines.push('Top gifts: ' + ((d.topGifts || []).join(', ') || '-'));
  } else if (d.tool === 'difference') {
    lines.push('', 'HOW YOU CAN MAKE A DIFFERENCE: wants to try serving');
    lines.push('Teams they checked: ' + ((d.teamNames || []).join(', ') || '-'));
    lines.push('Spiritual gifts: ' + ((d.gifts || []).join(', ') || '-'));
    lines.push('Personality (DISC): ' + (d.disc || '-'));
    lines.push('Passions: ' + ((d.passions || []).join(', ') || '-'));
  }
  lines.push('', 'Submitted ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'EEE, MMM d, yyyy h:mm a'));
  return lines.join('\n');
}

function safeMail_(to, subject, body, replyTo) {
  if (!to) return;
  try {
    const opts = { name: SENDER_NAME };
    if (replyTo) opts.replyTo = replyTo;
    MailApp.sendEmail(to, subject, body, opts);
  } catch (err) {
    console.error('Mail failed: ' + err.message);
  }
}

/* --------------------------- Planning Center ----------------------------- */

function pco_(method, path, body) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PCO_APP_ID'), secret = props.getProperty('PCO_SECRET');
  if (!id || !secret) throw new Error('Planning Center keys are not set (Project Settings > Script Properties: PCO_APP_ID and PCO_SECRET)');
  const opts = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(id + ':' + secret) },
  };
  if (body) { opts.contentType = 'application/json'; opts.payload = JSON.stringify(body); }
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = UrlFetchApp.fetch(PCO_BASE + path, opts);
    const code = res.getResponseCode();
    if (code === 429) { Utilities.sleep(2000 * (attempt + 1)); continue; } // rate limited
    const text = res.getContentText();
    const out = text ? JSON.parse(text) : {};
    if (code >= 400) {
      const msg = (out.errors || []).map(e => e.detail || e.title).join('; ') || ('HTTP ' + code);
      const err = new Error(msg); err.code = code; throw err;
    }
    return out;
  }
  throw new Error('Planning Center is busy (rate limit). Try again later.');
}

/** Finds the person with this email in Planning Center People, or adds them. */
function findOrCreatePerson_(d) {
  const found = pco_('get', '/people/v2/people?where%5Bsearch_name_or_email%5D=' + encodeURIComponent(d.email) + '&include=emails&per_page=25');
  const withEmail = (found.data || []).filter(p => {
    const emailIds = ((p.relationships && p.relationships.emails && p.relationships.emails.data) || []).map(x => x.id);
    return (found.included || []).some(inc => inc.type === 'Email' && emailIds.indexOf(inc.id) !== -1 &&
      String(inc.attributes.address || '').toLowerCase() === d.email);
  });
  // Families often share one email: prefer the person whose first name matches.
  const firstWord = d.name.split(/\s+/)[0].toLowerCase();
  const match = withEmail.find(p => String(p.attributes.first_name || p.attributes.name || '').toLowerCase().indexOf(firstWord) === 0) || withEmail[0];
  if (match) return { id: match.id, created: false };

  const parts = d.name.split(/\s+/);
  const first = parts.shift() || d.name;
  const last = parts.join(' ');
  const person = pco_('post', '/people/v2/people', {
    data: { type: 'Person', attributes: { first_name: first, last_name: last } },
  }).data;
  pco_('post', '/people/v2/people/' + person.id + '/emails', {
    data: { type: 'Email', attributes: { address: d.email, location: 'Home', primary: true } },
  });
  if (d.phone) {
    try {
      pco_('post', '/people/v2/people/' + person.id + '/phone_numbers', {
        data: { type: 'PhoneNumber', attributes: { number: d.phone, location: 'Mobile', primary: true } },
      });
    } catch (err) { console.warn('Phone not saved: ' + err.message); }
  }
  return { id: person.id, created: true };
}

/** Adds the person to a workflow. Returns the new card's ID. */
function addToWorkflow_(personId, workflowId) {
  try {
    return pco_('post', '/people/v2/workflows/' + workflowId + '/cards', {
      data: { type: 'WorkflowCard', attributes: { person_id: personId } },
    }).data.id;
  } catch (first) {
    if (first.code === 401 || first.code === 403) throw first;
    // Second way Planning Center accepts a new card.
    try {
      return pco_('post', '/people/v2/people/' + personId + '/workflow_cards', {
        data: { type: 'WorkflowCard', attributes: { workflow_id: workflowId } },
      }).data.id;
    } catch (second) {
      throw new Error(first.message + ' / ' + second.message);
    }
  }
}

function addCardNote_(personId, workflowId, cardId, text) {
  const body = { data: { type: 'WorkflowCardNote', attributes: { note: text } } };
  try {
    pco_('post', '/people/v2/people/' + personId + '/workflow_cards/' + cardId + '/notes', body);
  } catch (first) {
    pco_('post', '/people/v2/workflows/' + workflowId + '/cards/' + cardId + '/notes', body);
  }
}

/* ------------------------------- Log ------------------------------------- */

function log_(d, keys, outcome) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return;
    const sh = ss.getSheetByName('Log') || ss.insertSheet('Log');
    if (sh.getLastRow() === 0) {
      sh.appendRow(['When', 'Tool', 'Name', 'Email', 'Phone', 'Result', 'Routes', 'What happened']);
      sh.setFrozenRows(1);
    }
    const result = d.tool === 'checkin' ? (d.nextStepTitle || d.nextStep || '') :
      d.tool === 'disc' ? (d.blend || d.primary || '') :
      d.tool === 'gifts' ? (d.topGifts || []).join(', ') :
      d.tool === 'membership' ? 'Asked about membership' :
      d.tool === 'difference' ? 'Wants to try: ' + (d.teamNames || []).join(', ') : '';
    sh.appendRow([new Date(), d.tool, d.name, d.email, d.phone || '', result, keys.join(', '), outcome]);
  } catch (err) {
    console.warn('Log failed: ' + err.message);
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ============================ Setup helpers ===============================
 * Run these from the editor (pick the function name at the top, then Run).
 */

/** Step 1: checks the Planning Center keys and lists every workflow with its ID. */
function listWorkflows() {
  let path = '/people/v2/workflows?per_page=100&order=name';
  const rows = [];
  while (path) {
    const page = pco_('get', path);
    (page.data || []).forEach(w => rows.push(w.id + '  ' + w.attributes.name));
    const next = page.links && page.links.next;
    path = next ? next.replace(PCO_BASE, '') : null;
  }
  console.log('Connected to Planning Center. ' + rows.length + ' workflows:\n' + rows.join('\n'));
}

/**
 * Step 2: sends one pretend check-in through the whole process.
 * Change TEST_EMAIL to your own address and TEST_STEP to a step you've routed.
 * It adds a "Test Person" to that step's workflow; remove the card afterwards.
 */
function testSubmission() {
  const TEST_EMAIL = BRANDON; // the test sends to the real routes: Brandon, Whitney and Autumn get an email
  const TEST_STEP = 'church'; // Membership
  CacheService.getScriptCache().remove('r:' + TEST_EMAIL + ':' + TEST_STEP + ',wantsContact');
  const data = {
    tool: 'checkin', name: 'Test Person', email: TEST_EMAIL, phone: '', wantsContact: true,
    gate: 'saved', stage: 3, stageName: 'Growing Roots', nextStep: TEST_STEP,
    nextStepTitle: STEP_TITLES[TEST_STEP], onDeck: [],
  };
  const out = handle_(data, routeKeys_(data));
  console.log(out.length ? out.join('\n') : 'Nothing was routed. Fill in ROUTES for "' + TEST_STEP + '" and "wantsContact".');
}
