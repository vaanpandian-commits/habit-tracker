/**
 * Hand-written mirror of `supabase/migrations/20260806000000_init.sql`.
 *
 * If you change the SQL, change this too — or regenerate it with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/types.ts
 */

export type HabitRow = {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  cadence: string;
  reminder_time: string | null; // "HH:mm:ss" as returned by Postgres `time`
  created_at: string;
};

export type HabitLogRow = {
  id: string;
  habit_id: string;
  user_id: string;
  completed_on: string; // "YYYY-MM-DD"
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      habits: {
        Row: HabitRow;
        Insert: Omit<HabitRow, "id" | "created_at"> &
          Partial<Pick<HabitRow, "id" | "created_at">>;
        Update: Partial<Omit<HabitRow, "id" | "user_id">>;
        Relationships: [];
      };
      habit_logs: {
        Row: HabitLogRow;
        Insert: Omit<HabitLogRow, "id" | "created_at"> &
          Partial<Pick<HabitLogRow, "id" | "created_at">>;
        Update: Partial<Omit<HabitLogRow, "id" | "user_id">>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

/** A habit plus the completion dates belonging to it. */
export type HabitWithLogs = HabitRow & {
  /** ISO "YYYY-MM-DD" strings, ascending. */
  completedDates: string[];
};
