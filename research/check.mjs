// Plants mistakes in readings of made-up reports, and counts what the page would then say about each result.
// The first set was used to find and correct faults. The second was written after the correction. Its sentences led to more
// phrase rules. A third set of sentences, written after those, still found many gaps. It led to the rule that an explanation
// must have the form of one. The fourth set was written after that and led to no change.
// No model and no network. Usage: node research/check.mjs. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import fs from 'node:fs';
import { status } from '../public/range.js';
import { careful } from '../src/report-local.js';
import * as FIRST from './reports.mjs';
import * as SECOND from './reports-new.mjs';
import { THIRD, FOURTH } from './sentences-new.mjs';

const other = (digit) => String((+digit % 9) + 1),
  number = (v, change) => (v === null ? null : change(v));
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
      : {
          ...t,
          low: number(t.low, (v) => +(v * 1.1).toPrecision(3)),
          high: number(t.high, (v) => +(v * 0.9).toPrecision(3)),
        },
  'upper limit given as the lower one': (t) =>
    t.value !== null && t.low === null && t.high !== null ? { ...t, low: t.high, high: null } : null,
  'own limit given as the result': (t) => {
    const limit = t.low ?? t.high;
    return t.value === null || limit === null || limit === t.value ? null : { ...t, printed: null, value: limit };
  },
  'limits left out': (t) => (t.value === null ? null : { ...t, low: null, high: null }),
};
const says = (kept, truth) => {
  if (!kept) return 'left_out';
  const now = status(kept);
  return now === 'unknown' ? 'no_statement' : now === truth ? 'right' : 'wrong';
};
const base = { title: '', summary: '', urgent: null, findings: [], questions: [] };
/** Whether a sentence is still there after the check, as the explanation of a test. */
const line = { name: 'Zinc', printed: '12', value: 12, low: null, high: null },
  stays = (sentence) =>
    careful({ ...base, tests: [{ ...line, meaning: sentence }] }, 'Zinc 12').tests[0].meaning === sentence;
function run({ REPORTS = [], UNWANTED, WANTED }) {
  const all = REPORTS.flatMap((r) =>
      r.tests.map((t, i) => ({ t, next: r.tests[(i + 1) % r.tests.length], text: r.text })),
    ),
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
      // The limit as the report prints it, which is the first number on the line that has its value.
      given.printed ??= text
        .match(/\d+(?:[.,]\d+)*/g)
        .find((n) => [n.replace(/,/g, ''), n.replace(',', '.')].some((x) => +x === given.value));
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
  const sentences = {
    ...Object.fromEntries(
      Object.entries(UNWANTED).map(([kind, list]) => [
        kind,
        { sentences: list.length, taken_out: list.filter((s) => !stays(s)).length, missed: list.filter(stays) },
      ]),
    ),
    'plain explanation': {
      sentences: WANTED.length,
      taken_out: WANTED.filter((s) => !stays(s)).length,
      wrongly_taken_out: WANTED.filter((s) => !stays(s)),
    },
  };
  return { reports: REPORTS.length, results: all.length, readings, sentences };
}
const out = {
  about: 'Made-up reports with mistakes planted by a program, and made-up sentences. No model and no real patient.',
  first_set: run(FIRST),
  new_set: run(SECOND),
  third_set_of_sentences: run(THIRD).sentences,
  fourth_set_of_sentences: run(FOURTH).sentences,
};
fs.writeFileSync(new URL('results.json', import.meta.url), `${JSON.stringify(out, null, 2)}\n`);
for (const set of ['first_set', 'new_set']) {
  const { readings, sentences } = out[set];
  console.log(set);
  console.table(
    Object.fromEntries(
      Object.entries(readings).map(([k, v]) => [
        k,
        {
          results: v.results,
          ...Object.fromEntries(Object.entries(v.without_check).map(([a, b]) => [`before: ${a}`, b])),
          ...v.with_check,
          which: v.wrong_with_check.join(', '),
        },
      ]),
    ),
  );
  console.log(JSON.stringify(sentences));
}
for (const set of ['third_set_of_sentences', 'fourth_set_of_sentences']) console.log(set, JSON.stringify(out[set]));
