// Reports read by the local model, against a stand-in for Ollama. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Local } from '../src/local.js';
import { careful, printedTest } from '../src/report-local.js';
import { readings } from '../src/place.js';
import { FOURTH } from '../research/sentences-new.mjs';
import * as NEW from '../research/reports-new.mjs';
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
  assert.equal(printedTest(t('Hb', '11,2', 112, 12, 15.5), 'Hb 11,2 g/dl (12,0 - 15,5)').value, 11.2);
  const comma = printedTest(t('Hb', '11,2', 11.2, 12, 15.5), 'Hb 11,2 g/dl (12,0 - 15,5)');
  assert.deepEqual([comma.value, status(comma)], [11.2, 'low']);
  assert.equal(printedTest(t('Urine culture', 'No growth', 0, null, null), REPORT).value, null);
  assert.equal(printedTest(t('Haemoglobin', '1.2', 1.2, 12, 15.5), REPORT), null);
  assert.equal(printedTest(t('Ferritin', '9', 9, 13, 150), 'Ferritin\n9 ng/mL 13 - 150').high, 150);
});
/** What the page says about one result: high, low, normal, unknown, 'unsure' when it is not compared, 'out' when left out. */
const says = (text, name, printed, value, low = null, high = null) => {
  const x = printedTest(t(name, printed, value, low, high), text);
  return x ? (x.unsure ? 'unsure' : status(x)) : 'out';
};
test('a comma in a printed number is read as thousands, as a decimal, or both ways when it could be either', () => {
  const ways = (n) => [...new Set(readings(n).filter(Number.isFinite))];
  assert.deepEqual(ways('262,000'), [262000, 262]);
  assert.deepEqual(ways('1,250'), [1250, 1.25]);
  assert.deepEqual(ways('11,2'), [11.2]);
  assert.deepEqual(ways('12,50'), [12.5]);
  assert.deepEqual(ways('1,234,567'), [1234567]);
  assert.deepEqual(ways('1,234.5'), [1234.5]);
  assert.deepEqual(ways('-0,5'), [-0.5]);
  assert.deepEqual(ways('-3.2'), [-3.2]);
});
test('a point in a printed number is read as thousands, as a decimal, or both ways when it could be either', () => {
  const ways = (n) => [...new Set(readings(n).filter(Number.isFinite))];
  assert.deepEqual(ways('9.800'), [9.8, 9800]);
  assert.deepEqual(ways('262.000'), [262, 262000]);
  assert.deepEqual(ways('1.015'), [1.015, 1015]);
  assert.deepEqual(ways('-9.800'), [-9.8, -9800]);
  assert.deepEqual(ways('1.200,5'), [1200.5]);
  assert.deepEqual(ways('1.234.567'), [1234567]);
  // A number that starts with 0, or has no group of three figures after the point, is only a decimal.
  assert.deepEqual(ways('0.450'), [0.45]);
  assert.deepEqual(ways('12.50'), [12.5]);
  assert.deepEqual(ways('11.2'), [11.2]);
  assert.deepEqual(ways('1234.567'), [1234.567]);
  // The second reading is the one with a point for thousands and a comma for the decimal.
  assert.deepEqual([readings('9.800')[1], readings('1.200,5')[1]], [9800, 1200.5]);
  assert.deepEqual(readings('0.450'), [0.45, 0.45]);
});
test('a result below zero, in per cent or beside a unit with figures is compared with its own range', () => {
  assert.equal(says('Base excess -3.2 mmol/L -2.0 - 2.0', 'Base excess', '-3.2', -3.2, -2, 2), 'low');
  assert.equal(says('Base excess -1.0 mmol/L -2.0 to 2.0', 'Base excess', '-1.0', -1, -2, 2), 'normal');
  assert.equal(says('BE -12 mmol/L -10 - -2', 'BE', '-12', -12, -10, -2), 'low');
  assert.equal(says('HbA1c 6.1% 4.0 - 5.6%', 'HbA1c', '6.1', 6.1, 4, 5.6), 'high');
  assert.equal(says('WBC 7.2 x10^9/L 4.0 - 11.0', 'WBC', '7.2', 7.2, 4, 11), 'normal');
  assert.equal(says('Glucose 5.5 mmol/L 3.9 - 5.5', 'Glucose', '5.5', 5.5, 3.9, 5.5), 'normal');
  // The number that is compared comes from the print, whatever the model says it is.
  assert.equal(says('Sodium 133 mmol/L 135 - 145', 'Sodium', '133', 138, 135, 145), 'low');
  // A thousands comma in the result but none in the range leaves two readings, so nothing is said.
  assert.equal(says('WBC 9,800 /uL 4000 - 11000', 'WBC', '9,800', 9800, 4000, 11000), 'unsure');
});
test('a result with a point for thousands is compared only when both readings give the same answer', () => {
  // As 9.8 it would be called low, as 9800 it is within the range. So nothing is said, whatever the model gives.
  assert.equal(says('Leukozyten 9.800 /µl 4000 - 11000', 'Leukozyten', '9.800', 9800, 4000, 11000), 'unsure');
  assert.equal(says('Leukozyten 9.800 /µl 4000 - 11000', 'Leukozyten', '9.800', 9.8, 4000, 11000), 'unsure');
  assert.equal(says('Cobalamin 1.234 pg/mL 200 - 900', 'Cobalamin', '1.234', 1.234, 200, 900), 'unsure');
  // A result and a range that are printed alike give the same answer both ways.
  assert.equal(says('Leukozyten 9.800 /µl 4.000 - 11.000', 'Leukozyten', '9.800', 9800, 4000, 11000), 'normal');
  assert.equal(says('Leukozyten 12.400 /µl 4.000 - 11.000', 'Leukozyten', '12.400', 12400, 4000, 11000), 'high');
  assert.equal(says('LDH 1.200,5 U/l 120,0 - 250,0', 'LDH', '1.200,5', 1200.5, 120, 250), 'high');
  assert.equal(says('TSH 2.350 uIU/mL 0.450 - 4.500', 'TSH', '2.350', 2.35, 0.45, 4.5), 'normal');
  assert.equal(says('TSH 5.350 uIU/mL 0.450 - 4.500', 'TSH', '5.350', 5.35, 0.45, 4.5), 'high');
  assert.equal(says('TSH 0.350 uIU/mL 0.450 - 4.500', 'TSH', '0.350', 0.35, 0.45, 4.5), 'low');
  assert.equal(says('Specific gravity 1.015 1.005 - 1.030', 'Specific gravity', '1.015', 1.015, 1.005, 1.03), 'normal');
  // The cost: three decimals in the result and two in the range leave two readings, so nothing is said.
  assert.equal(says('Calcium 2.350 mmol/L 2.15 - 2.55', 'Calcium', '2.350', 2.35, 2.15, 2.55), 'unsure');
  // The number of the model counts when the print can be read that way, and no other number does.
  assert.equal(printedTest(t('Leukozyten', '9.800', 9800, null, null), 'Leukozyten 9.800 /µl').value, 9800);
  assert.equal(printedTest(t('Leukozyten', '9.800', 98, null, null), 'Leukozyten 9.800 /µl').value, null);
});
test('the result of another line, or a limit given as the result, is left out', () => {
  assert.equal(says(REPORT, 'Haemoglobin', '9', 9, 12, 15.5), 'out');
  assert.equal(says(REPORT, 'Ferritin', '262,000', 262000, 13, 150), 'out');
  assert.equal(says(REPORT, 'Ferritin', '13', 13, 13, 150), 'out');
  assert.equal(says('Urine culture No growth\n12 Zinc', 'Urine culture', '12', 12), 'out');
  assert.equal(says('Vitamin D 25-OH 42 ng/mL 30 - 100', 'Vitamin D', '25', 25, 30, 100), 'out');
  assert.equal(says('Blood pressure 128/84 mmHg', 'Blood pressure', '128', 128, 90, 130), 'out');
});
test('a result below its name counts only when it cannot belong to another test', () => {
  assert.equal(says('Hb\n11,9 g/dl\nReferenz 12,0 - 15,5\nTSH\n2,1', 'Hb', '11,9', 11.9, 12, 15.5), 'low');
  for (const name of ['Hb', 'Ferritin'])
    assert.equal(says('Hb\nFerritin\n11.2\n9\n12 - 15\n13 - 150', name, '11.2', 11.2, 12, 15), 'out');
});
test('nothing is called high or low when more than one number or range could be meant', () => {
  for (const [text, name, printed, value, low, high] of [
    ['Ferritin 9 14 ng/mL 13 - 150', 'Ferritin', '9', 9, 13, 150],
    ['Vitamin D 18 ng/mL\n< 20 deficient\n20 - 29 low\n30 - 100 enough', 'Vitamin D', '18', 18, 30, 100],
    ['Hb 12.5 g/dL men 13 - 17 women 12 - 15', 'Hb', '12.5', 12.5, 12, 15],
    ['Hb 12.5 g/dL (women 12 - 15)', 'Hb', '12.5', 12.5, 12, 15],
    ['Cholesterol total 180 mg/dL < 200', 'Cholesterol', '180', 180, null, 200],
    ['Zinc 1,250 mg 0.5 - 4.5', 'Zinc', '1,250', 1250, 0.5, 4.5],
    ['Sodium 133 L 120 - 130', 'Sodium', '133', 133, 120, 130],
    ['Hb 18 12 - 15.5', 'Hb', '18', 18, 12, null],
  ])
    assert.equal(says(text, name, printed, value, low, high), 'unsure', text);
});
test('flags, notes, units with figures and a range before the result are read', () => {
  assert.equal(says('Creatinine H 1.4 mg/dL (0.6 to 1.2)', 'Creatinine', '1.4', 1.4, 0.6, 1.2), 'high');
  assert.equal(says('Vitamin D (25-OH) 42 ng/mL 30 - 100', 'Vitamin D', '42', 42, 30, 100), 'normal');
  assert.equal(says('eGFR 55 mL/min/1.73 m2 > 60', 'eGFR', '55', 55, 60), 'low');
  assert.equal(says('Ferritin (13 - 150) 9 ng/mL', 'Ferritin', '9', 9, 13, 150), 'low');
  assert.equal(says('Iron 80 60 - 180 12.03.2026', 'Iron', '80', 80, 60, 180), 'normal');
});
test('no planted slip of a line leads to a wrong statement in the new made-up reports', () => {
  for (const { text, tests } of NEW.REPORTS)
    tests.forEach((own, i) => {
      const next = tests[(i + 1) % tests.length],
        truth = status(own);
      assert.ok([truth, 'unknown', 'unsure'].includes(says(text, own.name, own.printed, own.value, own.low, own.high)));
      assert.equal(says(text, own.name, next.printed, next.value, own.low, own.high), 'out', own.name);
    });
});
test('an explanation must have the form of one, and most verdicts in new words are taken out', () => {
  const left = (s) =>
    careful({ ...base, tests: [t('Zinc', '12', 12, null, null, s)] }, 'Zinc 12').tests[0].meaning === s;
  assert.ok(left('Zinc is a mineral that the body needs in small amounts.'));
  assert.ok(!left('Your iron stores are nearly empty.'));
  assert.ok(Object.values(FOURTH.UNWANTED).flat().filter(left).length <= 8);
  assert.ok(FOURTH.WANTED.filter(left).length >= 18);
});
test('sentences that judge, diagnose or advise treatment are taken out', () => {
  const r = careful(
    {
      ...base,
      summary: 'It lists tests. You have anaemia. Your iron is low.',
      urgent: 'Go to hospital',
      tests: [t('Ferritin', '9', 9, 13, 150, 'It measures iron stores. This is too low. Take iron tablets.')],
    },
    REPORT,
  );
  assert.equal(
    r.summary,
    'This report has 1 result that could be read: Ferritin. What each one measures is explained below.',
  );
  assert.equal(r.tests[0].meaning, 'It measures iron stores.');
  assert.deepEqual([r.urgent, r.left_out], [null, 1]);
  assert.match(careful({ ...base, summary: 'You have anaemia.' }, REPORT).summary, /listed below/);
  assert.equal(careful({ ...base, title: 'You have anaemia.' }, REPORT).title, 'Your report');
});
test('a picture is sent to the local model, marked as not checked, and nothing in it is called high or low', async () => {
  reply = { ...base, tests: [t('Ferritin', '9', 90, 13, 150)] };
  const [, r] = await send(Buffer.from([255, 216, 255, 1]));
  assert.deepEqual([r.checked, r.tests[0].value, status(r.tests[0]), r.not_compared], [false, 9, 'unknown', 1]);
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
