"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { deleteHabit, type FormState } from "@/app/habits/actions";
import { Alert, Button } from "@/components/ui";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <Button variant="danger" type="submit" disabled={pending}>
      {pending ? "Deleting…" : "Yes, delete it"}
    </Button>
  );
}

export function DeleteHabitButton({ habitId, habitName }: { habitId: string; habitName: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction] = useActionState<FormState, FormData>(deleteHabit, { error: null });

  if (!confirming) {
    return (
      <>
        <Button variant="danger" onClick={() => setConfirming(true)}>
          Delete habit
        </Button>
        <Alert tone="error">{state.error}</Alert>
      </>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
      <p className="text-sm text-rose-900 dark:text-rose-200">
        Delete <strong>{habitName}</strong> and its entire history? This can&apos;t be undone.
      </p>
      <div className="flex gap-2.5">
        <Button variant="secondary" onClick={() => setConfirming(false)}>
          Keep it
        </Button>
        <form action={formAction}>
          <input type="hidden" name="habit_id" value={habitId} />
          <ConfirmButton />
        </form>
      </div>
      <Alert tone="error">{state.error}</Alert>
    </div>
  );
}
