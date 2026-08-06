import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { HabitDetail } from "@/components/HabitDetail";
import { Alert } from "@/components/ui";
import { getHabitWithLogs } from "@/lib/queries";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Habit · Habit Tracker" };

export default async function HabitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { habit, error } = await getHabitWithLogs(id);

  if (error) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
        <Alert tone="error">{`Couldn't load that habit: ${error}`}</Alert>
      </main>
    );
  }

  // RLS makes another user's habit indistinguishable from a habit that doesn't
  // exist — the query simply returns no rows. That's the desired behaviour.
  if (!habit) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 inline-block text-sm text-slate-500 hover:underline dark:text-slate-400"
      >
        ← Back to today
      </Link>
      <HabitDetail habit={habit} />
    </main>
  );
}
