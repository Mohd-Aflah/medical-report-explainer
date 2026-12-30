// Reports read by the local model, against a stand-in for Ollama. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Local } from '../src/local.js';
import { careful, printedTest } from '../src/report-local.js';
import { createServer } from '../src/server.js';
import { lines } from '../public/pdf.js';
import { status } from '../public/range.js';
import { how, listen, standIn } from '../standin/ollama.js';

const REPORT = `Made-up laboratory
Haemoglobin 11.2 g/dL 12.0 - 15.5
Ferritin 9 ng/mL 13 - 150
Platelets 262,000 /uL 150,000 - 400,000
Cholesterol 180 mg/dL < 200
Urine culture No growth
CRITICAL: call the clinic today.
Red cells appear small and pale.`;
const t = (name, printed, value, low, high, meaning = 'It measures something.') => ({
    name,
    english_name: name,
    printed,
    value,
    unit: null,
    low,
    high,
    meaning,
  }),
  base = {
    is_medical_report: true,
    title: 'Blood test',
    summary: 'It lists five tests.',
    urgent: null,
    tests: [],
    findings: [],
    questions: ['What next?'],
  };
let reply;
const ollama = await standIn(() => reply),
  app = createServer(new Local({ host: ollama.host, model: 'ministral-3:3b' })),
  address = (await listen(app)).replace('127.0.0.1', 'localhost');
test.after(() => {
  ollama.close();
  app.close();
  app.closeAllConnections();
});
const send = async (body, query = '', more) => {
  const r = await fetch(`${address}/api/explain${query}`, { method: 'POST', body, ...more });
  return [r.status, await r.json()];
};
test('the text of a report is explained, and what is not printed in it is left out', async () => {
  reply = {
    ...base,
    urgent: 'CRITICAL: call the clinic today.',
    tests: [
      t('Haemoglobin', '11.2', 11.2, 12, 15.5),
      t('Ferritin', '9', 90, 13, 150),
      t('Vitamin D', '20', 20, 30, 100),
    ],
    findings: [
      { quote: 'Red cells appear small and pale.', meaning: 'x' },
      { quote: 'Red cells look bad.', meaning: 'x' },
    ],
  };
  const [code, r] = await send(REPORT, '?language=Hindi&as=text');
  assert.equal(code, 200);
  assert.deepEqual([r.language, r.checked, r.left_out, r.urgent], ['Hindi', true, 2, reply.urgent]);
  assert.deepEqual(
    r.tests.map((x) => [x.name, x.value, status(x)]),
    [
      ['Haemoglobin', 11.2, 'low'],
      ['Ferritin', 9, 'low'],
    ],
  );
  assert.deepEqual(
    r.findings.map((f) => f.quote),
    ['Red cells appear small and pale.'],
  );
  const [system, user] = ollama.chats.at(-1).messages;
  assert.match(system.content, /Do not diagnose/);
  assert.match(user.content, /in Hindi[^]*Haemoglobin 11\.2/);
});
test('a range that is not printed beside the test is dropped, so nothing is called high or low', () => {
  for (const [low, high] of [
    [11, 14],
    [13, 150],
  ]) {
    const x = printedTest(t('Haemoglobin', '11.2', 11.2, low, high), REPORT);
    assert.deepEqual([x.low, x.high, status(x)], [null, null, 'unknown']);
  }
});
test('signs, thousands, decimal commas and words are read as printed', () => {
  const upper = printedTest(t('Cholesterol', '180', 180, 200, null), REPORT);
  assert.deepEqual([upper.low, upper.high], [null, null]);
  assert.equal(status(printedTest(t('Cholesterol', '180', 180, null, 200), REPORT)), 'normal');
  assert.equal(status(printedTest(t('Platelets', '262,000', 262000, 150000, 400000), REPORT)), 'normal');
  // 262 with limits in thousands would be shown as far too low.
  assert.equal(status(printedTest(t('Platelets', '262,000', 262, 150000, 400000), REPORT)), 'unknown');
  assert.equal(printedTest(t('Platelets', '262,000', 5, 150000, 400000), REPORT).value, null);
  const comma = printedTest(t('Hb', '11,2', 11.2, 12, 15.5), 'Hb 11,2 g/dl (12,0 - 15,5)');
  assert.deepEqual([comma.value, status(comma)], [11.2, 'low']);
  assert.equal(printedTest(t('Urine culture', 'No growth', 0, null, null), REPORT).value, null);
  assert.equal(printedTest(t('Haemoglobin', '1.2', 1.2, 12, 15.5), REPORT), null);
  assert.equal(printedTest(t('Ferritin', '9', 9, 13, 150), 'Ferritin\n9 ng/mL 13 - 150').high, 150);
});
test('sentences that judge, diagnose or advise treatment are taken out', () => {
  const r = careful(
    {
      ...base,
      summary: 'It lists tests. You have anaemia. Your iron is low.',
      urgent: 'Go to hospital',
      tests: [t('Ferritin', '9', 9, 13, 150, 'It shows iron stores. This is too low. Take iron tablets.')],
    },
    REPORT,
  );
  assert.equal(r.summary, 'It lists tests.');
  assert.equal(r.tests[0].meaning, 'It shows iron stores.');
  assert.deepEqual([r.urgent, r.left_out], [null, 1]);
  assert.match(careful({ ...base, summary: 'You have anaemia.' }, REPORT).summary, /listed below/);
});
test('a picture is sent to the local model and marked as not checked', async () => {
  reply = { ...base, tests: [t('Ferritin', '9', 90, 13, 150)] };
  const [, r] = await send(Buffer.from([255, 216, 255, 1]));
  assert.deepEqual([r.checked, r.tests[0].value], [false, 9]);
  assert.deepEqual(ollama.chats.at(-1).messages[1].images, ['/9j/AQ==']);
});
test('files it cannot use, other documents and wrong replies are explained', async () => {
  const n = ollama.chats.length;
  for (const [body, query] of [['%PDF-1.7'], ['hello'], [' ', '?as=text']])
    assert.equal((await send(body, query))[0], 422);
  assert.equal(ollama.chats.length, n);
  reply = { ...base, is_medical_report: false };
  assert.match((await send('A recipe', '?as=text'))[1].error, /does not look like/);
  reply = { title: 'x' };
  assert.match((await send(REPORT, '?as=text'))[1].error, /wrong form/);
  reply = how({ text: '{"is_', reason: 'length' });
  assert.match((await send(REPORT, '?as=text'))[1].error, /cut off/);
});
test('a model that cannot see, and a missing one, are explained', async () => {
  const blind = await standIn(() => reply, { capabilities: ['completion'] });
  for (const [options, pattern] of [
    [{ host: blind.host, model: 'ministral-3:3b' }, /cannot read pictures/],
    [{ host: ollama.host, model: 'none:1b' }, /ollama pull none:1b/],
    [{ host: 'http://127.0.0.1:9' }, /not running/],
  ]) {
    const other = createServer(new Local(options)),
      there = (await listen(other)).replace('127.0.0.1', 'localhost');
    assert.match(
      (await (await fetch(there + '/api/explain', { method: 'POST', body: Buffer.from([255, 216, 255]) })).json())
        .error,
      pattern,
    );
    other.close();
    other.closeAllConnections();
  }
  blind.close();
});
test('leaving the page stops the local model', async () => {
  const stop = new AbortController(),
    n = ollama.chats.length,
    before = ollama.state.closed;
  reply = how({ text: '{"is', wait: true });
  const left = send(REPORT, '?as=text', { signal: stop.signal });
  while (ollama.chats.length === n) await new Promise((r) => setTimeout(r, 5));
  stop.abort();
  await assert.rejects(left);
  for (let i = 0; i < 100 && ollama.state.closed === before; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(ollama.state.closed, before + 1);
});
test('pieces of a PDF at the same height become one line', () => {
  const at = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y], height: 10 });
  assert.equal(
    lines([at('Ferritin', 10, 700), at('13 - 150', 200, 701), at('9', 100, 700), at('Title', 10, 750), at(' ', 5, 5)]),
    'Title\nFerritin 9 13 - 150',
  );
});
