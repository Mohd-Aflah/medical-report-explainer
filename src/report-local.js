// Reads a report with a free model on this computer, and checks its reply against the text of the report.
// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { SCHEMA, SYSTEM, UserError, kind } from './report.js';

const flat = (s) => s.replace(/\s+/g, ' ').trim(),
  /** The two ways to read a comma: 150,000 as thousands, and 11,2 as a decimal. A wrong way gives NaN. */
  READINGS = [
    (n) => Number(/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(n) ? n.replace(/,/g, '') : n),
    (n) => Number(n.replace(',', '.')),
  ],
  NUMBER = /\d+(?:[.,]\d+)*/g,
  sentences = (s) => s.match(/.+?[.!?]+(?=\s|$)\s*|.+$/g) ?? [];
/** English sentences that judge a result, name an illness or advise a treatment. Not every such sentence is found. */
const JUDGES =
    /\b(is|are|was|were|looks?|seems?)\b[^.]{0,30}\b(high|low|normal|abnormal|elevated|raised|fine|healthy|dangerous)\b/i,
  DIAGNOSES =
    /\byou (may |might |probably |likely |could |clearly )?(have|suffer from|are suffering from)\b|\b(suggests?|means?|indicates?) (that )?you\b/i,
  TREATS =
    /\b(take|start|stop|increase|reduce|change|double|avoid|skip)\b[^.]{0,30}\b(medicines?|medications?|dos(e|es|age)|tablets?|pills?|insulin|supplements?|treatments?)\b/i;
const without = (text, ...rules) =>
  flat(
    sentences(text)
      .filter((s) => !rules.some((r) => r.test(s)))
      .join(' '),
  );

/**
 * The printed result as a number, with the way its comma was read. The number of the model counts only when the print
 * can be read that way. Null for words, ratios and signs such as <.
 */
function readResult({ printed, value }) {
  const n = printed.trim().replace(/^-/, '');
  if (!/^\d+([.,]\d+)*$/.test(n)) return { value: null, read: READINGS[0] };
  const sign = printed.trim().startsWith('-') ? -1 : 1,
    read = READINGS.find((r) => r(n) * sign === value),
    [a, b] = READINGS.map((r) => r(n) * sign);
  if (read) return { value, read };
  return { value: a === b ? a : null, read: READINGS[0] };
}
/** What is printed after each place where the name of a test stands: the rest of that line, then the next line too. */
function places(name, report) {
  const text = report.toLowerCase(),
    wanted = flat(name).toLowerCase(),
    out = [];
  if (!wanted) return out;
  for (let i = text.indexOf(wanted); i >= 0; i = text.indexOf(wanted, i + 1)) {
    const [line, next = ''] = report.slice(i + wanted.length).split(/\r?\n/, 2);
    out.push(line, `${line}\n${next}`);
  }
  return out;
}
/** Takes a limit only when it is printed beside the test, and on the side that its sign allows. */
function limit(value, near, read, side) {
  if (value === null) return null;
  const sign = side === 'low' ? /(?:<|≤|up to|below|less than)\s*$/i : /(?:>|≥|above|over|more than|at least)\s*$/i,
    fits = [...near.matchAll(NUMBER)].some((m) => read(m[0]) === Math.abs(value) && !sign.test(near.slice(0, m.index)));
  return fits ? value : null;
}
/** A test as the report prints it, or null when its name and its result do not stand together in the text. */
export function printedTest(t, report) {
  const shown = flat(t.printed).toLowerCase(),
    { value, read } = readResult(t),
    whole = shown && new RegExp(`(?<![\\d.,])${shown.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\d]|[.,]\\d)`),
    near = shown && places(t.name, report).find((p) => whole.test(flat(p).toLowerCase()));
  return near ? { ...t, value, low: limit(t.low, near, read, 'low'), high: limit(t.high, near, read, 'high') } : null;
}
/** What every local reply goes through, with or without a text to compare with. */
export function careful(r, report) {
  const tests =
      report === null
        ? r.tests.map((t) => ({ ...t, value: readResult(t).value }))
        : r.tests.map((t) => printedTest(t, report)),
    text = report === null ? '' : flat(report),
    stands = (q) => report === null || (flat(q) && text.includes(flat(q))),
    findings = r.findings.filter((f) => stands(f.quote)),
    urgent = r.urgent && stands(r.urgent) ? r.urgent : null,
    kept = tests.filter(Boolean);
  return {
    ...r,
    summary: without(r.summary, JUDGES, DIAGNOSES, TREATS) || 'What your report says is listed below.',
    urgent,
    tests: kept.map((t) => ({ ...t, meaning: without(t.meaning, JUDGES, DIAGNOSES, TREATS) })),
    findings: findings.map((f) => ({ ...f, meaning: without(f.meaning, DIAGNOSES, TREATS) })),
    questions: r.questions.filter((q) => flat(q)),
    checked: report !== null,
    left_out: tests.length - kept.length + r.findings.length - findings.length + (r.urgent && !urgent ? 1 : 0),
  };
}

/** Made when it is needed, because report.js and this file load each other. */
const localSchema = () => ({
  ...SCHEMA,
  properties: {
    ...SCHEMA.properties,
    urgent: {
      ...SCHEMA.properties.urgent,
      description:
        'Only if the report itself marks something as critical, urgent or needing prompt action: those words, copied exactly from the report. Otherwise null.',
    },
  },
});
export async function readLocal(local, file, language, signal, asText) {
  const type = asText ? null : kind(file);
  if (type === 'application/pdf')
    throw new UserError('The page takes the text out of a PDF for the local model. Open the report there again.');
  if (!asText && !['image/jpeg', 'image/png'].includes(type))
    throw new UserError('Use a PDF, a text file, a JPEG or a PNG.');
  if (file.length > 7 * 1024 * 1024) throw new UserError('That file is too large. The limit is 7 MB.');
  const report = asText ? file.toString('utf8') : null;
  if (asText && !report.trim()) throw new UserError('There is no text in that file.');
  const r = await local.json({
    system: SYSTEM,
    schema: localSchema(),
    content: `Explain this report to me. Write every explanation, the title, the summary and the questions in ${language}.${asText ? `\n\n<report>\n${report}\n</report>` : ''}`,
    images: asText ? undefined : [file.toString('base64')],
    limit: 5000,
    signal,
  });
  if (!r.is_medical_report) throw new UserError('This does not look like a medical report.');
  delete r.is_medical_report;
  return { ...careful(r, report), language };
}
