// Answer checking. The trainer prefers typed numbers and ordered steps over
// multiple choice, so the shape of the options can never give the answer away.

/**
 * Parses a number typed by a Russian- or English-speaking pilot.
 * "41 000", "41,000", "41000 ft", "0,82", ".82", "M0.82", "−43 °C", "9,1 psi".
 * Returns NaN when the text holds no single number.
 */
export function parseNumber(raw) {
  if (raw == null) return NaN;
  let s = String(raw).trim().toLowerCase();
  if (!s) return NaN;
  s = s.replace(/[−‒–—]/g, '-'); // typographic minus and dashes
  s = s.replace(/[   ]/g, ' ');
  s = s.replace(/^(m|м)\s*(?=[\d.,])/, ''); // Mach prefix: M.82, М0,82
  s = s.replace(/^(fl|эш)\s*/, '');
  // Units after the number: ft, kt, KIAS, psi, °C, %, кг, ft AGL, g …
  s = s.replace(/[a-zа-яё°%\s.]+$/i, m => (/^\.\d/.test(m) ? m : '')).trim();
  s = s.replace(/^\+/, '');
  // Thousands written with spaces: "41 000", "1 000"
  if (/^-?\d{1,3}( \d{3})+([.,]\d+)?$/.test(s)) s = s.replace(/ /g, '');
  // Thousands written with commas: "41,000" (but "0,82" and "9,1" are decimals)
  if (/^-?[1-9]\d{0,2}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
  s = s.replace(',', '.');
  if (/^-?\.\d+$/.test(s)) s = s.replace('.', '0.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

/**
 * item: { answer: number | number[], tolerance?: number }
 * Any listed value is accepted (for example 0.82 and 82 for a Mach number
 * typed without the decimal point).
 */
export function checkNumeric(item, raw) {
  const value = parseNumber(raw);
  if (Number.isNaN(value)) return { ok: false, value, reason: 'not-a-number' };
  const accepted = [].concat(item.answer, item.alsoAccept || []);
  const tol = item.tolerance || 0;
  const ok = accepted.some(a => Math.abs(a - value) <= tol + 1e-9);
  return { ok, value, reason: ok ? 'match' : 'mismatch' };
}

/**
 * Compares the steps a pilot put in order with the reference order.
 * Returns which positions are right, and whether distractors were included.
 */
export function checkSequence(expectedIds, givenIds) {
  const positions = givenIds.map((id, i) => ({ id, ok: expectedIds[i] === id, extra: !expectedIds.includes(id) }));
  const missing = expectedIds.filter(id => !givenIds.includes(id));
  const extras = positions.filter(p => p.extra).map(p => p.id);
  const ok = givenIds.length === expectedIds.length && positions.every(p => p.ok);
  const firstError = ok ? -1 : (() => {
    const i = positions.findIndex(p => !p.ok);
    return i === -1 ? givenIds.length : i;
  })();
  const correctCount = positions.filter(p => p.ok).length;
  return { ok, positions, missing, extras, firstError, score: correctCount / Math.max(expectedIds.length, givenIds.length, 1) };
}

export function checkChoice(option) {
  return { ok: Boolean(option && option.correct) };
}
