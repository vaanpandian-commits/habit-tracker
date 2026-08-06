"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";

import { setCompletion } from "@/app/habits/actions";
import { Heatmap, HeatmapLegend } from "@/components/Heatmap";
import { Alert, ButtonLink, Card, StreakBadge, cx } from "@/components/ui";
import { ReminderWatcher } from "@/components/ReminderWatcher";
import { HEATMAP_WEEKS, colorHex } from "@/lib/constants";
import { formatLongDate, timeToInputValue, todayISO } from "@/lib/dates";
import { completionRate, currentStreak } from "@/lib/streaks";
import type { HabitWithLogs } from "@/lib/types";

/**
 * "Today" is computed in the browser, not on the server.
 *
 * The server runs in UTC on Vercel; deriving the date there would tick a user
 * in Auckland over to tomorrow at lunchtime and leave one in Los Angeles stuck
 * on yesterday all evening. The date is rendered only after mount so the
 * server-rendered HTML and the first client render agree.
 */
function useLocalToday() {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    setToday(todayISO());
    // Re-check every minute so a tab left open overnight rolls over.
    const timer = setInterval(() => setToday(todayISO()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return today;
}

export function Dashboard({ habits: initialHabits }: { habits: HabitWithLogs[] }) {
  const today = useLocalToday();
  const [habits, setHabits] = useState(initialHabits);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  // Keep local state in step when the server sends fresh data after a revalidate.
  useEffect(() => setHabits(initialHabits), [initialHabits]);

  const stats = useMemo(() => {
    if (!today) return null;
    return {
      total: habits.length,
      doneToday: habits.filter((h) => h.completedDates.includes(today)).length,
      rate: completionRate(habits, today, 7),
      best: habits.reduce((max, h) => Math.max(max, currentStreak(h.completedDates, today)), 0),
    };
  }, [habits, today]);

  const reminders = useMemo(
    () =>
      today
        ? habits
            .filter((h) => h.reminder_time && !h.completedDates.includes(today))
            .map((h) => ({
              id: h.id,
              name: h.name,
              icon: h.icon,
              reminderTime: timeToInputValue(h.reminder_time),
            }))
        : [],
    [habits, today],
  );

  function toggle(habit: HabitWithLogs) {
    if (!today) return;
    const done = habit.completedDates.includes(today);
    const next = !done;

    setError(null);
    setPendingIds((prev) => new Set(prev).add(habit.id));

    // Optimistic: the check-off must feel instant, it's the whole interaction.
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habit.id
          ? {
              ...h,
              completedDates: next
                ? [...h.completedDates, today].sort()
                : h.completedDates.filter((d) => d !== today),
            }
          : h,
      ),
    );

    startTransition(async () => {
      const result = await setCompletion(habit.id, today, next);
      setPendingIds((prev) => {
        const copy = new Set(prev);
        copy.delete(habit.id);
        return copy;
      });

      if (result.error) {
        setError(result.error);
        // Roll the optimistic update back — a silent divergence between what
        // the screen shows and what the database holds is worse than an error.
        setHabits((prev) =>
          prev.map((h) =>
            h.id === habit.id
              ? {
                  ...h,
                  completedDates: done
                    ? [...h.completedDates.filter((d) => d !== today), today].sort()
                    : h.completedDates.filter((d) => d !== today),
                }
              : h,
          ),
        );
      }
    });
  }

  return (
    <div className="space-y-6">
      {habits.length > 0 && stats ? <StatsRow stats={stats} /> : null}

      <Alert tone="error">{error}</Alert>

      {habits.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section>
            <div className="mb-3 flex items-baseline justify-between px-1">
              <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Today
              </h2>
              {stats ? (
                <span className="text-sm tabular-nums text-slate-500 dark:text-slate-400">
                  {stats.doneToday} of {stats.total} done
                </span>
              ) : null}
            </div>

            <ul className="space-y-2.5">
              {habits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  today={today}
                  pending={pendingIds.has(habit.id)}
                  onToggle={() => toggle(habit)}
                />
              ))}
            </ul>
          </section>

          {today ? <OverallHeatmap habits={habits} today={today} /> : null}
        </>
      )}

      <ReminderWatcher reminders={reminders} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function StatsRow({
  stats,
}: {
  stats: { total: number; doneToday: number; rate: number; best: number };
}) {
  const items = [
    { label: "Active habits", value: String(stats.total) },
    { label: "This week", value: `${stats.rate}%` },
    { label: "Best streak", value: `${stats.best}`, flame: stats.best > 0 },
  ];

  return (
    <dl className="grid grid-cols-3 gap-2.5">
      {items.map((item) => (
        <Card key={item.label} className="px-3 py-3.5 text-center">
          <dd className="text-2xl font-bold tabular-nums">
            {item.flame ? <span aria-hidden>🔥</span> : null}
            {item.value}
          </dd>
          <dt className="mt-0.5 text-[11px] leading-tight text-slate-500 dark:text-slate-400">
            {item.label}
          </dt>
        </Card>
      ))}
    </dl>
  );
}

function HabitRow({
  habit,
  today,
  pending,
  onToggle,
}: {
  habit: HabitWithLogs;
  today: string | null;
  pending: boolean;
  onToggle: () => void;
}) {
  const hex = colorHex(habit.color);
  const done = today ? habit.completedDates.includes(today) : false;
  const streak = today ? currentStreak(habit.completedDates, today) : 0;

  return (
    <li>
      <Card className={cx("flex items-center gap-3 p-3", pending && "opacity-70")}>
        {/* The check-off is the biggest tap target on the page, on purpose. */}
        <button
          type="button"
          onClick={onToggle}
          disabled={!today}
          aria-pressed={done}
          aria-label={`${done ? "Un-check" : "Check off"} ${habit.name} for today`}
          className={cx(
            "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 text-2xl",
            "transition active:scale-95 disabled:opacity-50",
            done
              ? "border-transparent text-white"
              : "border-slate-300 bg-slate-50 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950",
          )}
          style={done ? { backgroundColor: hex } : undefined}
        >
          <span aria-hidden>{done ? "✓" : habit.icon}</span>
        </button>

        <Link href={`/habits/${habit.id}`} className="min-w-0 flex-1 rounded-lg py-1">
          <p
            className={cx(
              "truncate font-semibold",
              done && "text-slate-400 line-through dark:text-slate-500",
            )}
          >
            {habit.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {habit.reminder_time
              ? `Reminder ${timeToInputValue(habit.reminder_time)}`
              : `Since ${formatLongDate(habit.created_at.slice(0, 10))}`}
          </p>
        </Link>

        <StreakBadge days={streak} />
      </Card>
    </li>
  );
}

/** Whole-account view: intensity is the share of habits completed that day. */
function OverallHeatmap({ habits, today }: { habits: HabitWithLogs[]; today: string }) {
  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const habit of habits) {
      for (const date of habit.completedDates) {
        map.set(date, (map.get(date) ?? 0) + 1);
      }
    }
    return map;
  }, [habits]);

  const hex = colorHex("teal");

  return (
    <section>
      <h2 className="mb-3 px-1 text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
        Last {HEATMAP_WEEKS} weeks
      </h2>
      <Card className="p-4">
        <Heatmap
          today={today}
          weeks={HEATMAP_WEEKS}
          colorHex={hex}
          intensityFor={(date) => (countByDate.get(date) ?? 0) / Math.max(habits.length, 1)}
          labelFor={(date) => {
            const n = countByDate.get(date) ?? 0;
            return `${formatLongDate(date)} — ${n} of ${habits.length} completed`;
          }}
        />
        <HeatmapLegend colorHex={hex} from="None" to="All" />
      </Card>
    </section>
  );
}

function EmptyState() {
  return (
    <Card className="px-6 py-12 text-center">
      <div className="mb-4 text-5xl" aria-hidden>
        🌱
      </div>
      <h2 className="text-lg font-bold">No habits yet</h2>
      <p className="mx-auto mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">
        Pick one small thing you want to do every day. One is genuinely a better
        start than five.
      </p>
      <ButtonLink href="/habits/new" className="mt-6">
        Add your first habit
      </ButtonLink>
    </Card>
  );
}
