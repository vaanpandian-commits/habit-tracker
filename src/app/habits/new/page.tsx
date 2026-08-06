import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { createHabit } from "@/app/habits/actions";
import { HabitForm } from "@/components/HabitForm";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New habit · Habit Tracker" };

export default async function NewHabitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 inline-block text-sm text-slate-500 hover:underline dark:text-slate-400"
      >
        ← Back to today
      </Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">New habit</h1>
      <HabitForm action={createHabit} submitLabel="Create habit" cancelHref="/" />
    </main>
  );
}
