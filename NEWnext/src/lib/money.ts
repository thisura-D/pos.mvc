/**
 * Money is never a floating-point number here. Amounts travel as decimal strings
 * ("2450.00", the way Postgres returns NUMERIC) and are calculated as whole cents
 * in BigInt, rounding half-up like the Java app's BigDecimal.
 */

const DECIMAL = /^(-)?(\d+)(?:\.(\d+))?$/;

/** Parses a decimal string to an integer scaled by 10^scale, rounding half-up. */
function toScaled(value: string | number, scale: number): bigint {
  const text = String(value).trim();
  const m = DECIMAL.exec(text);
  if (!m) throw new Error(`Not a decimal number: "${text}"`);
  const [, minus, whole, frac = ''] = m;
  const kept = (frac + '0'.repeat(scale)).slice(0, scale);
  let n = BigInt(whole) * 10n ** BigInt(scale) + BigInt(kept || '0');
  if (frac.length > scale && Number(frac[scale]) >= 5) n += 1n;
  return minus ? -n : n;
}

/** a / b, rounded half-up (both positive). */
function divHalfUp(a: bigint, b: bigint): bigint {
  const q = a / b;
  return (a % b) * 2n >= b ? q + 1n : q;
}

export function toCents(value: string | number): bigint {
  return toScaled(value, 2);
}

export function fromCents(cents: bigint): string {
  const minus = cents < 0n ? '-' : '';
  const abs = cents < 0n ? -cents : cents;
  return `${minus}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

export type LineAmounts = { gross: bigint; discount: bigint; total: bigint };

/** Same maths as OrderLine.java: gross = price × qty, discount = gross × % / 100, both to the cent. */
export function lineAmounts(unitPrice: string, quantity: number, discountPercent: string | number): LineAmounts {
  const gross = toCents(unitPrice) * BigInt(quantity);
  const basisPoints = toScaled(discountPercent, 2); // 12.5% -> 1250
  const discount = divHalfUp(gross * basisPoints, 10000n);
  return { gross, discount, total: gross - discount };
}

/** Rounds a percentage to 2 decimals, half-up, as a string ("12.50"). */
export function normalizePercent(value: string | number): string {
  return fromCents(toScaled(value, 2));
}
