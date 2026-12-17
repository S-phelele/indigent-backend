# Dry run: trying the automated checks without spending anything

A guided test of the Home Affairs, bank account and deeds checks for someone who
has not used the system before: a manager, a colleague, a partner.

**Nothing here is real.** The test copy answers from made-up rules, never from
VerifyNow, so no credits are spent and no real person's details are looked up.
Every result is stamped **[Test data]** on screen so nobody mistakes one for a
real answer. It shows what the screens do and what an officer sees; it does not
show whether VerifyNow itself works. That is the separate real-data test in
`VERIFYNOW.md`.

The guide has two halves: **Part 1** is for the person doing the dry run and
needs no technical knowledge; **Part 2** is for whoever sets the test copy up.

---

## Part 1: for the person trying it

### What you will be given

Two things, sent separately, never together in one message:

1. **The address** of the staff portal.
2. **A password**, along with the email address you sign in with.

### Sign in

Use `verifier@demo.local` (Dumisani Ndlovu, Verification Officer). That role runs
the checks and sees everything this guide covers. The other accounts exist so one
case can be walked through the whole approval chain; you do not need them for the
checks.

| Email | Role | What they do |
|---|---|---|
| `verifier@demo.local` | Verification Officer | **Runs the external checks. Start here.** |
| `capture@demo.local` | Capture Officer | Captures walk-in applications. Cannot run checks. |
| `assessor@demo.local` | Assessment Officer | Applies the means test after verification. |
| `supervisor@demo.local` | Supervisor | Signs the application off. |
| `admin@demo.local` | Administrator | Sees everything, makes the final decision. |
| `councillor@demo.local` | Councillor | Registers households door to door. |
| `superuser@demo.local` | Superuser | Everything. |
| `applicant@demo.local` | Applicant | Resident account for the applicant portal (not needed here). |

Separate accounts exist because the system will not let the person who verified a
case also assess or approve it. That separation is the point of the design.

### The ten-minute walk-through

1. Sign in as `verifier@demo.local`.
2. In the left menu choose **Site visits and checks**. Seven applications appear,
   oldest first. They are `DEMO-01` to `DEMO-07`.
3. Click **Verify** on `DEMO-01` (Thandi Nkosi).
4. Scroll to the panel called **External checks**. It has three green buttons:
   **Check ID with Home Affairs**, **Check bank account**, **Check property (deeds)**.
5. Click **Check ID with Home Affairs**. A message appears at the top and a new row
   appears in the panel: `HOME AFFAIRS · PASS`, marked **Automated** and **[Test data]**,
   with a sentence saying what was found.
6. Click **Check property (deeds)**. Another row appears.
7. Click **Check bank account**. Choose any bank, type an account number from the
   table below, click **Run check**. The account number is **not saved**; only its
   last four digits appear in the result.
8. Go back to the queue and open the other applications in turn. Each is built to
   give a different answer, so you see every kind of result.

### What each application should show

Run **Check ID with Home Affairs** on each. Where a second column is filled in,
also run **Check property (deeds)**.

| Application | Person | Home Affairs check | Deeds check |
|---|---|---|---|
| `DEMO-01` | Thandi Nkosi | **PASS**: found, name matches | **PASS**: no property, as declared (she rents) |
| `DEMO-02` | Sipho Dlamini | **FAIL**: holder recorded as deceased | |
| `DEMO-03` | Lindiwe Mokoena | **INCONCLUSIVE**: found, but name differs | |
| `DEMO-04` | Bongani Zulu | **FAIL**: no record of this ID number | |
| `DEMO-05` | Nomsa Khumalo | **PASS** | **FAIL**: two properties found, none declared |
| `DEMO-06` | Themba Ndlovu | **PASS** | **PASS**: one property, matches what he declared |
| `DEMO-07` | Zanele Mahlangu | **Buttons greyed out**: she has not given consent, so no check may run | |

`DEMO-07` is deliberate. The system will not run a check on someone who has not
consented, and it will not let the officer who captured an application check it
themselves. A greyed-out button is the system doing its job, not a fault. The
queue flags her as **Consent incomplete**.

### Bank account test numbers

Any number of 7 to 13 digits works. The **last four digits** choose the answer:

| Account number ends in | Result |
|---|---|
| anything else, e.g. `62000009999` | **PASS**: open and held by this ID number |
| `0000`, e.g. `62000000000` | **FAIL**: no open account found |
| `1111`, e.g. `62000001111` | **FAIL**: account is closed or dormant |
| `2222`, e.g. `62000002222` | **INCONCLUSIVE**: open, but held by someone else |

Run the check more than once on the same application and the system asks you to
confirm first ("checking again is charged again"). On a real account that second
check costs money; here it costs nothing, but the question is the same one a real
officer would be asked.

### Things worth pointing out

- **Every result says [Test data].** In a live setup that label disappears only
  when the real provider answers.
- **Each row says who ran it and when.** Removing a row asks for confirmation
  first, and the audit log keeps a note that it was removed. An administrator can
  open the audit log.
- **The three checks cost R8.97, R17.94 and R29.90** at VerifyNow's list price
  (R56.81 for all three on one applicant). A bank check is not charged when it
  comes back unsuccessful. A daily spending cap can be set so a mistake cannot run
  up a bill.
- **A check never decides anything by itself.** A failed check raises a flag on the
  application, but it does not reject it. The officer reads the result and makes
  their own recommendation, and the application still goes through verification,
  assessment and sign-off by three different people.

### If something looks wrong

| You see | It means |
|---|---|
| The queue is empty | The demo applications were removed or never loaded. Ask for them to be reset (Part 2). |
| Buttons greyed on an application that is not `DEMO-07` | You are not signed in as the verifier, or you are the person who captured it. Sign in as `verifier@demo.local`. |
| "Invalid email or password" | Wrong password. Passwords are case-sensitive. |
| A password you were told does not work on a real system | It will not. These accounts exist only on the test copy. |

---

## Part 2: for whoever sets up the test copy

### The one rule

**Never put these accounts on the live register, and never leave the published
password in place on anything other people can reach.** The password `Demo@2026`
is written in the source code. On a laptop only you can use that is harmless. On a
test copy anyone can open, it is an open door.

The seed enforces this: with `NODE_ENV=production` it **refuses to run** unless
`DEMO_PASSWORD` is set to something else.

### What the test copy is

A second, throw-away copy of the system, entirely separate from the live one:

| | Live | Test copy |
|---|---|---|
| Database | the real one | **a new, empty database** |
| API | live port | **a different port**, e.g. 5700 |
| Address | `api.indigent.malcam.co.za` | its own, e.g. `api-test.indigent.malcam.co.za` |
| `VERIFY_PROVIDER` | as configured | **`mock`** |
| People | residents and staff | the demo accounts only |

Never point the test copy at the live database. The seed scripts only touch the
`@demo.local` accounts and `DEMO-` applications, but a test copy sharing a
database with real data is a mistake waiting for a bad day.

### Set it up

On the server, in a **new directory** with its own clone of this repository:

```bash
# 1. A new empty database, nothing to do with the live one.
createdb indigent_test

# 2. Configuration (.env in the new directory).
cat > .env <<'EOF'
NODE_ENV=production
PORT=5700
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/indigent_test?schema=public
JWT_SECRET=<a long random string, different from live>
CORS_ORIGINS=https://test.indigent.malcam.co.za
VERIFY_PROVIDER=mock
EOF

# 3. Schema, then the accounts and the seven applications.
npm ci
npm run db:deploy
DEMO_PASSWORD='<a private password>' npm run db:seed
npm run demo:applications

# 4. Start it however the live one is started (pm2, systemd, ...).
npm start
```

Notes:

- `JWT_SECRET` must differ from the live one, so a token from one copy is never
  valid on the other.
- `CORS_ORIGINS` must list the exact address of the test portal, no trailing slash.
- `db:seed` prints the password it used. Close that terminal afterwards.
- The server will log a warning that `VERIFY_PROVIDER` is `mock` in production. That
  is correct here, and the reason this copy must never be mistaken for the real one.

### The staff portal

Build a separate copy of the admin portal that points at the test API:

```bash
cd indigent-admin-portal
VITE_API_URL=https://api-test.indigent.malcam.co.za/api npm run build
```

Serve `dist/` at the test address. The applicant portal is not needed for this
guide; skip it unless the dry run should also cover applying.

### Keep it closed

- Serve it over HTTPS.
- Restrict it to the people who need it: a password on the web server
  (`auth_basic` in nginx), or an IP allow-list. Either is ten minutes' work.
- Send the address and the password **in separate messages**, ideally on different
  channels.
- Do not give the demo password to a partner, and do not show this instance to one
  as though it were the product. It runs on fake data and is labelled so.

### Reset and clean up

```bash
npm run demo:applications -- --reset   # put the seven applications back as new
npm run demo:applications:remove       # remove them (safe anywhere: only DEMO- apps owned by the demo applicant)
npm run db:demo:remove                 # remove the demo accounts
```

`--reset` refuses to run, and changes nothing, if the database holds any
application that does not belong to the demo applicant. That is the safeguard
against running it on the wrong database. When the dry run is over, drop the test
database (`dropdb indigent_test`) rather than leaving it running.

### What this does not prove

- That VerifyNow answers, accepts the key, or returns what the documentation says.
  Run `npm run verifynow:smoke` (sandbox first) and then the small paid test in
  `VERIFYNOW.md`, using the details of people who have consented.
- That real Home Affairs, bank or deeds data matches the demo rules. The test
  numbers are a stand-in; real answers will be messier.
- Anything about Active Directory sign-in. That needs a real directory and is
  covered in `ACTIVE-DIRECTORY.md`.

Switching the test copy to real checks is a configuration change
(`VERIFY_PROVIDER=verifynow` and a key), but do that on the live system, not here.
A test copy with the real provider and a shared demo password is a way for a
colleague to spend money by accident.
