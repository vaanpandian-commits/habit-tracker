"use client";

import { useEffect, useRef } from "react";

import { addDays, daysBetween, fromISODate, startOfWeek } from "@/lib/dates";

/**
 * A GitHub-contributions-style grid: one column per week, one row per weekday.
 *
 * Colour is a single hue at varying alpha rather than a red→green ramp, so it
 * reads correctly with any form of colour blindness. No charting library —
 * it's a CSS grid of divs.
 */
export function Heatmap({
  today,
  weeks,
  colorHex,
  /** 0 → nothing done that day, 1 → fully done. Values between shade in. */
  intensityFor,
  labelFor,
}: {
  today: string;
  weeks: number;
  colorHex: string;
  intensityFor: (date: string) => number;
  labelFor: (date: string, intensity: number) => string;
}) {
  // Align the last column to the week containing today, so "today" is always
  // in the rightmost column and the rows line up as real weekdays.
  const lastWeekStart = startOfWeek(today);
  const firstDay = addDays(lastWeekStart, -(weeks - 1) * 7);

  const columns = Array.from({ length: weeks }, (_, w) => {
    const weekStart = addDays(firstDay, w * 7);
    return Array.from({ length: 7 }, (_, d) => addDays(weekStart, d));
  });

  // A month label sits above the first column that contains that month's 1st,
  // which is how GitHub does it and reads better than labelling every column.
  const monthLabels = columns.map((week, i) => {
    const hasFirstOfMonth = week.find((d) => d.endsWith("-01") && daysBetween(d, today) >= 0);
    if (!hasFirstOfMonth) return null;
    if (i === 0) return null; // avoid a cramped label in the clipped first column
    return fromISODate(hasFirstOfMonth).toLocaleDateString(undefined, { month: "short" });
  });

  // On a phone the grid is wider than the screen. Open it at the right-hand
  // edge — this week is what you came to look at, not sixteen weeks ago.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks, today]);

  return (
    <div ref={scroller} className="overflow-x-auto pb-3">
      <div className="flex min-w-max gap-1.5 pr-1">
        {/* Weekday gutter — only alternate rows are labelled to save space.
            Sticky so it stays put while the weeks scroll underneath it. */}
        <div className="sticky left-0 z-10 grid grid-rows-7 gap-1 bg-white pt-5 pr-1.5 dark:bg-slate-900">
          {["", "Mon", "", "Wed", "", "Fri", ""].map((label, i) => (
            <span
              key={i}
              className="flex h-3.5 items-center text-[10px] leading-none text-slate-400 dark:text-slate-500"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="flex gap-1">
          {columns.map((week, w) => (
            <div key={w} className="flex flex-col gap-1">
              <span className="h-4 text-[10px] leading-none text-slate-400 dark:text-slate-500">
                {monthLabels[w]}
              </span>
              {week.map((date) => {
                const isFuture = daysBetween(date, today) < 0;
                const intensity = isFuture ? 0 : intensityFor(date);

                return (
                  <div
                    key={date}
                    title={isFuture ? "" : labelFor(date, intensity)}
                    aria-hidden={isFuture}
                    className={[
                      "h-3.5 w-3.5 rounded-[3px]",
                      isFuture
                        ? "bg-transparent"
                        : intensity > 0
                          ? "ring-1 ring-black/5 dark:ring-white/5"
                          : "bg-slate-200/80 dark:bg-slate-800",
                      date === today ? "outline outline-2 outline-offset-1 outline-slate-400" : "",
                    ].join(" ")}
                    style={
                      intensity > 0
                        ? {
                            backgroundColor: colorHex,
                            // Floor at 0.35 so a single completion in a busy
                            // day still registers as "something happened".
                            opacity: 0.35 + 0.65 * Math.min(intensity, 1),
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Legend for the intensity scale.
 *
 * `binary` drops the gradient down to two swatches — a single habit is only
 * ever done or not done, so showing four shades implies a nuance that does not
 * exist. The whole-account heatmap does use the full ramp.
 */
export function HeatmapLegend({
  colorHex,
  from,
  to,
  binary = false,
}: {
  colorHex: string;
  from: string;
  to: string;
  binary?: boolean;
}) {
  const steps = binary ? [1] : [0.35, 0.57, 0.78, 1];

  return (
    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
      <span>{from}</span>
      <span className="h-3 w-3 rounded-[3px] bg-slate-200/80 dark:bg-slate-800" />
      {steps.map((o) => (
        <span
          key={o}
          className="h-3 w-3 rounded-[3px]"
          style={{ backgroundColor: colorHex, opacity: o }}
        />
      ))}
      <span>{to}</span>
    </div>
  );
}
