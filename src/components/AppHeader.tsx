import Link from "next/link";

import { signOut } from "@/app/auth/actions";
import { Button, ButtonLink } from "@/components/ui";

export function AppHeader({ email, showAdd = true }: { email: string; showAdd?: boolean }) {
  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Link href="/" className="text-lg font-bold tracking-tight">
          🔥 Habits
        </Link>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {showAdd ? (
          <ButtonLink href="/habits/new" className="px-3">
            <span aria-hidden>＋</span> New
          </ButtonLink>
        ) : null}
        <form action={signOut}>
          <Button variant="ghost" type="submit" className="px-3">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
