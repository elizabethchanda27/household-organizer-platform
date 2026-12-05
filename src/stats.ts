/**
 * Stats for the chore tracker and Roommate Wrapped, computed from the real
 * chore history (every assignment, this cycle and earlier ones).
 */

import type { AgreedSwap, HistoryEntry, InventoryItem, Roommate, Slice, SwapRequest, TrackerMonth, TrackerPerson } from "./types";
import { addDays, thisMonth, todayIso } from "./utils";

const PALETTE = ["#8ec5f6", "#f7b4cf", "#ffe08a", "#b7e38d", "#c9b6ef", "#ffd0b5", "#a7e0d8"];

// "2026-12" for this month, "2026-11" for last month.
export function monthKey(which: "this month" | "last month") {
  const current = thisMonth();
  if (which === "this month") return current;
  const [y, m] = current.split("-").map(Number) as [number, number];
  const date = new Date(y, m - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// Local YYYY-MM-DD of an ISO timestamp.
function localDay(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Assignments that belong to a month: made that month (or, if completed, completed that month).
function inMonth(history: HistoryEntry[], month: string) {
  return history.filter((h) => (h.completedAt ? localDay(h.completedAt) : localDay(h.createdAt)).startsWith(month));
}

// Turn counts into pie/bar slices with percentages that add up to 100.
function slicesFrom(counts: Map<string, number>): Slice[] {
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  if (!total) return [];
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  let used = 0;
  return sorted.map(([label, count], index) => {
    const pct = index === sorted.length - 1 ? 100 - used : Math.round((count / total) * 100);
    used += pct;
    return { label, pct, count, color: PALETTE[index % PALETTE.length]! };
  });
}

function countBy<T>(items: T[], key: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
}

// Does this assignment count for this roommate? (collaborative chores count for everyone)
const belongsTo = (h: HistoryEntry, id: string) => h.userId === id || h.userId === null;

// Points for a finished chore (collaborative chores are split evenly).
const pointsFor = (h: HistoryEntry, people: number) => (h.userId === null ? Math.round(h.score / Math.max(people, 1)) : h.score);

function swapCount(swaps: SwapRequest[], id: string) {
  return swaps.filter((s) => s.status === "approved" && (s.fromId === id || s.toId === id)).length;
}

export function buildTracker(
  history: HistoryEntry[],
  roommates: Roommate[],
  swaps: SwapRequest[],
  which: "this month" | "last month",
): TrackerMonth {
  const rows = inMonth(history, monthKey(which));
  const people: Record<string, TrackerPerson> = {};
  for (const mate of roommates) {
    const mine = rows.filter((h) => belongsTo(h, mate.id));
    const done = mine.filter((h) => h.completed);
    people[mate.id] = {
      pct: mine.length ? Math.round((done.length / mine.length) * 100) : 0,
      done: done.length,
      total: mine.length,
      score: done.reduce((sum, h) => sum + pointsFor(h, roommates.length), 0),
      switched: swapCount(swaps, mate.id),
      collab: done.filter((h) => h.userId === null).length,
      slices: slicesFrom(countBy(mine, (h) => h.category)),
    };
  }
  return {
    completed: rows.filter((h) => h.completed).length,
    inProgress: rows.filter((h) => !h.completed && h.current).length,
    missed: rows.filter((h) => !h.completed && !h.current).length,
    types: slicesFrom(countBy(rows, (h) => h.category)),
    people,
  };
}

// Days in a row (ending today, or yesterday if nothing is done yet today) with at least one finished chore.
function streak(history: HistoryEntry[]) {
  const days = new Set(history.filter((h) => h.completedAt).map((h) => localDay(h.completedAt!)));
  let day = todayIso();
  if (!days.has(day)) day = addDays(day, -1);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export function buildWrapped(
  history: HistoryEntry[],
  roommates: Roommate[],
  swaps: SwapRequest[],
  agreedSwaps: AgreedSwap[],
  inventory: InventoryItem[],
) {
  const month = thisMonth();
  const rows = inMonth(history, month);
  const done = rows.filter((h) => h.completed);
  const nameOf = (id: string) => roommates.find((r) => r.id === id)?.name ?? "—";

  // Per-roommate numbers.
  const stats = roommates.map((mate) => ({
    id: mate.id,
    done: done.filter((h) => belongsTo(h, mate.id)).length,
    swaps: swapCount(swaps, mate.id),
    collab: done.filter((h) => h.userId === null).length,
    quick: done.filter((h) => belongsTo(h, mate.id) && h.minutes <= 15).length,
  }));
  const top = (key: "done" | "swaps" | "collab" | "quick") =>
    stats.length ? stats.reduce((best, s) => (s[key] > best[key] ? s : best)) : { id: "", done: 0, swaps: 0, collab: 0, quick: 0 };

  // Most swapped chore (each approved swap moves two chores).
  const swapped = countBy(agreedSwaps.flatMap((s) => [s.leftChore, s.rightChore]), (name) => name);
  const [swappedName, swappedTimes] = [...swapped.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["no swaps yet", 0];

  const mostDone = top("done");
  const mostSwaps = top("swaps");
  const mostCollab = top("collab");
  const mostQuick = top("quick");
  const days = streak(history);
  const restocked = inventory.filter((item) => item.lastRestocked !== "—").length;
  const score = done.reduce((sum, h) => sum + pointsFor(h, roommates.length), 0);

  const difficulty = countBy(done, (h) => (h.difficulty <= 1 ? "easy" : h.difficulty === 2 ? "medium" : "hard"));
  const time = countBy(done, (h) => (h.minutes < 15 ? "< 15 min" : h.minutes <= 30 ? "15–30 min" : "> 30 min"));
  const [y, m] = month.split("-").map(Number) as [number, number];
  const monthName = new Date(y, m - 1, 1).toLocaleString("en-US", { month: "short" }).toLowerCase();
  const stickersTotal = 12;

  return {
    volume: `vol. ${String(m).padStart(2, "0")}`,
    range: `${monthName} 01 – ${monthName} ${String(new Date(y, m, 0).getDate()).padStart(2, "0")}, ${y}`,
    monthLabel: `${monthName} ${y}`,
    score,
    streak: days,
    choresTogether: done.length,
    mostChores: { id: mostDone.done ? nameOf(mostDone.id) : "nobody yet", count: mostDone.done },
    swappedChore: { name: swappedName, count: swappedTimes },
    awards: [
      { id: mostDone.id, title: "the clean freak", blurb: `${mostDone.done} chores finished` },
      { id: mostSwaps.id, title: "the chore swapper", blurb: `${mostSwaps.swaps} swaps` },
      { id: mostCollab.id, title: "the team player", blurb: `${mostCollab.collab} group chores` },
    ].filter((award) => award.id),
    mobileAwards: [
      { id: nameOf(mostDone.id), kicker: "chore champion", detail: `${mostDone.done} chores completed` },
      { id: nameOf(mostSwaps.id), kicker: "swap star", detail: `${mostSwaps.swaps} chore swaps` },
      { id: nameOf(mostCollab.id), kicker: "collab hero", detail: `${mostCollab.collab} group chores` },
      { id: nameOf(mostQuick.id), kicker: "speed cleaner", detail: `${mostQuick.quick} quick chores` },
    ],
    breakdown: slicesFrom(countBy(done, (h) => h.category)),
    difficulty: slicesFrom(difficulty),
    time: slicesFrom(time),
    highlights: [
      `completed ${done.length} chore${done.length === 1 ? "" : "s"} together!`,
      `kept a ${days}-day completion streak!`,
      `restocked ${restocked} shared item${restocked === 1 ? "" : "s"}!`,
    ],
    stickersEarned: Math.min(stickersTotal, Math.floor(done.length / 2)),
    stickersTotal,
  };
}
