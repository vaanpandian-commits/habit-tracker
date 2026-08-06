"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import type { FormState } from "@/app/habits/actions";
import { Alert, Button, ButtonLink, Card, Field, cx, inputClass } from "@/components/ui";
import {
  DEFAULT_COLOR,
  DEFAULT_ICON,
  EMOJI_PRESETS,
  HABIT_COLORS,
  colorHex,
} from "@/lib/constants";
import { timeToInputValue } from "@/lib/dates";
import type { HabitRow } from "@/lib/types";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="flex-1" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function HabitForm({
  action,
  habit,
  submitLabel,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  habit?: HabitRow;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, { error: null });

  const [icon, setIcon] = useState(habit?.icon ?? DEFAULT_ICON);
  const [color, setColor] = useState<string>(habit?.color ?? DEFAULT_COLOR);

  return (
    <form action={formAction} className="space-y-5">
      {habit ? <input type="hidden" name="habit_id" value={habit.id} /> : null}

      <Card className="space-y-5 p-5">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl text-white"
            style={{ backgroundColor: colorHex(color) }}
            aria-hidden
          >
            {icon || DEFAULT_ICON}
          </div>
          <div className="flex-1">
            <Field label="Name">
              <input
                className={inputClass}
                name="name"
                defaultValue={habit?.name ?? ""}
                placeholder="Drink water"
                maxLength={80}
                autoFocus={!habit}
                required
              />
            </Field>
          </div>
        </div>

        <Field label="Icon" hint="Tap one, or type any emoji you like.">
          {/* The real value the server reads — kept in sync with both pickers. */}
          <input
            className={cx(inputClass, "mb-2.5 text-center text-2xl")}
            name="icon"
            value={icon}
            onChange={(e) => setIcon([...e.target.value].slice(0, 4).join(""))}
            aria-label="Habit icon"
            maxLength={8}
          />
          <div className="grid grid-cols-8 gap-1.5">
            {EMOJI_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setIcon(preset)}
                aria-label={`Use ${preset}`}
                aria-pressed={icon === preset}
                className={cx(
                  "flex aspect-square items-center justify-center rounded-lg text-xl transition",
                  icon === preset
                    ? "bg-teal-100 ring-2 ring-teal-500 dark:bg-teal-950"
                    : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700",
                )}
              >
                <span aria-hidden>{preset}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Colour">
          <input type="hidden" name="color" value={color} />
          <div className="flex flex-wrap gap-2.5">
            {HABIT_COLORS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setColor(option.key)}
                aria-label={option.label}
                aria-pressed={color === option.key}
                className={cx(
                  "h-9 w-9 rounded-full transition",
                  color === option.key
                    ? "ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900"
                    : "hover:scale-110",
                )}
                style={{ backgroundColor: option.hex }}
              />
            ))}
          </div>
        </Field>

        <Field
          label="Reminder (optional)"
          hint="Only fires while the app is open in a browser tab — this is not a push notification."
        >
          <input
            className={inputClass}
            type="time"
            name="reminder_time"
            defaultValue={timeToInputValue(habit?.reminder_time ?? null)}
          />
        </Field>
      </Card>

      <Alert tone="error">{state.error}</Alert>

      <div className="flex gap-2.5">
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
