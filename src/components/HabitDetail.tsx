"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { setCompletion, updateHabit } from "@/app/habits/actions";
import { DeleteHabitButton } from "@/components/DeleteHabitButton";
import { HabitForm } from "@/components/HabitForm";
import { Heatmap, HeatmapLegend } from "@/components/Heatmap";
import { Alert, Button, Card, StreakBadge, cx } from "@/components/ui";
import { HEATMAP_WEEKS, colorHex } from "@/lib/constants";
import { formatLongDate, timeToInputValue, todayISO } from "@/lib/dates";
import { currentStreak, longestStreak } from "@/lib/streaks";
import type { HabitWithLogs } from "@/lib/types";

export function HabitDetail({ habit: initialHabit }: { habit: HabitWithLogs }) {
  const [habit, setHabit] = useState(initialHabit);
  const [today, setToday] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Same reasoning as the dashboard: the calendar day belongs to the browser.
  useEffect(() => setToday(todayISO()), []);
  useEffect(() => setHabit(initialHabit), [initialHabit]);

  const completedSet = useMemo(() => new Set(habit.completedDates), [habit.completedDates]);
  const hex = colorHex(habit.color);

  const current = today ? currentStreak(habit.completedDates, today) : 0;
  const longest = longestStreak(habit.completedDates);
  const doneToday = today ? completedSet.has(today) : false;

  function toggleToday() {
    if (!today) return;
    const next = !doneToday;
    setError(null);

    setHabit((prev) => ({
      ...prev,
      completedDates: next
        ? [...prev.completedDates, today].sort()
        : prev.completedDates.filter((d) => d !== today),
    }));

    startTransition(async () => {
      const result = await setCompletion(habit.id, today, next);
      if (result.error) {
        setError(result.error);
        setHabit((prev) => ({
          ...prev,
          completedDates: next
            ? prev.completedDates.filter((d) => d !== today)
            : [...prev.completedDates, today].sort(),
        }));
      }
    });
  }

  if (editing) {
    return (
      <>
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Edit habit</h1>
        <HabitForm
          action={updateHabit}
          habit={habit}
          submitLabel="Save changes"
          cancelHref={`/habits/${habit.id}`}
        />
        <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
          <DeleteHabitButton habitId={habit.id} habitName={habit.name} />
        </div>
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl"
          style={{ backgroundColor: `${hex}22` }}
          aria-hidden
        >
          {habit.icon}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight break-words">{habit.name}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Started {formatLongDate(habit.created_at.slice(0, 10))}
            {habit.reminder_time ? ` · reminder ${timeToInputValue(habit.reminder_time)}` : ""}
          </p>
        </div>
        <Button variant="secondary" onClick={() => setEditing(true)} className="shrink-0">
          Edit
        </Button>
      </div>

      <Alert tone="error">{error}</Alert>

      <button
        type="button"
        onClick={toggleToday}
        disabled={!today}
        aria-pressed={doneToday}
        className={cx(
          "flex w-full items-center justify-center gap-3 rounded-2xl border-2 px-5 py-5",
          "text-lg font-semibold transition active:scale-[0.99] disabled:opacity-50",
          doneToday
            ? "border-transparent text-white"
            : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
        )}
        style={doneToday ? { backgroundColor: hex } : undefined}
      >
        <span className="text-2xl" aria-hidden>
          {doneToday ? "✓" : "○"}
        </span>
        {doneToday ? "Done today" : "Mark done today"}
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        <Card className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Current streak</p>
          <div className="mt-1.5">
            <StreakBadge days={current} size="lg" />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Longest streak</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">
            {longest}
            <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">
              {longest === 1 ? "day" : "days"}
            </span>
          </p>
        </Card>
      </div>

      <section>
        <h2 className="mb-3 px-1 text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Last {HEATMAP_WEEKS} weeks
        </h2>
        <Card className="p-4">
          {today ? (
            <>
              <Heatmap
                today={today}
                weeks={HEATMAP_WEEKS}
                colorHex={hex}
                intensityFor={(date) => (completedSet.has(date) ? 1 : 0)}
                labelFor={(date, intensity) =>
                  `${formatLongDate(date)} — ${intensity ? "done" : "not done"}`
                }
              />
              <HeatmapLegend colorHex={hex} from="Missed" to="Done" binary />
            </>
          ) : (
            <div className="h-32 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          )}
        </Card>
      </section>

      <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
        {habit.completedDates.length} completion
        {habit.completedDates.length === 1 ? "" : "s"} recorded in total.
      </p>
    </div>
  );
}
