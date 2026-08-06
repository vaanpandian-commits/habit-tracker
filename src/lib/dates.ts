/**
 * Date helpers for the habit tracker.
 *
 * Every date in this app is a *calendar day in the user's own timezone*,
 * represented as an ISO "YYYY-MM-DD" string. Nothing here ever touches UTC
 * or `Date.prototype.toISOString()` — that would silently shift the day for
 * anyone west of Greenwich after 5pm, which is exactly when people tick off
 * their habits.
 */

/** Format a `Date` as "YYYY-MM-DD" using its *local* calendar fields. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Today's calendar date in the runtime's local timezone. */
export function todayISO(): string {
  return toISODate(new Date());
}

/** Parse "YYYY-MM-DD" into a `Date` at local midnight. */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Shift an ISO date by `days` (negative goes backwards). DST-safe. */
export function addDays(iso: string, days: number): string {
  const date = fromISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Whole days from `a` to `b`. Positive when `b` is later. */
export function daysBetween(a: string, b: string): number {
  const MS_PER_DAY = 86_400_000;
  // Round rather than floor: a DST boundary makes the raw difference 23h or 25h.
  return Math.round((fromISODate(b).getTime() - fromISODate(a).getTime()) / MS_PER_DAY);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(iso: string): number {
  return fromISODate(iso).getDay();
}

/** The Sunday on or before `iso`. */
export function startOfWeek(iso: string): string {
  return addDays(iso, -weekdayOf(iso));
}

/** Ascending list of every ISO date from `from` to `to`, inclusive. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let cursor = from; daysBetween(cursor, to) >= 0; cursor = addDays(cursor, 1)) {
    out.push(cursor);
  }
  return out;
}

/** "6 Aug 2026" — used in tooltips and the habit detail header. */
export function formatLongDate(iso: string): string {
  return fromISODate(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Postgres hands back `time` columns as "HH:mm:ss". The `<input type="time">`
 * element wants "HH:mm". These two convert between them.
 */
export function timeToInputValue(time: string | null): string {
  return time ? time.slice(0, 5) : "";
}

export function isValidHHmm(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
