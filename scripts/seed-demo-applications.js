#!/usr/bin/env node
/**
 * Seven demonstration applications, so a dry run has something to open.
 *
 *     npm run demo:applications            create any that are missing
 *     npm run demo:applications -- --reset  delete and recreate them (clears any checks you ran)
 *     npm run demo:applications:remove     take them out again
 *
 * ## Why this exists
 *
 * The verification queue lists submitted applications, and a freshly seeded database
 * has none. Somebody signing in as a verification officer for the first time sees an
 * empty queue and cannot find the checks they were asked to try. These seven are
 * submitted, consented, and waiting for verification, each built so that a different
 * button gives a different answer.
 *
 * ## How the outcomes are chosen
 *
 * The built-in test provider decides from the LAST FOUR DIGITS of the ID number, so each
 * application's number ends in a deliberate pattern (see CASES, and docs/DRY-RUN.md).
 * Nothing real is involved: the people, numbers and addresses are invented, and every
 * result is labelled "[Test data]".
 *
 * ## What it will not do
 *
 *  - It needs the demo applicant (`npm run db:seed`) and attaches everything to that
 *    account. It never touches an application owned by anyone else.
 *  - It refuses to run if the database already holds applications belonging to other
 *    people, because that looks like real data. `--force` overrides it, on purpose.
 */
const saId = require('../src/lib/saIdNumber');
const { DOMAIN } = require('../prisma/seed');

const OWNER_EMAIL = `applicant${DOMAIN}`;
const PREFIX = 'DEMO-';

/**
 * `expect` is what the built-in test provider answers for that application's ID number
 * (and, for deeds, its declared tenure). tests/demoApplications.test.js checks every line,
 * so this table and the guide cannot drift from what the system does.
 */
const CASES = [
  { ref: 'DEMO-01', first: 'Thandi', surname: 'Nkosi', id: '7905015009085', tenure: 'TENANT', owns: false, consent: true,
    title: 'Everything checks out',
    expect: { id: 'PASS', property: 'PASS' },
    try: 'Run all three checks. For the bank check pick any bank and use an account number that does not end in 0000, 1111 or 2222, for example 62000009999. Then try 0000, 1111 and 2222 to see no account, closed, and held by someone else.' },
  { ref: 'DEMO-02', first: 'Sipho', surname: 'Dlamini', id: '6501015001111', tenure: 'TENANT', owns: false, consent: true,
    title: 'The ID holder is recorded as deceased',
    expect: { id: 'FAIL' },
    try: 'Check ID with Home Affairs. Expect a FAIL saying the holder is recorded as deceased.' },
  { ref: 'DEMO-03', first: 'Lindiwe', surname: 'Mokoena', id: '8001015002222', tenure: 'TENANT', owns: false, consent: true,
    title: 'A different name on the register (maiden name)',
    expect: { id: 'INCONCLUSIVE' },
    try: 'Check ID with Home Affairs. Expect INCONCLUSIVE: the ID exists but the name differs, so a person decides. It is never an automatic failure.' },
  { ref: 'DEMO-04', first: 'Bongani', surname: 'Zulu', id: '7408015000000', tenure: 'TENANT', owns: false, consent: true,
    title: 'No record at Home Affairs',
    expect: { id: 'FAIL' },
    try: 'Check ID with Home Affairs. Expect a FAIL: no record of this ID number.' },
  { ref: 'DEMO-05', first: 'Nomsa', surname: 'Khumalo', id: '8206015003333', tenure: 'TENANT', owns: false, consent: true,
    title: 'Owns property but declared none',
    expect: { id: 'PASS', property: 'FAIL' },
    try: 'Check property (deeds). Expect a FAIL: two properties are registered although she declared no other property.' },
  { ref: 'DEMO-06', first: 'Themba', surname: 'Ndlovu', id: '5902015004444', tenure: 'OWNER', owns: false, consent: true,
    title: 'Owns one property, as declared',
    expect: { id: 'PASS', property: 'PASS' },
    try: 'Check property (deeds). Expect a PASS: one registered property, which matches the declared ownership.' },
  { ref: 'DEMO-07', first: 'Zanele', surname: 'Mahlangu', id: '9010015009087', tenure: 'TENANT', owns: false, consent: false,
    title: 'Did not consent to external data checks',
    expect: {},
    try: 'The check buttons are greyed out and the screen says data matching has not been consented to. That is the consent gate working: no consent, no check.' },
];

function toRecord(c, userId, index) {
  const check = saId.validate(c.id);
  const submittedAt = new Date(Date.now() - (CASES.length - index) * 24 * 60 * 60 * 1000);
  return {
    userId,
    status: 'PENDING',
    submittedAt,
    approvalStage: 'VERIFICATION',
    verificationStage: 'NOT_STARTED',
    reference: c.ref,
    fullName: c.first,
    surname: c.surname,
    idNumber: c.id,
    ...(check.valid ? { dateOfBirth: check.birthDate, sex: check.gender } : {}),
    residentialAddress: `${10 + index} Demo Street, Ward 7`,
    wardNumber: '7',
    peopleOnProperty: 3,
    employmentStatus: 'UNEMPLOYED',
    totalHouseholdIncome: 2400,
    incomeBelowThreshold: true,
    tenure: c.tenure,
    ownsOtherProperty: c.owns,
    consentSiteVisit: true,
    consentDataMatching: c.consent,
    declarationTruthful: true,
    applicantCategory: 'STANDARD',
  };
}

async function run(args) {
  const prisma = require('../src/lib/prisma');
  try {
    const owner = await prisma.user.findUnique({ where: { email: OWNER_EMAIL }, select: { id: true } });
    if (!owner) throw new Error(`The demo applicant (${OWNER_EMAIL}) does not exist. Run "npm run db:seed" first.`);

    const mine = { userId: owner.id, reference: { startsWith: PREFIX } };

    // Taking the demo applications out is always safe: they are matched by owner AND by reference.
    if (args.includes('--remove')) {
      const { count } = await prisma.application.deleteMany({ where: mine });
      console.log(`Removed ${count} demo application(s).`);
      return;
    }

    // Real households belong to other people. If any exist, this is not a test database.
    // Checked before anything is deleted, so a refused run changes nothing.
    const others = await prisma.application.count({ where: { NOT: { userId: owner.id } } });
    if (others > 0 && !args.includes('--force')) {
      throw new Error(`This database holds ${others} application(s) that belong to other people, which looks like real data. `
        + 'Demo applications are for a test database only. Re-run with --force if you are sure.');
    }

    if (args.includes('--reset')) {
      const { count } = await prisma.application.deleteMany({ where: mine });
      console.log(`Removed ${count} demo application(s).`);
    }

    const strict = process.env.SA_ID_STRICT === 'true';
    let created = 0;
    for (let i = 0; i < CASES.length; i += 1) {
      const c = CASES[i];
      const exists = await prisma.application.findUnique({ where: { reference: c.ref }, select: { id: true } });
      if (exists) continue;
      await prisma.application.create({ data: toRecord(c, owner.id, i) });
      created += 1;
    }
    console.log(`\n${created} demo application(s) created; ${CASES.length - created} already there.\n`);
    if (strict) console.log('Note: SA_ID_STRICT=true here, and these invented ID numbers do not pass the strict check digit test. Switch it off on the test instance.\n');

    const w = Math.max(...CASES.map((c) => c.title.length));
    for (const c of CASES) console.log(`  ${c.ref}  ${c.title.padEnd(w)}  ${c.first} ${c.surname}`);
    console.log('\nSign in to the admin portal as the verification officer, open "Site visits and checks", and pick one.');
    console.log('The full script, with what to expect for each, is docs/DRY-RUN.md.\n');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  run(process.argv.slice(2)).catch((error) => {
    console.error(`\n${error.message}\n`);
    process.exit(1);
  });
}

module.exports = { CASES, OWNER_EMAIL, PREFIX, toRecord };
