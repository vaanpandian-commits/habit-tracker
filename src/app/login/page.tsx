import type { Metadata } from "next";

import { signIn } from "@/app/auth/actions";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign in · Habit Tracker" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return <AuthForm mode="signin" action={signIn} next={next} initialError={error} />;
}
