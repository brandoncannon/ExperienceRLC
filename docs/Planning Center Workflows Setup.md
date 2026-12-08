# Next Steps tools → Planning Center Workflows

The three Next Steps tools now live on the church website:

| Tool | New address | Old address (blog) |
|---|---|---|
| Next Step Check-In | experiencerlc.com/next-steps/check-in/ | brandoncannon.com/next-steps/ |
| Spiritual Gift Assessment | experiencerlc.com/next-steps/spiritual-gifts/ | brandoncannon.com/spiritual-gift-assessment/ |
| DISC Personality Assessment | experiencerlc.com/next-steps/disc/ | brandoncannon.com/disc-personality-assessment/ |

Each tool still sends to the same Google Apps Script it always did, so people keep getting their results email and the results sheets keep filling. A new script, the **RLC Planning Center Bridge**, adds the follow-up: when someone finishes, it

1. finds them in Planning Center People by email, or adds them if they're new,
2. adds them to the Workflow you choose for their result, with a note (next step, stage, phone, whether they asked to be contacted),
3. emails anyone you list for that result,
4. writes a row to a **Log** tab so you can see what happened.

Until the bridge is set up, nothing goes to Planning Center and the tools work exactly as before.

## Current setup (December 2026)

Done:
- Six workflows in Planning Center, each with a "Reach out within 2 days" step: **Next Steps: Salvation** (811207, Brandon), **Next Step: Membership** (811196, Brandon), **Next Step: Dream Team Request** (811200, Brandon), **Next Steps: Reach Out** (811205, Brandon), **Next Step: Baptism** (811191) and **Next Step: LifeGroup** (811195).
- Baptism and LifeGroup still have no assignee: share each workflow with Whitney Sloan (and Brittony Todd for LifeGroup) in Planning Center, then set the step's default assignee.
- The script below already has every workflow ID and email list filled in, and was tested against the live Planning Center account (cards, notes, no duplicate cards).
- Results pages have a **Connect with a team member** button that opens a pre-filled email to the same people, so follow-up works even without the script.

| Route | Workflow | Emails |
|---|---|---|
| trust (Put your trust in Jesus) | Salvation | Brandon, Whitney, Autumn |
| baptism | Baptism | Whitney, Autumn |
| lifegroup | LifeGroup | Whitney, Autumn, Brittony |
| church, membershipRequest | Membership | Brandon, Whitney, Autumn |
| wired, serve, difference | Dream Team Request | Brandon, Whitney, Autumn |
| wantsContact, drifted | Reach Out | Brandon, Whitney, Autumn |

Still to do (Google): steps 3, 4, 7 and 8 below. Skip steps 1, 2, 5 and 6, which are done.

## What gets routed

| Route name | When it fires |
|---|---|
| `trust` … `deeper` | The check-in's one next step (18 possible steps; the list is at the top of the script) |
| `wantsContact` | They ticked "I'd like someone from RLC to reach out to me" (in addition to their next step) |
| `drifted` | They answered "I trusted Jesus at one point, but I've drifted away" (in addition) |
| `membershipRequest` | They tapped "Ask about membership" on their result. Already set to brandoncannonrlc@gmail.com, which got these before |
| `disc` | Finished the DISC assessment |
| `gifts` | Finished the spiritual gift assessment |
| `difference` | On How You Can Make A Difference, they asked a Dream Team leader to contact them (lists every team they checked) |
| `team_greeters`, `team_kids_life`, … | The same request, once for each team they checked, so each team's leader can get their own people (14 teams, listed in the script) |

Each route can add them to a **workflow**, **email** someone, or both. Several routes can share one workflow.

## Setup (about 30 minutes)

### 1. Create the Workflows in Planning Center
In **People → Workflows**, create the workflows you want (for example "Next Step: Baptism", "Next Step: LifeGroup", "Please Reach Out", "Connecting the Dots") and set who is assigned to each step. Planning Center sends its usual workflow emails to those people.

### 2. Get a Planning Center key
1. Sign in at **api.planningcenteronline.com** with an account that can edit People and Workflows. A church staff login is best, since the cards will be added under that account.
2. Under **Personal Access Tokens**, click **New Personal Access Token**, name it "RLC Website Bridge", and create it.
3. Keep that page open. You need the **Application ID** and **Secret** in step 4. The secret is shown only once.

### 3. Make the Google Sheet and script
Use a **church Google account** if you can, so staff can manage it later.
1. Create a new Google Sheet named **RLC Next Steps – Planning Center Log**.
2. **Extensions → Apps Script**. Delete what's there and paste all of `docs/planning-center-bridge-apps-script.gs`. Name the project **RLC Planning Center Bridge** and save.

### 4. Add the key to the script
In the Apps Script editor: **Project Settings** (gear icon) → **Script Properties** → **Add script property** twice:
- `PCO_APP_ID` = the Application ID
- `PCO_SECRET` = the Secret

These are stored privately in the script, never on the website.

### 5. List your workflows
At the top of the editor, choose **listWorkflows** and click **Run**. Approve the permissions Google asks for. The log at the bottom shows every workflow with its ID number, for example `412345  Next Step: Baptism`. If you get an error instead, the key in step 4 is wrong.

### 6. Fill in the routes
In the `ROUTES` section at the top of the script, put a workflow ID and/or email addresses next to each result, for example:

```js
baptism:      { workflow: '412345', email: '' },
lifegroup:    { workflow: '412346', email: 'groups@experiencerlc.com' },
wantsContact: { workflow: '412350', email: 'pastor@experiencerlc.com' },
```

Leave a route as `''` to skip it. Save.

### 7. Test it
In `testSubmission` near the bottom, change `TEST_EMAIL` to your own address and `TEST_STEP` to a step you routed. Choose **testSubmission** and click **Run**. The log should say something like `lifegroup -> workflow 412346`. Then check that:
- a "Test Person" card is on that workflow in Planning Center, with a note, and
- any emails arrived.

Then remove the test card and the Test Person profile.

If adding the card fails, the log shows Planning Center's error message. Send it to Claude to fix.

### 8. Turn it on
1. **Deploy → New deployment** → type **Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
2. Paste that URL into `assets/js/next-steps-config.js` on the website, between the quotes of `window.RLC_PCO_ENDPOINT = ""`, or send it to Claude to do. Once it's live, all three tools start sending to Planning Center.

Later changes to the routes only need **Save** in the script. If you change any other code, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy** so the same URL keeps working.

## Point the old blog pages to the new ones

In Ghost, open each old page, delete the old HTML card, and add a new **HTML** card with the matching snippet below. People who use an old link or QR code then land on the church site. Leave the blog pages published so the redirect keeps working.

**brandoncannon.com/next-steps/**
```html
<script>location.replace("https://www.experiencerlc.com/next-steps/check-in/");</script>
<p>The Next Step Check-In has moved to <a href="https://www.experiencerlc.com/next-steps/check-in/">experiencerlc.com/next-steps/check-in</a>.</p>
```

**brandoncannon.com/spiritual-gift-assessment/**
```html
<script>location.replace("https://www.experiencerlc.com/next-steps/spiritual-gifts/");</script>
<p>The Spiritual Gift Assessment has moved to <a href="https://www.experiencerlc.com/next-steps/spiritual-gifts/">experiencerlc.com/next-steps/spiritual-gifts</a>.</p>
```

**brandoncannon.com/disc-personality-assessment/**
```html
<script>location.replace("https://www.experiencerlc.com/next-steps/disc/");</script>
<p>The DISC Personality Assessment has moved to <a href="https://www.experiencerlc.com/next-steps/disc/">experiencerlc.com/next-steps/disc</a>.</p>
```

## Good to know
- **Email limits:** alert emails come from the Google account that owns the script. Gmail allows about 100 a day on a free account and 1,500 on Google Workspace.
- **Repeats:** if the same person submits the same result again within 30 minutes, it's ignored, so a double tap doesn't create two cards.
- **Existing people** are matched by email, and their Planning Center profile isn't changed. If someone isn't found, a new profile is created with their name, email and phone (if given).
- **If Planning Center is down** or the key stops working, the alert email still goes out (if that route has one), and `FALLBACK_EMAIL` at the top of the script gets a copy of anything that couldn't be added.
- **Only people who finish a tool** are sent. Each tool asks for name and email up front.
