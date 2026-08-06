import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { addDays, daysBetween, startOfWeek } from "./dates.ts";
import { completionRate, currentStreak, longestStreak } from "./streaks.ts";

const TODAY = "2026-08-06";

describe("currentStreak", () => {
  it("is 0 with no completions", () => {
    assert.equal(currentStreak([], TODAY), 0);
  });

  it("is 1 after ticking today for the first time", () => {
    assert.equal(currentStreak([TODAY], TODAY), 1);
  });

  it("counts consecutive days ending today", () => {
    const dates = ["2026-08-04", "2026-08-05", "2026-08-06"];
    assert.equal(currentStreak(dates, TODAY), 3);
  });

  it("survives a today that has not been ticked yet", () => {
    const dates = ["2026-08-04", "2026-08-05"];
    assert.equal(currentStreak(dates, TODAY), 2);
  });

  it("breaks once two days are missed", () => {
    const dates = ["2026-08-03", "2026-08-04"];
    assert.equal(currentStreak(dates, TODAY), 0);
  });

  it("ignores completions before a gap", () => {
    const dates = ["2026-07-01", "2026-07-02", "2026-08-05", "2026-08-06"];
    assert.equal(currentStreak(dates, TODAY), 2);
  });

  it("crosses a month boundary", () => {
    const dates = ["2026-07-30", "2026-07-31", "2026-08-01"];
    assert.equal(currentStreak(dates, "2026-08-01"), 3);
  });

  it("crosses a leap day", () => {
    const dates = ["2028-02-28", "2028-02-29", "2028-03-01"];
    assert.equal(currentStreak(dates, "2028-03-01"), 3);
  });

  it("is unfazed by duplicates or unsorted input", () => {
    const dates = ["2026-08-06", "2026-08-04", "2026-08-06", "2026-08-05"];
    assert.equal(currentStreak(dates, TODAY), 3);
  });
});

describe("longestStreak", () => {
  it("is 0 with no completions", () => {
    assert.equal(longestStreak([]), 0);
  });

  it("finds the best historical run, not the current one", () => {
    const dates = [
      "2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", // run of 4
      "2026-03-10", "2026-03-11",                             // run of 2
      TODAY,                                                  // run of 1
    ];
    assert.equal(longestStreak(dates), 4);
  });

  it("counts a single isolated day as 1", () => {
    assert.equal(longestStreak(["2026-05-05"]), 1);
  });

  it("does not double-count duplicate dates", () => {
    assert.equal(longestStreak(["2026-05-05", "2026-05-05"]), 1);
  });
});

describe("completionRate", () => {
  it("is 0 with no habits", () => {
    assert.equal(completionRate([], TODAY), 0);
  });

  it("is 100 when a week-old habit was done every day", () => {
    const completedDates = Array.from({ length: 7 }, (_, i) => addDays(TODAY, -i));
    const habits = [{ created_at: "2026-01-01T00:00:00Z", completedDates }];
    assert.equal(completionRate(habits, TODAY), 100);
  });

  it("only judges a habit from the day it was created", () => {
    // Created today, done today → 1/1, not 1/7.
    const habits = [{ created_at: `${TODAY}T09:00:00Z`, completedDates: [TODAY] }];
    assert.equal(completionRate(habits, TODAY), 100);
  });

  it("averages across habits", () => {
    const habits = [
      { created_at: "2026-01-01T00:00:00Z", completedDates: [TODAY] },
      { created_at: "2026-01-01T00:00:00Z", completedDates: [] },
    ];
    // 1 completion out of 14 opportunities → 7%
    assert.equal(completionRate(habits, TODAY), 7);
  });
});

describe("date helpers", () => {
  it("adds days across a year boundary", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2027-01-01", -1), "2026-12-31");
  });

  it("measures whole days regardless of DST", () => {
    // US spring-forward 2026 is 8 March; the raw millisecond gap is 23h.
    assert.equal(daysBetween("2026-03-07", "2026-03-08"), 1);
    assert.equal(daysBetween("2026-11-01", "2026-10-31"), -1);
  });

  it("snaps back to Sunday", () => {
    assert.equal(startOfWeek("2026-08-06"), "2026-08-02"); // Thu → Sun
    assert.equal(startOfWeek("2026-08-02"), "2026-08-02"); // Sun → itself
  });
});
