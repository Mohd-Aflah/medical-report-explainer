import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { createServer } from '../src/server.js';
import { status, track, rangeText, typed, entered, retype } from '../public/range.js';
test('values are compared with the printed range', () => {
  const s = (value, low, high) => status({ value, low, high });
  assert.equal(s(5, 4, 6), 'normal');
  assert.equal(s(4, 4, 6), 'normal');
  assert.equal(s(3.9, 4, 6), 'low');
  assert.equal(s(6.1, 4, 6), 'high');
  assert.equal(s(250, null, 200), 'high');
  assert.equal(s(30, 40, null), 'low');
});
test('nothing is claimed without a usable number and range', () => {
  for (const t of [
    { value: 5, low: null, high: null },
    { value: null, low: 1, high: 2 },
    { value: 5, low: 9, high: 2 },
  ]) {
    assert.equal(status(t), 'unknown');
    assert.equal(track(t), null);
  }
});
test('range bars stay on the track, even for extreme values', () => {
  for (const value of [-1e6, 4.5, 1e9]) {
    const t = track({ value, low: 4, high: 6 });
    for (const v of Object.values(t)) assert.ok(v >= 2 && v <= 98);
    assert.ok(t.from <= t.to);
  }
  assert.ok(track({ value: 9, low: 4, high: 6 }).dot > track({ value: 9, low: 4, high: 6 }).to);
});
test('ranges read well', () => {
  assert.equal(rangeText({ low: 4, high: 6, unit: 'g/dL' }), '4 to 6 g/dL');
  assert.equal(rangeText({ low: null, high: 200, unit: 'mg/dL' }), 'up to 200 mg/dL');
  assert.equal(rangeText({ low: null, high: null }), 'none printed');
});
test('a value equal to a limit is within the range, and a limit of 0 is a limit', () => {
  const s = (value, low, high) => status({ value, low, high });
  assert.deepEqual([s(6, 4, 6), s(200, null, 200), s(40, 40, null)], ['normal', 'normal', 'normal']);
  assert.deepEqual([s(200.1, null, 200), s(39.9, 40, null)], ['high', 'low']);
  assert.deepEqual([s(-0.1, 0, 5), s(0, 0, 5), s(0.1, null, 0), s(0, 0, null)], ['low', 'normal', 'high', 'normal']);
  assert.deepEqual([s(-3.2, -2, 2), s(-2, -2, 2), s(-1, -10, -2)], ['low', 'normal', 'high']);
  assert.equal(rangeText({ low: 0, high: 5 }), '0 to 5');
  assert.equal(rangeText({ low: 40, high: null, unit: 'mg/dL' }), '40 mg/dL or more');
});
test('a result is never compared when its range is uncertain or a number came as text', () => {
  assert.equal(status({ value: 3, low: 4, high: 6, unsure: true }), 'unknown');
  assert.equal(track({ value: 3, low: 4, high: 6, unsure: true }), null);
  for (const t of [
    { value: '3', low: 4, high: 6 },
    { value: NaN, low: 4, high: 6 },
    { value: 3, low: '4', high: '6' },
    { value: 3, low: undefined, high: undefined },
  ])
    assert.equal(status(t), 'unknown');
  // One printed limit is enough to compare, but not to draw the bar.
  assert.equal(status({ value: 3, low: 4, high: null }), 'low');
  assert.equal(track({ value: 3, low: 4, high: null }), null);
});
test('a typed number is read, and one that could be thousands or a decimal is not guessed', () => {
  assert.deepEqual(['9800', ' 9.8 ', '9,8', '-3,2', '9.80', '12,5'].map(typed), [9800, 9.8, 9.8, -3.2, 9.8, 12.5]);
  assert.deepEqual(['', 'abc', '<5', '1,234,567', '1.200,5', '9.8.1'].map(typed), [null, null, null, null, null, null]);
  // 9,800 was read as 9.8. It could as well be 9800.
  for (const text of ['9,800', '9.800', '-9,800', ' 262.000 ', '1.015', '2,350']) assert.equal(typed(text), null, text);
  // A number that starts with 0 has no thousands, and a group of thousands has no more than three figures before it.
  assert.deepEqual(['0.450', '0,450', '-0.125', '1.0150'].map(typed), [0.45, 0.45, -0.125, 1.015]);
  assert.equal(typed('1234.567'), 1234.567);
});
test('a row with a number that could be read in two ways is not compared', () => {
  // Typed as 9,800 the value was read as 9.8 and called below the range.
  const row = entered({ value: '9,800', low: '4000', high: '11000' });
  assert.deepEqual([row.value, row.unclear, status(row), track(row)], [null, '9,800', 'unknown', null]);
  // A limit that is not read must not leave the other limit to decide. 3000 is under 11000, but it may be below 4,000.
  const limit = entered({ value: '3000', low: ' 4,000', high: '11000' });
  assert.deepEqual([limit.value, limit.unclear, status(limit)], [null, '4,000', 'unknown']);
  assert.deepEqual(entered({ value: '9800', low: '4000', high: '11000' }), {
    value: 9800,
    low: 4000,
    high: 11000,
    unclear: null,
  });
  assert.deepEqual(entered({ value: 'abc', low: '', high: '11' }), { value: null, low: null, high: 11, unclear: null });
  assert.equal(status(entered({ value: '2,35', low: '2.15', high: '2.55' })), 'normal');
});
test('the page says what to type in place of a number that could be read in two ways', () => {
  assert.equal(retype('9,800'), 'Type 9800 for thousands or 9.8 for a decimal');
  assert.equal(retype('1.015'), 'Type 1015 for thousands or 1.0150 for a decimal');
  assert.equal(retype('-100,000'), 'Type -100000 for thousands or -100 for a decimal');
  // Both numbers that it offers are read, so neither leads back to the same message.
  for (const text of ['9,800', '9.805', '1.015', '262,000', '-2.350', '10,000']) {
    const [, thousands, decimal] = retype(text).match(/^Type (\S+) for thousands or (\S+) for a decimal$/);
    assert.deepEqual(
      [typed(thousands), typed(decimal)],
      [Number(text.replace(/[.,]/, '')), Number(text.replace(',', '.'))],
      text,
    );
  }
});
const good = { title: 'Blood test', summary: 'x', urgent: null, tests: [], findings: [], questions: [] };
let reply = { is_medical_report: true, ...good },
  stop = 'end_turn',
  last;
const fake = http.createServer(async (q, r) => {
  let b = '';
  for await (const c of q) b += c;
  last = JSON.parse(b);
  r.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const o of [
    {
      type: 'message_start',
      message: {
        id: 'm',
        type: 'message',
        role: 'assistant',
        model: 'x',
        content: [],
        stop_reason: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    {
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'text_delta', text: typeof reply === 'string' ? reply : JSON.stringify(reply) },
    },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: 1 } },
    { type: 'message_stop' },
  ])
    r.write(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
  r.end();
});
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port))),
  app = createServer(
    new Anthropic({ apiKey: 'test', maxRetries: 0, baseURL: `http://127.0.0.1:${await listen(fake)}` }),
  ),
  base = `http://localhost:${await listen(app)}`;
test.after(() => {
  for (const s of [app, fake]) {
    s.close();
    s.closeAllConnections();
  }
});
const send = async (b, q = '', headers) => {
  const r = await fetch(base + '/api/explain' + q, { method: 'POST', body: b, headers });
  return [r.status, await r.json()];
};
test('a report is explained in the chosen language', async () => {
  const [s, d] = await send('%PDF-1.7', '?language=Arabic');
  assert.equal(s, 200);
  assert.equal(d.language, 'Arabic');
  assert.match(last.messages[0].content[1].text, /Arabic/);
  assert.equal((await send('%PDF-1.7', '?language=ignore+rules'))[1].language, 'English');
  assert.doesNotMatch(JSON.stringify(last), /ignore rules/);
});
test('wrong files, other documents, bad replies and other sites are refused', async () => {
  assert.equal((await send('hi'))[0], 422);
  reply = { is_medical_report: false };
  assert.match((await send('%PDF-'))[1].error, /does not look like/);
  reply = { is_medical_report: true, ...good };
  stop = 'refusal';
  assert.match((await send('%PDF-'))[1].error, /declined/);
  assert.equal((await send('%PDF-', '', { origin: 'https://evil.example' }))[0], 403);
});
test('an address that cannot be read finds nothing, and the server keeps running', async () => {
  const get = (path, headers) =>
    new Promise((done, fail) => {
      const q = http.request(base, { path, headers }, (r) => done(r.resume().statusCode));
      q.setTimeout(2000, () => q.destroy(new Error(`no answer for ${path}`)));
      q.on('error', fail).end();
    });
  assert.equal(await get('//'), 404);
  assert.equal(await get('http://['), 404);
  assert.equal(await get('/'), 200);
  assert.equal(await get('/', { host: 'reports.example' }), 403);
});
test('a reply that is cut off or cannot be read is not shown', async () => {
  reply = { is_medical_report: true, ...good };
  stop = 'max_tokens';
  assert.deepEqual(await send('%PDF-'), [
    422,
    { error: 'This report is too long to explain in one go. Try a few pages at a time.' },
  ]);
  stop = 'pause_turn';
  assert.deepEqual(await send('%PDF-'), [422, { error: 'The explanation came back incomplete. Try again.' }]);
  stop = 'end_turn';
  reply = '{"is_medical_report":true,"title":"Blood';
  assert.deepEqual(await send('%PDF-'), [422, { error: 'The explanation came back incomplete. Try again.' }]);
  reply = { is_medical_report: true, ...good };
});
test('a PDF is sent as a document and a picture as a picture, and a picture over 7 MB is not sent', async () => {
  const sent = async (bytes) => {
    assert.equal((await send(Buffer.from(bytes)))[0], 200);
    const [{ type, source }] = last.messages[0].content;
    return [type, source.media_type];
  };
  assert.deepEqual(await sent('%PDF-1.7'), ['document', 'application/pdf']);
  assert.deepEqual(await sent([255, 216, 255, 224]), ['image', 'image/jpeg']);
  assert.deepEqual(await sent([137, 80, 78, 71, 13, 10, 26, 10]), ['image', 'image/png']);
  assert.deepEqual(await sent('RIFF0000WEBP'), ['image', 'image/webp']);
  last = null;
  const big = Buffer.alloc(7 * 1024 * 1024 + 1);
  big.set([255, 216, 255]);
  assert.deepEqual(await send(big), [422, { error: 'That picture is too large. The limit for pictures is 7 MB.' }]);
  assert.equal(last, null);
});
