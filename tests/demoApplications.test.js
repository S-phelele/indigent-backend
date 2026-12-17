const test = require('node:test');
const assert = require('node:assert/strict');

const { CASES, toRecord, PREFIX } = require('../scripts/seed-demo-applications');
const verifyProvider = require('../src/lib/verifyProvider');
const idCheck = require('../src/lib/idCheck');
const saId = require('../src/lib/saIdNumber');

/**
 * The demo applications exist so that someone who has never seen the system can click a
 * button and get a known answer. This holds them to it: each one is run through the
 * built-in test provider and the real evaluation rules, and must produce exactly what
 * docs/DRY-RUN.md promises. If a rule changes, this fails instead of the guide quietly
 * becoming wrong.
 */
const mock = verifyProvider.named('mock');

test('every demo application has a distinct, valid ID number and a DEMO- reference', () => {
  assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length);
  assert.equal(new Set(CASES.map((c) => c.ref)).size, CASES.length);
  for (const c of CASES) {
    assert.equal(saId.validate(c.id).valid, true, `${c.ref} ID number`);
    assert.ok(c.ref.startsWith(PREFIX), c.ref);
  }
});

test('the Home Affairs check gives each application the outcome the guide promises', async () => {
  for (const c of CASES.filter((x) => x.expect.id)) {
    const answer = await mock.checkId({ idNumber: c.id, fullName: c.first, surname: c.surname });
    const { outcome } = idCheck.evaluate(answer, { fullName: c.first, surname: c.surname });
    assert.equal(outcome, c.expect.id, `${c.ref}: ${c.title}`);
  }
});

test('the deeds check gives each application the outcome the guide promises', async () => {
  for (const c of CASES.filter((x) => x.expect.property)) {
    const answer = await mock.checkProperty({ idNumber: c.id });
    const { outcome } = idCheck.evaluateProperty(answer, { tenure: c.tenure, ownsOtherProperty: c.owns });
    assert.equal(outcome, c.expect.property, `${c.ref}: ${c.title}`);
  }
});

test('the bank patterns in the guide hold for the test provider', async () => {
  const bank = async (acc) => idCheck.evaluateBank(await mock.checkBank({ accountNumber: acc }), { accountNumber: acc }).outcome;
  assert.equal(await bank('62000009999'), 'PASS');
  assert.equal(await bank('62000000000'), 'FAIL');         // ends 0000: no such account
  assert.equal(await bank('62000001111'), 'FAIL');         // ends 1111: closed
  assert.equal(await bank('62000002222'), 'INCONCLUSIVE'); // ends 2222: held by someone else
});

test('every demo application is submitted, consented and waiting in the verification queue', () => {
  CASES.forEach((c, i) => {
    const r = toRecord(c, 'owner-id', i);
    assert.equal(r.status, 'PENDING');
    assert.equal(r.approvalStage, 'VERIFICATION');
    assert.equal(r.verificationStage, 'NOT_STARTED');
    assert.ok(r.submittedAt instanceof Date);
    assert.equal(r.consentDataMatching, c.consent);
    assert.equal(r.userId, 'owner-id');
  });
});

test('exactly one demo application withholds consent, to show the consent gate', () => {
  assert.deepEqual(CASES.filter((c) => !c.consent).map((c) => c.ref), ['DEMO-07']);
});

test('the oldest submission comes first, so the queue order is stable', () => {
  const dates = CASES.map((c, i) => toRecord(c, 'o', i).submittedAt.getTime());
  assert.deepEqual([...dates].sort((a, b) => a - b), dates);
});

test('the seed refuses the published demo password in production', async () => {
  const saved = { env: process.env.NODE_ENV, pw: process.env.DEMO_PASSWORD };
  process.env.NODE_ENV = 'production';
  delete process.env.DEMO_PASSWORD;
  delete require.cache[require.resolve('../prisma/seed')];
  try {
    const seed = require('../prisma/seed');
    await assert.rejects(() => seed.seed(), /published password/);
  } finally {
    if (saved.env === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = saved.env;
    if (saved.pw === undefined) delete process.env.DEMO_PASSWORD; else process.env.DEMO_PASSWORD = saved.pw;
    delete require.cache[require.resolve('../prisma/seed')];
  }
});

test('DEMO_PASSWORD overrides the published password', () => {
  const saved = process.env.DEMO_PASSWORD;
  process.env.DEMO_PASSWORD = 'a-private-passphrase';
  delete require.cache[require.resolve('../prisma/seed')];
  try {
    assert.equal(require('../prisma/seed').PASSWORD, 'a-private-passphrase');
  } finally {
    if (saved === undefined) delete process.env.DEMO_PASSWORD; else process.env.DEMO_PASSWORD = saved;
    delete require.cache[require.resolve('../prisma/seed')];
  }
});
