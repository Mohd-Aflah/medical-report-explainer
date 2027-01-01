// Finds where a test stands in the text of a report, and which range belongs to it.
// Whatever is not certain is said to be uncertain, never guessed. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const N = String.raw`\d+(?:[.,]\d+)*`,
  END = String.raw`(?![\p{L}\d]|[.,/^-]\d)`,
  UP = String.raw`<=?|≤|\b(?:up to|below|less than|under|bis|max\.?)`,
  DOWN = String.raw`>=?|≥|\b(?:above|over|more than|at least|ab|min\.?)`,
  /** `12 - 15.5`, `12 to 15.5`, `< 200` and `more than 40`. */
  RANGE = String.raw`(?<![\p{L}\d.,/^-])(-?${N})\s*(?:[-–—−]|to|bis)\s*(-?${N})${END}|(${UP})\s*(${N})${END}|(${DOWN})\s*(${N})${END}`,
  DATE = /(?<!\d)\d{1,4}([./-])\d{1,2}\1\d{2,4}(?!\d)/g,
  /** Parts of units that hold a number, such as 10^9/L and 1.73 m². */
  UNIT = /(?<!\S)(?:[x×*]\s?)?10\s?[\^*⁰¹²³⁴⁵⁶⁷⁸⁹]\S*|(?<!\S)[\p{L}µμ%]+\/\S*(?: ?m[²2])?/gu,
  FLAG = String.raw`(?:HH?|LL?|high|low|[↑↓]|\*+)(?![\p{L}\d])`,
  /** A range that is meant for some people only. The program does not know who the report is about. */
  GROUP =
    /(?<![\p{L}\d])(?:men|women|males?|females?|m|f|boys?|girls?|child(?:ren)?|adults?|pregnan\p{L}*|trimester|age[ds]?|years?|yrs?|männer|frauen|kinder|hommes?|femmes?|hombres?|mujeres?)(?![\p{L}\d])/iu,
  REFERENCE =
    /^\W*(?:ref\p{L}*|(?:normal|biological)?\s*range|normal\p{L}*|normwerte?|valeurs?|valores?|rango|intervalo?)\P{L}/iu;

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  flat = (s) => s.replace(/\s+/g, ' ').trim(),
  loose = (s) => flat(s).split(' ').map(escaped).join('\\s+');
/**
 * Every way to read a printed number. The first reading takes a comma for thousands and a point for the decimal, the
 * second a point for thousands and a comma for the decimal. So 262,000 and 9.800 are read as thousands and as a decimal,
 * and 11,2 and 0.450 only as a decimal: a number that starts with 0 has no thousands.
 */
export function readings(n) {
  const digits = n.replace(/^-/, ''),
    sign = n.startsWith('-') ? -1 : 1,
    dots = /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(digits) ? digits.replace(/,/g, '') : digits,
    commas = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(digits) ? digits.replace(/\./g, '') : digits;
  return [Number(dots) * sign, Number(commas.replace(',', '.')) * sign];
}
/** All ranges in a piece of text, and what is left when they are taken out. */
function ranges(text) {
  const found = [],
    rest = text.replace(DATE, ' ').replace(new RegExp(RANGE, 'giu'), (_, low, high, _u, upper, _d, lower) => {
      found.push({ low: low ?? lower ?? null, high: high ?? upper ?? null });
      return ' ';
    });
  return { found, rest };
}
const numbers = (text) => text.replace(UNIT, ' ').match(new RegExp(`(?<![\\p{L}\\d.,/^-])${N}`, 'gu')) ?? [];
/** Takes away what may stand between a name and its result: marks, a note in brackets, a flag, a unit, a range. */
function lead(text) {
  const parts = [
    /^[\s:|=._·…;,–—-]+(?!\d)/u,
    /^[\s:|=·…;]+/u,
    new RegExp(`^${FLAG}`, 'iu'),
    /^[\p{L}µμ%]*[/%][\p{L}µμ\d²³]*(?=\s)/u,
    /^\((?=[^()]*\p{L})[^()]*\)/u,
    new RegExp(`^[(\\[]?(?:${RANGE})[)\\]]?`, 'iu'),
  ];
  let ranged = '';
  for (let again = true; again;) {
    again = false;
    for (const [i, p] of parts.entries()) {
      const m = text.match(p)?.[0];
      if (!m || (i === 4 && ranges(m).found.length)) continue;
      if (i === 5) {
        // A result with a sign, such as <0.5, looks like a range. It is one only when something follows it.
        if (!numbers(ranges(text.slice(m.length)).rest).length) continue;
        ranged += ` ${m}`;
      }
      text = text.slice(m.length);
      again = true;
    }
  }
  return { text, ranged };
}
const startsWithNumber = (line) => new RegExp(`^\\s*${N}`).test(line) && numbers(ranges(line).rest).length > 0,
  onlyRange = (line) => {
    const { found, rest } = ranges(line);
    return (
      found.length > 0 &&
      !numbers(rest).length &&
      (REFERENCE.test(line) || new RegExp(`^\\W*(?:${RANGE})`, 'iu').test(line))
    );
  };

/**
 * The place where the name and the printed result stand together: `ranges` that belong to it, and `sure`, which is false
 * when more than one number or range could be meant. Null when there is no such place.
 */
export function place(name, printed, report) {
  if (!flat(name) || !flat(printed)) return null;
  const lines = report.split(/\r?\n/),
    result = new RegExp(`^${loose(printed)}(?![\\d/^]|[.,]\\d|\\s*[-–—−]\\s*\\d|-\\p{L})`, 'iu'),
    found = [];
  let named = 0;
  for (const m of report.matchAll(new RegExp(`(?<![\\p{L}\\d])${loose(name)}(?![\\p{L}\\d])`, 'giu'))) {
    const from = report.lastIndexOf('\n', m.index) + 1,
      before = report.slice(from, m.index),
      [line] = report.slice(m.index + m[0].length).split(/\r?\n/, 1);
    let at = report.slice(0, m.index + m[0].length).split('\n').length - 1,
      { text, ranged } = lead(line),
      sure = !/[\p{L}\d]/u.test(before);
    if (/\d/.test(line)) named++;
    if (!/\d/.test(line) && !result.test(text)) {
      // The result may stand below the name, but only when the line below starts with it and more numbers do not follow.
      const next = lines[at + 1] ?? '';
      if (/\p{L}/u.test(text) || !startsWithNumber(next) || startsWithNumber(lines[at + 2] ?? '')) continue;
      ({ text, ranged } = lead(next));
      if (!result.test(text)) continue;
      at++;
    } else if (!result.test(text)) {
      // A longer name than the one given: Cholesterol for "Cholesterol HDL". Shown, but not compared.
      const more = text.match(/^[^\d<>≤≥.!?]{0,30}(?<![\p{L}\d])/u)?.[0] ?? '';
      if (!more.trim() || !result.test(text.slice(more.length))) continue;
      text = text.slice(more.length);
      sure = false;
    }
    let tail = `${ranged} ${text.replace(result, ' ')}`;
    for (let i = at + 1; i < lines.length && onlyRange(lines[i]); i++) tail += `\n${lines[i]}`;
    const { found: all, rest } = ranges(tail);
    if (all.length > 1 || numbers(rest).length || GROUP.test(tail)) sure = false;
    found.push({ ranges: all, sure, flag: rest.match(new RegExp(`(?<![\\p{L}\\d/])${FLAG}`, 'iu'))?.[0] ?? null });
  }
  return found.find((p) => p.sure) ?? (found.length === 1 && named < 2 ? found[0] : null);
}
