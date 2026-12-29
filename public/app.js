// Browser side. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import { status, track, rangeText } from './range.js';
const $ = (id) => document.getElementById(id),
  el = (t, c, ...k) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    e.append(...k);
    return e;
  },
  CODE = { English: 'en', Arabic: 'ar', Hindi: 'hi', Malayalam: 'ml', Urdu: 'ur', French: 'fr', Spanish: 'es' },
  WORD = {
    high: 'Above the printed range',
    low: 'Below the printed range',
    normal: 'Within the printed range',
    unknown: 'No range to compare with',
  };
function test(t) {
  const s = status(t),
    pos = track(t),
    res = el('div', 'res', el('b', '', [t.printed, t.unit].filter(Boolean).join(' ')));
  res.dir = 'ltr';
  res.lang = 'en';
  if (pos) {
    const bar = el('div', 'track'),
      band = el('i'),
      dot = el('u');
    band.style.left = pos.from + '%';
    band.style.width = pos.to - pos.from + '%';
    dot.style.left = pos.dot + '%';
    bar.append(band, dot);
    bar.setAttribute('aria-hidden', 'true');
    res.append(bar);
  }
  res.append(el('small', 'word', WORD[s]), el('small', '', `Printed range: ${rangeText(t)}`));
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
      note = el(
        'p',
        '',
        `${n} of ${r.tests.length} ${n === 1 ? 'is' : 'are'} outside the printed range. That can be harmless, and results inside it can still matter.`,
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
  out.hidden = false;
}
$('file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  $('file').disabled = true;
  $('msg').textContent = `Reading ${f.name}. This can take a minute.`;
  try {
    const r = await fetch('/api/explain?language=' + $('lang').value, { method: 'POST', body: f }),
      d = await r.json();
    if (!r.ok) throw new Error(d.error);
    show(d);
    $('msg').textContent = 'Check the values against your report. The explanation is written by AI and can be wrong.';
  } catch (err) {
    $('msg').textContent =
      err instanceof TypeError ? 'The app is not responding. Check that it is still running.' : err.message;
  }
  $('file').disabled = false;
};
