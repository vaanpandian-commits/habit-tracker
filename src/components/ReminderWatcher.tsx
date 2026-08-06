"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui";
import { todayISO } from "@/lib/dates";

type Reminder = { id: string; name: string; icon: string; reminderTime: string };

/** Remember what we've already fired so a refresh doesn't re-nag. */
const storageKey = (habitId: string, date: string) => `habit-reminder:${habitId}:${date}`;

function nowHHmm() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/**
 * In-tab reminders.
 *
 * Deliberately not a service worker and not Web Push: those need a push
 * backend, VAPID keys and a whole permissions dance. This fires a plain
 * `Notification` while the tab is open, and the UI says so plainly rather than
 * letting anyone believe their phone will buzz at 7am.
 */
export function ReminderWatcher({ reminders }: { reminders: Reminder[] }) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    setPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") return;
    setPermission(await Notification.requestPermission());
  }, []);

  useEffect(() => {
    if (permission !== "granted" || reminders.length === 0) return;

    const check = () => {
      const today = todayISO();
      const current = nowHHmm();

      for (const reminder of reminders) {
        // Fire once the clock has reached the reminder time — not only on the
        // exact minute, so a tab opened at 9pm still surfaces a 7pm reminder.
        if (current < reminder.reminderTime) continue;

        const key = storageKey(reminder.id, today);
        if (localStorage.getItem(key)) continue;

        new Notification(`${reminder.icon} ${reminder.name}`, {
          body: "Still open for today — want to tick it off?",
          tag: key,
        });
        localStorage.setItem(key, "1");
      }
    };

    check();
    const timer = setInterval(check, 30_000);
    return () => clearInterval(timer);
  }, [permission, reminders]);

  if (permission === "unsupported" || reminders.length === 0) return null;

  if (permission === "default") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-medium text-slate-900 dark:text-slate-100">Turn on reminders?</span>{" "}
          They only fire while this tab is open.
        </p>
        <Button variant="secondary" onClick={requestPermission}>
          Enable notifications
        </Button>
      </div>
    );
  }

  if (permission === "denied") {
    return (
      <p className="rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
        Notifications are blocked for this site. Re-enable them in your browser settings if you
        want reminders.
      </p>
    );
  }

  return (
    <p className="rounded-2xl bg-slate-100 px-4 py-3 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
      🔔 Reminders are on — but they only fire while this tab is open. Closing it stops them.
    </p>
  );
}
