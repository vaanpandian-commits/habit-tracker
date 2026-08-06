import type { Metadata } from "next";

import { signUp } from "@/app/auth/actions";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign up · Habit Tracker" };

export default function SignupPage() {
  return <AuthForm mode="signup" action={signUp} />;
}
