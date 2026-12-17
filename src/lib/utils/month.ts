/**
 * Month helpers.
 *
 * A review month is stored as the first day of that month (`YYYY-MM-01`) so a
 * unique constraint on (employee_id, review_month) enforces "one review per
 * employee per month". Everything here works on plain strings to avoid
 * timezone drift from `Date` parsing.
 */

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONTH_DATE = /^\d{4}-(0[1-9]|1[0-2])-01$/;

export type MonthKey = string; // 'YYYY-MM'

export function isMonthKey(value: string): boolean {
  return MONTH_KEY.test(value);
}

export function isMonthDate(value: string): boolean {
  return MONTH_DATE.test(value);
}

/** '2026-11' → '2026-11-01' */
export function monthKeyToDate(monthKey: MonthKey): string {
  return `${monthKey}-01`;
}

/** '2026-11-01' (or any ISO date) → '2026-11' */
export function dateToMonthKey(date: string): MonthKey {
  return date.slice(0, 7);
}

/** The current month in the given IANA timezone, as 'YYYY-MM'. */
export function currentMonthKey(timeZone = "Asia/Kolkata"): MonthKey {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/** Shifts a month key by a whole number of months. */
export function shiftMonth(monthKey: MonthKey, delta: number): MonthKey {
  const [yearStr, monthStr] = monthKey.split("-");
  const zeroBased = Number(yearStr) * 12 + (Number(monthStr) - 1) + delta;
  const year = Math.floor(zeroBased / 12);
  const month = (zeroBased % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Descending list of selectable review months, newest first. */
export function recentMonthKeys(count = 12, from = currentMonthKey()): MonthKey[] {
  return Array.from({ length: count }, (_, i) => shiftMonth(from, -i));
}

/** '2026-11' → 'November 2026' */
export function formatMonthLong(monthKey: MonthKey): string {
  const [year, month] = monthKey.split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** '2026-11' → 'Nov 26' — compact enough for chart axes. */
export function formatMonthShort(monthKey: MonthKey): string {
  const [year, month] = monthKey.split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  // en-US rather than en-GB: en-GB abbreviates September as "Sept", which
  // makes the axis labels uneven next to the other three-letter months.
  return `${new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
  }).format(date)} ${year.slice(2)}`;
}

/** Human-readable timestamp for "submitted on" lines. */
export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
