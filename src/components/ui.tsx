import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold " +
  "transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";

const BUTTON_VARIANTS = {
  primary: "bg-teal-600 text-white hover:bg-teal-700",
  secondary:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 " +
    "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800",
  ghost:
    "text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800",
  danger:
    "border border-rose-300 text-rose-700 hover:bg-rose-50 " +
    "dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40",
} as const;

type Variant = keyof typeof BUTTON_VARIANTS;

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cx(BUTTON_BASE, BUTTON_VARIANTS[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(BUTTON_BASE, BUTTON_VARIANTS[variant], className)} {...props} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        "dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </span>
      {children}
      {hint ? (
        <span className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 " +
  "placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30 " +
  "focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";

/** Inline error/success text. Renders nothing when there's no message. */
export function Alert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-xl px-3.5 py-2.5 text-sm",
        tone === "error"
          ? "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
          : "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300",
      )}
    >
      {children}
    </p>
  );
}

/** The flame badge. Prominent by design — the streak is the whole point. */
export function StreakBadge({
  days,
  size = "md",
}: {
  days: number;
  size?: "sm" | "md" | "lg";
}) {
  const cold = days === 0;
  const sizes = {
    sm: "px-2 py-0.5 text-xs gap-1",
    md: "px-2.5 py-1 text-sm gap-1.5",
    lg: "px-3.5 py-1.5 text-lg gap-2",
  } as const;

  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full font-bold tabular-nums",
        sizes[size],
        cold
          ? "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
      )}
      title={cold ? "No active streak" : `${days}-day streak`}
    >
      <span aria-hidden>{cold ? "🌱" : "🔥"}</span>
      {days}
      <span className="sr-only">day streak</span>
    </span>
  );
}
