/**
 * Works out the current chore cycle
 */


type ResetEvery = "weekly" | "biweekly" | "monthly" | "custom";
type ChoreLike = { id: string; name: string; difficulty: number; assigneeId: string; completed: boolean; frequency: string };

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_MS = 1000 * 60 * 60 * 24;

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function mondayOf(date: Date) {
  const day = startOfDay(date);
  const offset = (day.getDay() + 6) % 7; // mon = 0 … sun = 6
  return addDays(day, -offset);
}

const shortDate = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`;
const longDate = (date: Date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase();

export function currentCycle(resetEvery: ResetEvery, customDays = 7, lastReset?: string | number | Date | null, today = new Date()) {
  const now = startOfDay(today);
  const parsed = lastReset ? new Date(lastReset) : null;
  let start = parsed && !Number.isNaN(parsed.getTime()) ? startOfDay(parsed) : mondayOf(now);
  if (start > now) start = mondayOf(now);
  if (resetEvery === "weekly" || resetEvery === "biweekly") start = mondayOf(start);

  const next = (from: Date) => {
    if (resetEvery === "monthly") return new Date(from.getFullYear(), from.getMonth() + 1, from.getDate());
    const length = resetEvery === "biweekly" ? 14 : resetEvery === "custom" ? Math.max(1, customDays) : 7;
    return addDays(from, length);
  };

  let end = next(start);
  while (end <= now) {
    start = end;
    end = next(start);
  }
  const lastDay = addDays(end, -1);
  const cycleNumber = Math.floor((now.getTime() - start.getTime()) / DAY_MS / 7) + 1;
  return {
    start,
    end: lastDay,
    label: `${longDate(start)} – ${longDate(lastDay)}`,
    weekInCycle: cycleNumber,
  };
}
function daysFor(frequency: string, index: number) {
  const text = frequency.toLowerCase();
  if (text.includes("daily") || text.includes("every day")) return [0, 1, 2, 3, 4, 5, 6];
  const times = text.match(/(\d+)\s*[×x]/);
  if (times) {
    const count = Math.min(7, Number(times[1]));
    return Array.from({ length: count }, (_, i) => (Math.floor((i * 7) / count) + index) % 6);
  }
  return [index % 6];
}

export function buildWeek(chores: ChoreLike[], resetEvery: ResetEvery, customDays = 7, lastReset?: string | number | Date | null, today = new Date()) {
  const monday = mondayOf(today);
  const cycle = currentCycle(resetEvery, customDays, lastReset, today);
  const days = DAY_KEYS.map((key, i) => {
    const date = addDays(monday, i);
    return { key, date: shortDate(date), isToday: date.getTime() === startOfDay(today).getTime(), chips: [] as { id: string; label: string; tone: string }[] };
  });

  chores.forEach((chore, index) => {
    for (const day of daysFor(chore.frequency, index)) {
      days[day].chips.push({ id: chore.id, label: chore.name, tone: chore.completed ? "green" : "yellow" });
    }
  });

  const resetDay = Math.round((addDays(cycle.end, 1).getTime() - monday.getTime()) / DAY_MS);
  if (resetDay >= 0 && resetDay < 7) days[resetDay].chips.push({ id: "reset", label: "reset!", tone: "pink" });

  return { days, cycle };
}