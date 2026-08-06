"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import type { AuthState } from "@/app/auth/actions";
import { Alert, Button, Field, inputClass } from "@/components/ui";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "One moment…" : label}
    </Button>
  );
}

export function AuthForm({
  mode,
  action,
  next,
  initialError,
}: {
  mode: "signin" | "signup";
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  next?: string;
  initialError?: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(action, {
    error: initialError ?? null,
    notice: null,
  });

  const isSignUp = mode === "signup";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
      <div className="mb-8 text-center">
        <div className="mb-3 text-4xl" aria-hidden>
          🔥
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          {isSignUp
            ? "Start tracking habits in about ten seconds."
            : "Sign in to pick up your streaks."}
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}

        <Field label="Email">
          <input
            className={inputClass}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>

        <Field
          label="Password"
          hint={isSignUp ? "At least 8 characters." : undefined}
        >
          <input
            className={inputClass}
            type="password"
            name="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            placeholder="••••••••"
            minLength={isSignUp ? 8 : undefined}
            required
          />
        </Field>

        <Alert tone="error">{state.error}</Alert>
        <Alert tone="success">{state.notice}</Alert>

        <SubmitButton label={isSignUp ? "Create account" : "Sign in"} />
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        {isSignUp ? "Already have an account? " : "No account yet? "}
        <Link
          href={isSignUp ? "/login" : "/signup"}
          className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
        >
          {isSignUp ? "Sign in" : "Sign up"}
        </Link>
      </p>
    </main>
  );
}
