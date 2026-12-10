import { describe, expect, it } from 'vitest';
import { dateTime, date, dayRanges, localNow, money, number, today } from '@/lib/format';
import { fromCents, lineAmounts, normalizePercent, toCents } from '@/lib/money';

describe('money maths (matches the Java BigDecimal results)', () => {
  it('parses and prints cents exactly', () => {
    expect(toCents('2450.00')).toBe(245000n);
    expect(toCents('0.1')).toBe(10n);
    expect(toCents('1.005')).toBe(101n); // half-up
    expect(fromCents(5n)).toBe('0.05');
    expect(fromCents(-150n)).toBe('-1.50');
  });

  it('calculates line totals the way OrderLine.java does', () => {
    // 2 × 2450.00 at 10% -> gross 4900.00, discount 490.00, total 4410.00
    expect(lineAmounts('2450.00', 2, '10')).toEqual({ gross: 490000n, discount: 49000n, total: 441000n });
    // 3 × 145.00 at 12.5% -> 435.00, 54.375 rounds half-up to 54.38
    expect(lineAmounts('145.00', 3, '12.5')).toEqual({ gross: 43500n, discount: 5438n, total: 38062n });
    expect(lineAmounts('0.10', 3, '0').total).toBe(30n); // the classic 0.1 × 3 float trap
  });

  it('rounds discount percentages to 2 places', () => {
    expect(normalizePercent('12.345')).toBe('12.35');
    expect(normalizePercent((7.5).toFixed(6))).toBe('7.50');
  });
});

describe('formatting (matches Formatters.java)', () => {
  it('formats money and numbers', () => {
    expect(number('1234567.5')).toBe('1,234,567.50');
    expect(money('2450')).toBe('Rs. 2,450.00');
    expect(number(null)).toBe('0.00');
  });

  it('formats dates', () => {
    expect(dateTime('2026-12-10 07:24:16.123')).toBe('10 Dec 2026, 07:24');
    expect(date('1990-04-12')).toBe('12 Apr 1990');
  });

  it('uses the shop time zone for "now" and "today"', () => {
    const instant = new Date('2026-12-31T20:00:00Z');
    expect(localNow(instant, 'UTC')).toBe('2026-12-31 20:00:00');
    expect(localNow(instant, 'Asia/Colombo')).toBe('2027-01-01 01:30:00');
    expect(today(instant, 'UTC')).toBe('Thursday, 31 December 2026');
    expect(dayRanges(instant, 'Asia/Colombo')).toEqual({
      startOfDay: '2027-01-01 00:00:00', startOfTomorrow: '2027-01-02 00:00:00', startOfMonth: '2027-01-01 00:00:00',
    });
  });
});
