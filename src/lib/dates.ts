/**
 * Calendar days are stored as local 'YYYY-MM-DD' strings ("day keys").
 * They sort correctly as text and never shift when the phone changes time zone.
 */
export type DayKey = string;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = (n: number) => String(n).padStart(2, '0');

export function toDayKey(date: Date): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon is used so that adding days never lands on a skipped daylight-saving hour. */
export function fromDayKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isDayKey(value: unknown): value is DayKey {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    toDayKey(fromDayKey(value)) === value
  );
}

export function addDays(key: DayKey, days: number): DayKey {
  const date = fromDayKey(key);
  date.setDate(date.getDate() + days);
  return toDayKey(date);
}

/** Inclusive list of days. Empty when `to` is before `from`. */
export function daysBetween(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) out.push(day);
  return out;
}

/** 0 = Monday … 6 = Sunday */
export function weekdayIndex(key: DayKey): number {
  return (fromDayKey(key).getDay() + 6) % 7;
}

export function dayOfMonth(key: DayKey): number {
  return Number(key.slice(8));
}

/** 'YYYY-MM' */
export function monthKey(key: DayKey): string {
  return key.slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1, 12);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function endOfMonth(month: string): DayKey {
  return `${month}-${pad(daysInMonth(month))}`;
}

/** Weeks (Monday first) for a month grid; `null` marks cells outside the month. */
export function monthGrid(month: string): (DayKey | null)[][] {
  const cells: (DayKey | null)[] = Array(weekdayIndex(`${month}-01`)).fill(null);
  for (let d = 1; d <= daysInMonth(month); d++) cells.push(`${month}-${pad(d)}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (DayKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** "Dec 30" */
export function formatDay(key: DayKey): string {
  const date = fromDayKey(key);
  return `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
}

/** "Wed, Dec 30" */
export function formatDayWithWeekday(key: DayKey): string {
  return `${WEEKDAYS[weekdayIndex(key)]}, ${formatDay(key)}`;
}

/** "Jun 30, 2027" */
export function formatDayWithYear(key: DayKey): string {
  return `${formatDay(key)}, ${key.slice(0, 4)}`;
}

/** "December 2026" */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "8:30 AM", or "08:30 AM" when padded */
export function formatTime(hour: number, minute: number, padHour = false): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${padHour ? pad(h) : h}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** "Tue", "Tue & Sat", "Mon, Wed & Fri" */
export function joinWithAnd(parts: string[]): string {
  if (parts.length < 2) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} & ${parts[parts.length - 1]}`;
}
