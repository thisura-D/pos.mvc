import { appConfig } from './config';
import { fromCents, toCents } from './money';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2450" -> "2,450.00" */
export function number(value: string | number | null | undefined): string {
  const text = fromCents(toCents(value ?? 0));
  const [whole, frac] = text.replace('-', '').split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${text.startsWith('-') ? '-' : ''}${grouped}.${frac}`;
}

/** "2450" -> "Rs. 2,450.00" */
export function money(value: string | number | null | undefined): string {
  return `${appConfig.currency} ${number(value)}`;
}

/** "2026-12-10 07:24:16.5" -> "10 Dec 2026, 07:24" */
export function dateTime(value: string | null | undefined): string {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]}` : value;
}

/** "1990-04-12" -> "12 Apr 1990" */
export function date(value: string | null | undefined): string {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : value;
}

export function orderNumber(id: number): string {
  return `ORD-${String(id).padStart(6, '0')}`;
}

export function customerCode(id: number): string {
  return `C${String(id).padStart(4, '0')}`;
}

/** The shop's wall-clock time as "YYYY-MM-DD HH:mm:ss", in APP_TIMEZONE. */
export function localNow(now: Date = new Date(), timeZone = appConfig.timeZone): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** "Thursday, 10 December 2026" */
export function today(now: Date = new Date(), timeZone = appConfig.timeZone): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }).format(now).replace(/^(\w+) /, '$1, ');
}

/** Start of today, start of tomorrow and start of this month, as timestamps in APP_TIMEZONE. */
export function dayRanges(now: Date = new Date(), timeZone = appConfig.timeZone) {
  const d = localNow(now, timeZone).slice(0, 10);
  const [y, m, day] = d.split('-').map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, day + 1)).toISOString().slice(0, 10);
  return {
    startOfDay: `${d} 00:00:00`,
    startOfTomorrow: `${tomorrow} 00:00:00`,
    startOfMonth: `${d.slice(0, 8)}01 00:00:00`,
  };
}
