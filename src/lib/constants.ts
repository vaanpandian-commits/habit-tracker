/**
 * Habit colours.
 *
 * Stored as a short key in the database, resolved to hex here. Hex rather than
 * Tailwind class names on purpose: `bg-${color}-500` cannot be generated at
 * runtime because Tailwind only ships classes it can see in the source, and
 * the heatmap needs arbitrary opacity of the same hue anyway.
 *
 * No red/green pairing — the intensity scale is a single hue at varying alpha,
 * which stays readable for every kind of colour vision.
 */
export const HABIT_COLORS = [
  { key: "teal", label: "Teal", hex: "#0d9488" },
  { key: "indigo", label: "Indigo", hex: "#4f46e5" },
  { key: "amber", label: "Amber", hex: "#d97706" },
  { key: "rose", label: "Rose", hex: "#e11d48" },
  { key: "violet", label: "Violet", hex: "#7c3aed" },
  { key: "sky", label: "Sky", hex: "#0284c7" },
  { key: "lime", label: "Lime", hex: "#65a30d" },
  { key: "slate", label: "Slate", hex: "#475569" },
] as const;

export type HabitColorKey = (typeof HABIT_COLORS)[number]["key"];

export const DEFAULT_COLOR: HabitColorKey = "teal";

const COLOR_BY_KEY = new Map(HABIT_COLORS.map((c) => [c.key as string, c.hex]));

/** Hex for a stored colour key, falling back to the default for unknown values. */
export function colorHex(key: string | null | undefined): string {
  return COLOR_BY_KEY.get(key ?? "") ?? COLOR_BY_KEY.get(DEFAULT_COLOR)!;
}

export function isHabitColor(value: string): value is HabitColorKey {
  return COLOR_BY_KEY.has(value);
}

/** Quick-pick emoji for the habit form. Any typed emoji is accepted too. */
export const EMOJI_PRESETS = [
  "✅", "🏃", "💧", "📚", "🧘", "💪", "🥗", "😴",
  "🎸", "✍️", "🧹", "💊", "🚭", "🦷", "🌱", "☀️",
] as const;

export const DEFAULT_ICON = "✅";

/** Weeks of history rendered in the heatmap. */
export const HEATMAP_WEEKS = 16;
