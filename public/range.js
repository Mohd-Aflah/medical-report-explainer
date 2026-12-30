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
