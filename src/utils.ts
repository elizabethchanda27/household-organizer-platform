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

// Today's date as YYYY-MM-DD (local time, not UTC).
export function todayIso() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// The current month as YYYY-MM, e.g. "2026-12".
export function thisMonth() {
  return todayIso().slice(0, 7);
}

// Away right now: vacation mode on AND today falls inside the dates.
export function isAwayNow(trip: { enabled: boolean; from: string; to: string } | undefined) {
  if (!trip?.enabled) return false;
  const today = todayIso();
  return trip.from <= today && today <= trip.to;
}

// Badge text: "away · dec 5 – dec 8", "trip planned · dec 10 – dec 12", or "home".
export function presenceLabel(trip: { enabled: boolean; from: string; to: string } | undefined) {
  if (!trip?.enabled || trip.to < todayIso()) return "home";
  return `${isAwayNow(trip) ? "away" : "trip planned"} · ${prettyRange(trip.from, trip.to)}`;
}

export function prettyRange(from: string, to: string) {
  return `${prettyDate(from)} – ${prettyDate(to)}`;
}

export function cycleLength(every: ResetEvery, customDays: number) {
  if (every === "weekly") return 7;
  if (every === "biweekly") return 14;
  if (every === "monthly") return 30;
  return Math.max(1, customDays);
}

// Add days to a YYYY-MM-DD date.
export function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The local day (YYYY-MM-DD) the current cycle started.
export function cycleStart(lastReset: string) {
  const d = new Date(lastReset);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// The date the next chore cycle starts, e.g. "2026-12-11".
export function nextResetDate(lastReset: string, every: ResetEvery, customDays: number) {
  return addDays(cycleStart(lastReset), cycleLength(every, customDays));
}

// "dec 11, 2026"
export function nextResetLabel(lastReset: string, every: ResetEvery, customDays: number) {
  const next = nextResetDate(lastReset, every, customDays);
  return `${prettyDate(next)}, ${next.slice(0, 4)}`;
}

// "dec 4 – dec 10": the days of the current chore cycle.
export function cycleLabel(lastReset: string, every: ResetEvery, customDays: number) {
  return prettyRange(cycleStart(lastReset), addDays(nextResetDate(lastReset, every, customDays), -1));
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
