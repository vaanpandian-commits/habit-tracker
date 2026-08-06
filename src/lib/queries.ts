import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { HabitLogRow, HabitRow, HabitWithLogs } from "@/lib/types";

/**
 * Every query here relies on Row Level Security for user scoping rather than a
 * `.eq("user_id", …)` filter. That is deliberate: it means the privacy
 * guarantee is enforced by Postgres, and a forgotten filter cannot leak data.
 */

function attachLogs(habits: HabitRow[], logs: HabitLogRow[]): HabitWithLogs[] {
  const byHabit = new Map<string, string[]>();
  for (const log of logs) {
    const list = byHabit.get(log.habit_id);
    if (list) list.push(log.completed_on);
    else byHabit.set(log.habit_id, [log.completed_on]);
  }

  return habits.map((habit) => ({
    ...habit,
    completedDates: (byHabit.get(habit.id) ?? []).sort(),
  }));
}

/** All of the signed-in user's habits, each with its full completion history. */
export async function getHabitsWithLogs(): Promise<{
  habits: HabitWithLogs[];
  error: string | null;
}> {
  const supabase = await createClient();

  const [habitsResult, logsResult] = await Promise.all([
    supabase.from("habits").select("*").order("created_at", { ascending: true }),
    supabase.from("habit_logs").select("*"),
  ]);

  const error = habitsResult.error ?? logsResult.error;
  if (error) return { habits: [], error: error.message };

  return {
    habits: attachLogs(habitsResult.data ?? [], logsResult.data ?? []),
    error: null,
  };
}

/** A single habit with its history, or `null` if it doesn't exist for this user. */
export async function getHabitWithLogs(habitId: string): Promise<{
  habit: HabitWithLogs | null;
  error: string | null;
}> {
  const supabase = await createClient();

  const { data: habit, error: habitError } = await supabase
    .from("habits")
    .select("*")
    .eq("id", habitId)
    .maybeSingle();

  if (habitError) return { habit: null, error: habitError.message };
  if (!habit) return { habit: null, error: null };

  const { data: logs, error: logsError } = await supabase
    .from("habit_logs")
    .select("*")
    .eq("habit_id", habitId);

  if (logsError) return { habit: null, error: logsError.message };

  return { habit: attachLogs([habit], logs ?? [])[0], error: null };
}
