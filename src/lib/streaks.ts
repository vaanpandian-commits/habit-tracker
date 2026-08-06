/**
 * Streak maths.
 *
 * Everything here is a pure function over a list of completion dates. Nothing
 * is cached, and no counter is ever stored in the database — edit a past day
 * and the numbers re-derive correctly on the next render. See streaks.test.ts.
 */

// Explicit `.ts` extension so `npm test` can run this file directly through
// Node's built-in type stripping, with no transpile step and no test runner
// dependency. Next's bundler resolves it just the same.
import { addDays, daysBetween } from "./dates.ts";

/**
 * Consecutive days completed, counting back from today.
 *
 * A habit not yet ticked *today* keeps its streak alive if yesterday was done —
 * the day isn't over yet, so breaking the streak at midnight-plus-one-second
 * would be both wrong and demoralising. Miss two days and it's genuinely gone.
 */
export function currentStreak(completedDates: Iterable<string>, today: string): number {
  const done = new Set(completedDates);

  let cursor: string;
  if (done.has(today)) {
    cursor = today;
  } else if (done.has(addDays(today, -1))) {
    cursor = addDays(today, -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (done.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** The longest run of consecutive completed days ever recorded. */
export function longestStreak(completedDates: Iterable<string>): number {
  const sorted = [...new Set(completedDates)].sort();
  if (sorted.length === 0) return 0;

  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = daysBetween(sorted[i - 1], sorted[i]) === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

/**
 * Share of possible check-offs completed over the last `days` days.
 *
 * A habit created three days ago is only judged on those three days, so a new
 * account doesn't open on a dispiriting 4%.
 */
export function completionRate(
  habits: { created_at: string; completedDates: string[] }[],
  today: string,
  days = 7,
): number {
  const windowStart = addDays(today, -(days - 1));

  let opportunities = 0;
  let completed = 0;

  for (const habit of habits) {
    const createdOn = habit.created_at.slice(0, 10);
    const firstDay = createdOn > windowStart ? createdOn : windowStart;
    const habitDays = daysBetween(firstDay, today) + 1;
    if (habitDays <= 0) continue;

    opportunities += habitDays;
    completed += habit.completedDates.filter((d) => d >= firstDay && d <= today).length;
  }

  if (opportunities === 0) return 0;
  return Math.round((completed / opportunities) * 100);
}
