// Browser side. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { status, track, rangeText } from './range.js';
import { ASK, EXAMPLE, WORDS } from './content.js';
import { pdfText } from './pdf.js';
const $ = (id) => document.getElementById(id),
  el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  },
  /** The model is asked by the local server, so the public page has none. */
  LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname),
  CODE = { English: 'en', Arabic: 'ar', Hindi: 'hi', Malayalam: 'ml', Urdu: 'ur', French: 'fr', Spanish: 'es' },
  WORD = {
    high: 'Above the printed range',
    low: 'Below the printed range',
    normal: 'Within the printed range',
    unknown: 'No range to compare with',
    unsure: 'Not compared, because it is not certain which range belongs to this result',
  };
/** The value on the printed range, or null when one side of the range is missing. */
function bar(t) {
  const pos = track(t);
  if (!pos) return null;
  const line = el('div', 'track'),
    band = el('i'),
    dot = el('u');
  band.style.left = pos.from + '%';
  band.style.width = pos.to - pos.from + '%';
  dot.style.left = pos.dot + '%';
  line.append(band, dot);
  line.setAttribute('aria-hidden', 'true');
  return line;
}
function test(t) {
  const s = status(t),
    res = el('div', 'res', el('b', '', [t.printed, t.unit].filter(Boolean).join(' ')));
  res.dir = 'ltr';
  res.lang = 'en';
  const line = bar(t);
  if (line) res.append(line);
  res.append(
    el('small', 'word', WORD[t.unsure ? 'unsure' : s]),
    el('small', '', t.unsure ? 'Look at the range on your report' : `Printed range: ${rangeText(t)}`),
  );
  const a = el('a', '', 'Look it up on MedlinePlus');
  a.href =
    'https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&query=' +
    encodeURIComponent(t.english_name);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.lang = 'en';
  const h = el('h4', '', t.name);
  h.dir = 'auto';
  return el('div', 'test ' + s, h, res, el('p', '', t.meaning + ' ', a));
}
export function show(r) {
  const out = $('out'),
    rank = { high: 0, low: 0, unknown: 1, normal: 2 };
  out.lang = CODE[r.language] ?? 'en';
  out.dir = ['Arabic', 'Urdu'].includes(r.language) ? 'rtl' : 'ltr';
  const kids = [el('h2', '', r.title), el('p', 'sum', r.summary)];
  if (r.urgent) kids.push(el('p', 'urgent', r.urgent, ' Contact your doctor or clinic about this now.'));
  if (r.tests.length) {
    const n = r.tests.filter((t) => ['high', 'low'].includes(status(t))).length,
      compared = r.tests.filter((t) => status(t) !== 'unknown').length,
      note = el(
        'p',
        '',
        compared
          ? `${compared} of ${r.tests.length} could be compared with a printed range. ${n} of these ${n === 1 ? 'is' : 'are'} outside it. That can be harmless, and results inside it can still matter.`
          : 'No result could be compared with a printed range.',
      );
    note.dir = 'ltr';
    note.lang = 'en';
    kids.push(
      el('h3', '', 'Results'),
      note,
      ...[...r.tests].sort((a, b) => rank[status(a)] - rank[status(b)]).map(test),
    );
  }
  if (r.findings.length)
    kids.push(
      el('h3', '', 'What the wording means'),
      ...r.findings.flatMap((f) => {
        const q = el('blockquote', '', f.quote);
        q.dir = 'auto';
        return [q, el('p', '', f.meaning)];
      }),
    );
  if (r.questions.length)
    kids.push(el('h3', '', 'Questions for your doctor'), el('ul', '', ...r.questions.map((q) => el('li', '', q))));
  out.replaceChildren(...kids);
}
show(EXAMPLE);
/** Who answers on this computer: a free local model or Claude. */
let ai = { kind: 'none' };
async function meet() {
  try {
    ai = await (await fetch('api/ai')).json();
  } catch {
    ai = { kind: 'none', problem: 'The app is not responding. Check that it is still running.' };
  }
  $('file').accept = `application/pdf,image/jpeg,image/png,${ai.kind === 'local' ? 'text/plain' : 'image/webp'}`;
}
const about = () =>
  ai.problem ??
  (ai.kind === 'local'
    ? `A free model on this computer (${ai.model}) reads your report. The report does not leave this computer. Small models make more mistakes.`
    : "Claude reads your report, which is sent to Anthropic's API. That is paid. This app keeps no copy.");
if (LOCAL) await meet();
$('msg').textContent = LOCAL
  ? `${about()} Below is a made-up example.`
  : 'This public page has no AI account behind it, so it cannot read a file. Run the app on your computer for that. Below is a made-up example of what you get.';
$('file').disabled = $('lang').disabled = !LOCAL;
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  $('file').disabled = true;
  $('msg').textContent = `Reading ${f.name}. This can take a minute.`;
  try {
    await meet();
    if (ai.problem) throw new Error(ai.problem);
    const local = ai.kind === 'local',
      pdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf',
      text = local && (pdf || f.type === 'text/plain') ? await (pdf ? pdfText(f) : f.text()) : null;
    if (local) $('msg').textContent = `Reading ${f.name} on this computer. This can take many minutes.`;
    const r = await fetch(`/api/explain?language=${$('lang').value}${text === null ? '' : '&as=text'}`, {
        method: 'POST',
        body: text ?? f,
      }),
      d = await r.json();
    if (!r.ok) throw new Error(d.error);
    show(d);
    $('msg').textContent = [
      local ? `Read on this computer by ${ai.model}.` : 'Read by Claude.',
      'Check the values against your report. The explanation is written by AI and can be wrong.',
      d.checked === false
        ? 'The program cannot compare a picture with the reply, so compare every value yourself.'
        : '',
      d.checked && d.not_compared
        ? `Shown without high or low, because the place was not certain: ${d.not_compared}.`
        : '',
      d.left_out ? `Left out because it was not found in the report as the model gave it: ${d.left_out}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  } catch (err) {
    $('msg').textContent =
      err instanceof TypeError ? 'The app is not responding. Check that it is still running.' : err.message;
  }
  $('file').disabled = false;
};

// Compare values
const number = (text) => (/^\s*-?\d+([.,]\d+)?\s*$/.test(text) ? Number(text.trim().replace(',', '.')) : null),
  FIELDS = [
    ['name', 'Test'],
    ['value', 'Value'],
    ['low', 'Range from'],
    ['high', 'Range to'],
    ['unit', 'Unit'],
  ];
let rows = [];
function row(given = {}) {
  const boxes = Object.fromEntries(
      FIELDS.map(([key, label]) => {
        const box = el('input');
        box.value = given[key] ?? '';
        box.setAttribute('aria-label', label);
        if (!['name', 'unit'].includes(key)) box.inputMode = 'decimal';
        return [key, box];
      }),
    ),
    says = el('td'),
    read = () => ({
      name: boxes.name.value.trim(),
      unit: boxes.unit.value.trim(),
      value: number(boxes.value.value),
      low: number(boxes.low.value),
      high: number(boxes.high.value),
    }),
    tell = () => {
      const t = read(),
        line = bar(t),
        s = status(t);
      says.className = s;
      says.replaceChildren(...(line ? [line] : []), el('span', 'word', t.value === null ? 'Type a number' : WORD[s]));
      count();
    };
  for (const box of Object.values(boxes)) box.oninput = tell;
  const node = el('tr', '', ...Object.values(boxes).map((b) => el('td', '', b)), says);
  return { node, read, tell };
}
function count() {
  const all = rows.map((r) => r.read()).filter((t) => status(t) !== 'unknown'),
    out = all.filter((t) => status(t) !== 'normal').length;
  $('count').textContent = all.length ? `${out} of ${all.length} outside the printed range` : 'No value to compare yet';
  sheet();
}
function add(given) {
  const r = row(given);
  rows.push(r);
  $('rows').append(r.node);
  r.tell();
}
$('add').onclick = () => {
  add();
  $('rows').lastChild.querySelector('input').focus();
};
$('empty').onclick = () => {
  rows = [];
  $('rows').replaceChildren();
  add();
};

// Prepare your visit
function chosen() {
  const own = $('own')
      .value.split('\n')
      .map((q) => q.trim())
      .filter(Boolean),
    values = $('with-values').checked
      ? rows
          .map((r) => r.read())
          .filter((t) => t.name && t.value !== null)
          .map((t) => `${t.name}: ${t.value}${t.unit ? ' ' + t.unit : ''} (range ${rangeText(t)}). ${WORD[status(t)]}.`)
      : [];
  return { questions: [...[...$('ask').querySelectorAll('input:checked')].map((b) => b.value), ...own], values };
}
function sheet() {
  const { questions, values } = chosen(),
    items = (tag, a) => el(tag, '', ...a.map((x) => el('li', '', x)));
  $('list').replaceChildren(
    ...(questions.length ? [items('ol', questions)] : [el('p', 'quiet', 'Choose a question to begin.')]),
    ...(values.length ? [el('h3', '', 'Values from my report'), items('ul', values)] : []),
  );
}
$('ask').append(
  ...ASK.map((q, i) => {
    const box = el('input');
    box.type = 'checkbox';
    box.value = q;
    box.checked = i < 4;
    return el('label', '', box, q);
  }),
);
$('ask').onchange = $('own').oninput = $('with-values').onchange = sheet;
$('print').onclick = () => print();
$('copy').onclick = async () => {
  const { questions, values } = chosen(),
    text = [
      ...questions.map((q, i) => `${i + 1}. ${q}`),
      ...(values.length ? ['', 'Values from my report', ...values] : []),
    ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('copied').textContent = 'Copied';
  } catch {
    $('copied').textContent = 'The browser did not allow copying. Select the list and copy it.';
  }
};
EXAMPLE.tests.slice(0, 4).forEach(add);

// Words
function words() {
  const wanted = $('find-word').value.trim().toLowerCase(),
    found = WORDS.filter(([w, m]) => `${w} ${m}`.toLowerCase().includes(wanted));
  $('words').replaceChildren(
    ...(found.length
      ? found.map(([w, m]) => el('div', '', el('dt', '', w), el('dd', '', m)))
      : [
          el(
            'div',
            '',
            el('dt', '', 'Nothing found'),
            el('dd', '', 'Try a shorter word, or ask your doctor or pharmacist.'),
          ),
        ]),
  );
}
$('find-word').oninput = words;
words();
