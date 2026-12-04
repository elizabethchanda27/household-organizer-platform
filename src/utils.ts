import type { Chore, ResetEvery, Roommate } from "./types";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function money(amount: number) {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function prettyDate(iso: string) {
  const parts = iso.split("-");
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return `${MONTHS[month - 1] ?? ""} ${day}`;
}

export function prettyRange(from: string, to: string) {
  return `${prettyDate(from)} – ${prettyDate(to)}`;
}

export function nextResetLabel(every: ResetEvery, customDays: number) {
  if (every === "weekly") return "jan 27, 2026";
  if (every === "biweekly") return "feb 3, 2026";
  if (every === "monthly") return "feb 20, 2026";
  return `in ${customDays} days`;
}

export function splitAmount(amount: number, count: number) {
  const safe = Math.max(1, count);
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / safe);
  const extra = cents - base * safe;
  return Array.from({ length: safe }, (_, index) => (base + (index === safe - 1 ? extra : 0)) / 100);
}

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function choreMeta(chore: Pick<Chore, "minutes" | "score">) {
  return `${chore.minutes} min, +${chore.score} pts`;
}

export function fairnessScore(chores: Chore[], roommates: Roommate[]) {
  const loads = roommates.map((roommate) =>
    chores.filter((chore) => chore.assigneeId === roommate.id).reduce((sum, chore) => sum + chore.score, 0),
  );
  const avg = loads.reduce((sum, value) => sum + value, 0) / (loads.length || 1);
  if (avg === 0) return 100;
  const deviation = loads.reduce((sum, value) => sum + Math.abs(value - avg), 0) / loads.length;
  return Math.max(72, Math.min(99, Math.round(100 - (deviation / avg) * 42)));
}

export function weekProgress(chores: Chore[]) {
  const total = chores.length;
  const done = chores.filter((chore) => chore.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, pct };
}
