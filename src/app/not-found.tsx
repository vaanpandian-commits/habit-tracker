import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-5 text-center">
      <div className="mb-4 text-5xl" aria-hidden>
        🤷
      </div>
      <h1 className="text-xl font-bold">Nothing here</h1>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        That habit doesn&apos;t exist, or it isn&apos;t yours.
      </p>
      <ButtonLink href="/" className="mt-6">
        Back to today
      </ButtonLink>
    </main>
  );
}
