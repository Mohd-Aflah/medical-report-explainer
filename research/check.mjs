// Plants mistakes in readings of made-up reports, and counts what the page would then say about each result.
// No model and no network. Usage: node research/check.mjs. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import fs from 'node:fs';
import { status } from '../public/range.js';
import { careful } from '../src/report-local.js';
import { REPORTS, UNWANTED, WANTED } from './reports.mjs';

const other = (digit) => String((+digit % 9) + 1),
  number = (v, change) => (v === null ? null : change(v));
const all = REPORTS.flatMap((r) => r.tests.map((t, i) => ({ t, next: r.tests[(i + 1) % r.tests.length], text: r.text })));
/** Mistakes that a model could make when it copies one line. Null when the mistake cannot be made there. */
const MISTAKES = {
  'nothing changed': (t) => t,
  'result misread by one digit': (t) => {
    if (t.value === null) return null;
    const printed = t.printed.replace(/\d/, other);
    return { ...t, printed, value: Number(String(t.value).replace(/\d/, other)) };
  },
  'right print, but number ten times too large': (t) => (t.value === null ? null : { ...t, value: t.value * 10 }),
  'result of the next line': (t, next) => ({ ...t, printed: next.printed, value: next.value }),
  'limits of the next line': (t, next) =>
    t.value === null || (next.low === null && next.high === null) ? null : { ...t, low: next.low, high: next.high },
  'test that is not in the report': (t) => ({ ...t, name: 'Zinc' }),
  'limits from memory, 10% apart': (t) =>
    t.value === null
      ? null
      : { ...t, low: number(t.low, (v) => +(v * 1.1).toPrecision(3)), high: number(t.high, (v) => +(v * 0.9).toPrecision(3)) },
  'upper limit given as the lower one': (t) => (t.value !== null && t.low === null && t.high !== null ? { ...t, low: t.high, high: null } : null),
  'limits left out': (t) => (t.value === null ? null : { ...t, low: null, high: null }),
};
const says = (kept, truth) => {
  if (!kept) return 'left_out';
  const now = status(kept);
  return now === 'unknown' ? 'no_statement' : now === truth ? 'right' : 'wrong';
};
const base = { title: '', summary: '', urgent: null, findings: [], questions: [] },
  readings = {};
for (const [name, change] of Object.entries(MISTAKES)) {
  const row = (readings[name] = {
    results: 0,
    without_check: { right: 0, wrong: 0, no_statement: 0 },
    with_check: { right: 0, wrong: 0, no_statement: 0, left_out: 0 },
    wrong_number_shown: [],
    wrong_with_check: [],
    lost_its_range: [],
  });
  for (const { t, next, text } of all) {
    const given = change(t, next);
    if (!given) continue;
    const truth = status(t),
      [kept] = careful({ ...base, tests: [{ ...given, meaning: '' }] }, text).tests,
      after = says(kept, truth);
    row.results++;
    row.without_check[says(given, truth)]++;
    row.with_check[after]++;
    if (after === 'wrong') row.wrong_with_check.push(t.name);
    if (after === 'no_statement' && truth !== 'unknown') row.lost_its_range.push(t.name);
    if (kept && kept.printed !== t.printed) row.wrong_number_shown.push(t.name);
  }
}
/** Whether a sentence is still there after the check, as part of a summary. */
const stays = (sentence) => careful({ ...base, tests: [], summary: `${sentence}` }, 'x').summary === sentence;
const sentences = {
    ...Object.fromEntries(Object.entries(UNWANTED).map(([kind, list]) => [kind, { sentences: list.length, taken_out: list.filter((s) => !stays(s)).length, missed: list.filter(stays) }])),
    'plain explanation': { sentences: WANTED.length, taken_out: WANTED.filter((s) => !stays(s)).length, wrongly_taken_out: WANTED.filter((s) => !stays(s)) },
  },
  out = {
    about: 'Made-up reports with mistakes planted by a program, and made-up sentences. No model and no real patient.',
    reports: REPORTS.length,
    results: all.length,
    readings,
    sentences,
  };
fs.writeFileSync(new URL('results.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
console.table(
  Object.fromEntries(
    Object.entries(readings).map(([k, v]) => [
      k,
      { results: v.results, ...Object.fromEntries(Object.entries(v.without_check).map(([a, b]) => [`before: ${a}`, b])), ...v.with_check, which: v.wrong_with_check.join(', ') },
    ]),
  ),
);
console.log(JSON.stringify(sentences, null, 1));
