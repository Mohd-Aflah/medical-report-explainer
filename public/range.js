// Compares each value with the range printed on the report. The AI never decides this.
// Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const num = (v) => typeof v === 'number' && Number.isFinite(v);
/**
 * 'low', 'high', 'normal', or 'unknown' when the report prints no usable number or range, or when it is not certain that
 * the range belongs to the value.
 */
export function status({ value, low, high, unsure }) {
  if (unsure || !num(value) || (!num(low) && !num(high)) || (num(low) && num(high) && low > high)) return 'unknown';
  return num(low) && value < low ? 'low' : num(high) && value > high ? 'high' : 'normal';
}
/** Where to draw the value and the normal band, as percentages of a track. Null when one side of the range is missing. */
export function track({ value, low, high, unsure }) {
  if (status({ value, low, high, unsure }) === 'unknown' || !num(low) || !num(high) || low === high) return null;
  const w = high - low,
    min = Math.min(low - w * 0.5, value),
    max = Math.max(high + w * 0.5, value),
    at = (v) => Math.max(2, Math.min(98, ((v - min) / (max - min)) * 100));
  return { from: at(low), to: at(high), dot: at(value) };
}
export const rangeText = ({ low, high, unit }) => {
  const u = unit ? ' ' + unit : '';
  return num(low) && num(high)
    ? `${low} to ${high}${u}`
    : num(high)
      ? `up to ${high}${u}`
      : num(low)
        ? `${low}${u} or more`
        : 'none printed';
};

// What a person types into the boxes of "Compare values".
/** Whether a typed number could be thousands or a decimal: 9,800 and 9.800, but not 0.450, 9.80 or 9800. */
const twoWays = (text) => /^\s*-?[1-9]\d{0,2}[.,]\d{3}\s*$/.test(text);
/**
 * A number typed into a box, or null when it is not one. A comma or a point before exactly three figures could stand
 * for thousands or for a decimal. Such a number is not guessed: it is null too. Only a number that starts with 0, such
 * as 0.450, is then read as a decimal.
 */
export const typed = (text) =>
  /^\s*-?\d+([.,]\d+)?\s*$/.test(text) && !twoWays(text) ? Number(text.trim().replace(',', '.')) : null;
/**
 * The three numbers of a row as they were typed. `unclear` is the first one that could be read in two ways, or null.
 * With such a number the row has no value, so that nothing is compared.
 */
export function entered({ value, low, high }) {
  const unclear = [value, low, high].find(twoWays)?.trim() ?? null;
  return { value: unclear === null ? typed(value) : null, low: typed(low), high: typed(high), unclear };
}
/** What to type in place of such a number: 9800 or 9.8 for 9,800, and 1015 or 1.0150 for 1.015. */
export function retype(unclear) {
  const [whole, rest] = unclear.split(/[.,]/),
    decimal = `${whole}.${rest}`.replace(/\.?0+$/, '');
  return `Type ${whole}${rest} for thousands or ${decimal}${/\.\d{3}$/.test(decimal) ? '0' : ''} for a decimal`;
}
