"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { DEFAULT_COLOR, DEFAULT_ICON, isHabitColor } from "@/lib/constants";
import { isValidHHmm } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error: string | null };

/**
 * Server-side sanity check on a client-supplied calendar date.
 *
 * "Today" has to come from the browser — only it knows the user's timezone —
 * but that means it's untrusted input. Real timezones span UTC-12 to UTC+14, so
 * a local date can legitimately be one day either side of the server's UTC
 * date and no further. Anything outside that window is someone hand-crafting a
 * request to backfill a streak.
 */
function assertPlausibleToday(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "That date doesn't look right.";

  const utcToday = new Date().toISOString().slice(0, 10);
  const diffDays = Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${utcToday}T00:00:00Z`)) / 86_400_000,
  );

  if (Number.isNaN(diffDays) || Math.abs(diffDays) > 1) {
    return "You can only check habits off for today.";
  }
  return null;
}

function readHabitForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const icon = String(formData.get("icon") ?? "").trim() || DEFAULT_ICON;
  const rawColor = String(formData.get("color") ?? "");
  const rawReminder = String(formData.get("reminder_time") ?? "").trim();

  return {
    name,
    icon: [...icon].slice(0, 4).join(""),
    color: isHabitColor(rawColor) ? rawColor : DEFAULT_COLOR,
    reminderTime: rawReminder,
  };
}

function validate({ name, reminderTime }: { name: string; reminderTime: string }) {
  if (!name) return "Give your habit a name.";
  if (name.length > 80) return "Keep the name under 80 characters.";
  if (reminderTime && !isValidHHmm(reminderTime)) return "That reminder time isn't valid.";
  return null;
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------
export async function createHabit(_prev: FormState, formData: FormData): Promise<FormState> {
  const fields = readHabitForm(formData);
  const invalid = validate(fields);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("habits").insert({
    user_id: user.id,
    name: fields.name,
    icon: fields.icon,
    color: fields.color,
    cadence: "daily",
    reminder_time: fields.reminderTime || null,
  });

  if (error) return { error: `Couldn't save that habit: ${error.message}` };

  revalidatePath("/");
  redirect("/");
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------
export async function updateHabit(_prev: FormState, formData: FormData): Promise<FormState> {
  const habitId = String(formData.get("habit_id") ?? "");
  if (!habitId) return { error: "Missing habit id." };

  const fields = readHabitForm(formData);
  const invalid = validate(fields);
  if (invalid) return { error: invalid };

  const supabase = await createClient();

  // No `.eq("user_id", …)` needed — RLS scopes the update to the caller's own
  // rows, and a mismatched id simply matches nothing.
  const { error } = await supabase
    .from("habits")
    .update({
      name: fields.name,
      icon: fields.icon,
      color: fields.color,
      reminder_time: fields.reminderTime || null,
    })
    .eq("id", habitId);

  if (error) return { error: `Couldn't update that habit: ${error.message}` };

  revalidatePath("/");
  revalidatePath(`/habits/${habitId}`);
  redirect(`/habits/${habitId}`);
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------
export async function deleteHabit(_prev: FormState, formData: FormData): Promise<FormState> {
  const habitId = String(formData.get("habit_id") ?? "");
  if (!habitId) return { error: "Missing habit id." };

  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", habitId);

  if (error) return { error: `Couldn't delete that habit: ${error.message}` };

  revalidatePath("/");
  redirect("/");
}

// ---------------------------------------------------------------------------
// Check off / un-check
// ---------------------------------------------------------------------------
export async function setCompletion(
  habitId: string,
  date: string,
  done: boolean,
): Promise<{ error: string | null }> {
  const dateProblem = assertPlausibleToday(date);
  if (dateProblem) return { error: dateProblem };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired — sign in again." };

  if (done) {
    // Idempotent: double-tapping the button must not blow up on the
    // (habit_id, completed_on) unique constraint.
    const { error } = await supabase
      .from("habit_logs")
      .upsert(
        { habit_id: habitId, user_id: user.id, completed_on: date },
        { onConflict: "habit_id,completed_on", ignoreDuplicates: true },
      );
    if (error) return { error: `Couldn't check that off: ${error.message}` };
  } else {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("completed_on", date);
    if (error) return { error: `Couldn't undo that: ${error.message}` };
  }

  revalidatePath("/");
  revalidatePath(`/habits/${habitId}`);
  return { error: null };
}
