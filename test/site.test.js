// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE, WORDS, ASK } from '../public/content.js';
import { status } from '../public/range.js';
import { SCHEMA } from '../src/report.js';
import { find } from '../src/files.js';
test('the example has every field the model must return', () => {
  for (const key of SCHEMA.required.filter((k) => k !== 'is_medical_report')) assert.ok(key in EXAMPLE, key);
  for (const t of EXAMPLE.tests) assert.deepEqual(Object.keys(t).sort(), [...SCHEMA.properties.tests.items.required].sort());
  assert.deepEqual(EXAMPLE.tests.filter((t) => status(t) !== 'normal').map((t) => t.name), ['Haemoglobin', 'Ferritin']);
});
test('no test description says whether the result is good or bad', () => {
  for (const t of EXAMPLE.tests) assert.doesNotMatch(t.meaning, /\b(your|too|high|low|normal|abnormal)\b/i);
});
test('words are listed once and questions end with a question mark', () => {
  assert.equal(new Set(WORDS.map(([w]) => w)).size, WORDS.length);
  for (const q of [...ASK, ...EXAMPLE.questions]) assert.ok(q.endsWith('?'), q);
});
test('the server hands out the site and nothing outside it', async () => {
  assert.match((await find('/')).type, /html/);
  assert.match((await find('/documentation/safety/')).type, /html/);
  for (const path of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/package.json', '/none.js']) assert.equal(await find(path), null, path);
});
