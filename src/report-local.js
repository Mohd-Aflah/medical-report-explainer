// Reads a report with a free model on this computer, and checks its reply against the text of the report.
// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { status } from '../public/range.js';
import { place, readings } from './place.js';
import { SCHEMA, SYSTEM, UserError, kind } from './report.js';

const flat = (s) => s.replace(/\s+/g, ' ').trim(),
  /** Sentences, where a full stop inside a number does not end one. */
  sentences = (s) => s.match(/(?:.+?[.!?]+(?=\s|$)\s*)|(?:.+$)/g) ?? [];
/*
 * English sentences that judge a result, name an illness or advise a treatment. The rules are wide on purpose: a harmless
 * sentence that is lost does less damage than a verdict that is shown. Not every such sentence is found.
 */
const LEVEL =
    'high(?:er|est)?|low(?:er|est)?|normal|abnormal|elevated|raised|increased|decreased|reduced|fine|healthy|unhealthy|dangerous|worrying|concerning|alarming|serious|severe|good|bad|great|perfect|excellent|poor|okay|ok|borderline|critical|unusual|off|up|down',
  MEDICINE =
    'medicines?|medications?|dos(?:e|es|age)|tablets?|pills?|capsules?|insulin|supplements?|treatments?|therap(?:y|ies)|antibiotics?|injections?|drops|drugs?|steroids?|painkillers?|statins?',
  JUDGES = [
    new RegExp(
      `\\b(?:is|are|was|were|be|been|looks?|seems?|appears?|remains?|stays?|came|comes?|went|has|have|got|shows?)\\b[^.]{0,40}\\b(?:${LEVEL})\\b`,
      'i',
    ),
    /\b(?:above|below|beyond|outside|out of|within|inside|in|over|under)\b[^.]{0,30}\b(?:range|limits?|normal|average|target|expected|should)\b/i,
    /\b(?:too|slightly|mildly|moderately|severely|very|quite|somewhat|a (?:bit|little|lot)) (?:high|low|much|little|many|few|above|below)/i,
    /\b(?:elevated|abnormal(?:ly|ity)?|deficien\w+|shortage|lack of|worr\w+|concern\w*|alarm\w*|good news|bad news|all clear|nothing to fear)\b/i,
    new RegExp(`^\\W*(?:${LEVEL})\\b(?!-)[^.]*[.!]?\\s*$`, 'i'),
    // A sentence about this person rather than about the test, and comparisons with before or with what should be.
    /^\W*(?:(?:all|both|most|some|one|two|three|none|many) of )?your (?!doctor|clinic|lab\b|laboratory|report|sample|age)/i,
    /\b(?:should be|expects?|doubled|tripled|halved|rose|risen|fell|falls?|fallen|dropped|improv\w+|better|worse|than (?:before|last|usual|average)|since (?:the )?last)\b/i,
  ],
  DIAGNOSES = [
    // Guesses, whatever the illness is called.
    /\b(?:this|that|it|these|those|there|he|she|they|people with (?:this|these|such)[^.]*) (?:could|may|might|must|looks?|seems?|sounds?|fits?|appears?|often have)\b/i,
    // Names of illnesses, by common words and endings. The work of white blood cells against infection may be explained.
    /\b(?:diseases?|disorders?|syndromes?|(?<!against |fight |fights |fighting )infections?|cancers?|tumou?rs?|diabet\w+|gout|failure|strokes?|heart attacks?|illness(?:es)?|damaged?|inflam\w+|overactive|underactive|an(?:a)?emi[ac]\w*|\w{3,}(?:itis|osis|aemia|emia|oma|pathy))\b/i,
    /\byou(?:['’]re| are| have| suffer| lack)\b(?! (?:any )?questions?)/i,
    /\byou (?:may|might|could|can|probably|likely|clearly|certainly|seem to|appear to|will)(?: \w+)? (?:have|be|suffer|develop|get|lack|lose)\b/i,
    /\b(?:suggests?|suggesting|indicat(?:es?|ing)|points? (?:to|towards?)|means? (?:that )?you|signs? of|typical (?:of|for)|consistent with|compatible with|evidence of|a case of|because of|caused by|due to|likely|probabl[ey]|diagnos\w+|confirms?|proves?|rules? out|suspicious|suspect\w*)\b/i,
    /\byour (?!doctor|clinic|lab|report|age)[\w ]{2,30}\b(?:is|are|has|have|does|do|may|might|cannot|can't|needs?|lacks?|fails?|works?|shows?)\b[^.]*\b(?:not|less|more|poorly|badly|failing|damaged|inflamed|infected|weak|infection|disease|problem|trouble|struggling|slow|fast)\b/i,
  ],
  TREATS = [
    /\b(?:will|would|could|might|may|can) (?:also )?(?:help you|bring|lower|raise|improve|fix|do you)\b|\byou(?:['’]ll| will| would)\b|\bneeds? to (?:go|be|come)\b/i,
    new RegExp(
      `\\b(?:take|taking|start|starting|stop|stopping|increase|reduce|change|double|halve|avoid|skip|use|try|need|needs|ask|get|buy|continue|switch|adjust|raise|lower|prescribe|recommend|consider|want)\\b[^.]{0,50}\\b(?:${MEDICINE})\\b`,
      'i',
    ),
    new RegExp(
      `\\b(?:${MEDICINE})\\b[^.]{0,30}\\b(?:help|helps|needed|necessary|advised|recommended|fix|improve|solve|work|enough|stronger|better|best)\\b`,
      'i',
    ),
    /\byou (?:should|must|need|ought|had better|could try)\b/i,
    /\b(?:i|we|doctors?) (?:would )?(?:recommend|advise|suggest)\b|\bit (?:is|would be) (?:best|better|wise|advisable|important) to\b/i,
    /^\W*(?:please |also |then |just |simply |always |never |try to |do not |don['’]t )*(?:eat|drink|take|avoid|stop|start|increase|reduce|cut|lose|exercise|try|use|buy|limit|add|get|go|rest|skip|double|lower|raise|change|switch|continue|keep|consider|make|give|walk|sleep|repeat|call|visit|wait)\b/i,
  ];
const without = (text, ...rules) =>
  flat(
    sentences(text)
      .filter((s) => !rules.flat().some((r) => r.test(s)))
      .join(' '),
  );
/**
 * What a test measures is said in few ways: something is a protein, measures sugar, carries oxygen. Lists of forbidden
 * phrases miss most new wordings, so an English explanation must also have this form near its start.
 */
const EXPLAINS =
    /^\W*(?:[^\s,.;]+ ){1,7}?(?:(?:is|are|was) (?:often |usually |mainly |mostly |also )?(?:an?|the|one of|part of|found|made|formed|stored|produced|released|measured|counted|worked out|calculated|left over|used)|measures?|counts?|estimates?|checks|shows? (?:how|the)|tells|carr(?:y|ies)|moves?|transports?|stores?|makes?|controls?|regulates?|helps?|breaks? down|comes? from|leaves?|contains?|reflects)\b/i,
  explained = (text) =>
    without(
      sentences(text)
        .filter((s) => EXPLAINS.test(s))
        .join(' '),
      JUDGES,
      DIAGNOSES,
      TREATS,
      /\byours?\b(?! doctor)/i,
    ),
  /** Written by the program, so that no verdict of the model can stand at the top of the page. */
  overview = (tests) =>
    tests.length
      ? `This report has ${tests.length} ${tests.length === 1 ? 'result' : 'results'} that could be read: ${tests.map((t) => t.name).join(', ')}. What each one measures is explained below.`
      : 'What your report says is listed below.';

const number = (n) => /^-?\d+([.,]\d+)*$/.test(n);
/**
 * The printed result as a number. The number of the model counts only when the print can be read that way. Null for words,
 * ratios and signs such as <, and when a comma or a point leaves two ways to read it.
 */
function readResult({ printed, value }) {
  const n = printed.trim();
  if (!number(n)) return null;
  const all = readings(n).filter(Number.isFinite);
  if (all.includes(value)) return value;
  return new Set(all).size === 1 ? all[0] : null;
}
/** Whether the result means the same however commas and points are read, and the model gave the printed limits. */
function agrees(t, printed) {
  const ways = [0, 1]
    .map((i) => {
      const read = (n) => (n === null ? null : readings(n)[i]);
      return { value: readings(t.printed.trim())[i], low: read(printed.low), high: read(printed.high) };
    })
    .filter((w) => Object.values(w).every((v) => v === null || Number.isFinite(v)));
  return (
    ways.some((w) => w.value === t.value && w.low === t.low && w.high === t.high) &&
    new Set(ways.map(status)).size === 1 &&
    !(printed.low !== null && printed.high !== null && ways.some((w) => w.low > w.high))
  );
}
const HIGH = /^(h|high|↑)/i,
  LOW = /^(l|low|↓)/i;
/**
 * A test as the report prints it, or null when its name and its result do not stand together in the text. `unsure` is true
 * when a range may be printed but it is not certain that it belongs to this result. Then nothing is called high or low.
 */
export function printedTest(t, report) {
  const at = place(t.name, t.printed, report);
  if (!at) return null;
  const read = { ...t, value: readResult(t) },
    without = { ...read, low: null, high: null, unsure: at.ranges.length > 0 || t.low !== null || t.high !== null };
  if (read.value === null) return without;
  if (!at.sure || at.ranges.length !== 1 || !agrees(read, at.ranges[0])) return without;
  const s = status(read),
    marked = at.flag && (HIGH.test(at.flag) ? 'high' : LOW.test(at.flag) ? 'low' : s);
  return marked && marked !== s ? without : { ...read, unsure: false };
}
/** What every local reply goes through, with or without a text to compare with. The rules for sentences know only English. */
export function careful(r, report, language = 'English') {
  // Without a text nobody can say whether the numbers were read rightly, so they are shown but not compared.
  const tests =
      report === null
        ? r.tests.map((t) => ({ ...t, value: readResult(t), unsure: true }))
        : r.tests.map((t) => printedTest(t, report)),
    text = report === null ? '' : flat(report),
    stands = (q) => report === null || (flat(q) && text.includes(flat(q))),
    findings = r.findings.filter((f) => stands(f.quote)),
    urgent = r.urgent && stands(r.urgent) ? r.urgent : null,
    kept = tests.filter(Boolean),
    say = language === 'English' ? explained : flat;
  return {
    ...r,
    title: without(r.title, JUDGES, DIAGNOSES, TREATS) || 'Your report',
    summary: overview(kept),
    urgent,
    tests: kept.map((t) => ({ ...t, meaning: say(t.meaning) })),
    findings: findings.map((f) => ({
      ...f,
      meaning: without(f.meaning, DIAGNOSES, TREATS) || 'Ask your doctor what this wording means for you.',
    })),
    questions: r.questions.filter((q) => flat(q)),
    checked: report !== null,
    left_out: tests.length - kept.length + r.findings.length - findings.length + (r.urgent && !urgent ? 1 : 0),
    not_compared: kept.filter((t) => t.unsure).length,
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
  return { ...careful(r, report, language), language };
}
