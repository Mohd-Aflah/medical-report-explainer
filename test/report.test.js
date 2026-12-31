import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { createServer } from '../src/server.js';
import { status, track, rangeText } from '../public/range.js';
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
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: JSON.stringify(reply) } },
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
