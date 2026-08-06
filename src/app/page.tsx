import { redirect } from "next/navigation";

import { AppHeader } from "@/components/AppHeader";
import { Dashboard } from "@/components/Dashboard";
import { Alert } from "@/components/ui";
import { getHabitsWithLogs } from "@/lib/queries";
import { getCurrentUser } from "@/lib/supabase/server";

// Habit data changes on every tap; never serve it from the full route cache.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  // The middleware already guards this, but a page that reads user data should
  // never assume that — a matcher typo shouldn't become a data leak.
  if (!user) redirect("/login");

  const { habits, error } = await getHabitsWithLogs();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <AppHeader email={user.email ?? ""} showAdd={habits.length > 0} />
      {error ? <Alert tone="error">{`Couldn't load your habits: ${error}`}</Alert> : null}
      <Dashboard habits={habits} />
    </main>
  );
}
