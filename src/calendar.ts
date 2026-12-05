/**
 * Calendar export: builds an .ics file (the format Google Calendar, Apple
 * Calendar and Outlook all import) with your open chores and your unpaid bills.
 */

import type { Chore, Expense, ResetEvery } from "./types";
import { addDays, nextResetDate } from "./utils";

interface CalendarSource {
  householdName: string;
  currentUserId: string;
  chores: Chore[];
  expenses: Expense[];
  lastReset: string;
  resetEvery: ResetEvery;
  customDays: number;
}

// Escape text the way the .ics format requires.
function text(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function allDayEvent(uid: string, date: string, summary: string, description: string) {
  const day = date.replace(/-/g, "");
  const next = addDays(date, 1).replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VEVENT",
    `UID:${uid}@roominate`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${text(summary)}`,
    `DESCRIPTION:${text(description)}`,
    "END:VEVENT",
  ].join("\r\n");
}

export function buildCalendar(source: CalendarSource) {
  // Chores are due the last day of the current cycle.
  const due = addDays(nextResetDate(source.lastReset, source.resetEvery, source.customDays), -1);
  const chores = source.chores.filter(
    (chore) => !chore.completed && (chore.assigneeId === source.currentUserId || chore.assigneeId === "collaborative"),
  );
  const bills = source.expenses.filter((expense) => !expense.sharesPaid[source.currentUserId]);

  const events = [
    ...chores.map((chore) =>
      allDayEvent(
        `chore-${chore.id}-${due}`,
        due,
        `🧹 ${chore.name}`,
        `${source.householdName}: ${chore.minutes} min, +${chore.score} pts${chore.assigneeId === "collaborative" ? " (shared chore)" : ""}`,
      ),
    ),
    ...bills.map((expense) =>
      allDayEvent(`bill-${expense.id}`, expense.due, `💸 ${expense.name} due`, `${source.householdName}: pay your share`),
    ),
  ];

  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Roominate//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
  return { ics, count: events.length };
}

// Build the file and make the browser download it. Returns how many events it has.
export function downloadCalendar(source: CalendarSource) {
  const { ics, count } = buildCalendar(source);
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "roominate.ics";
  link.click();
  URL.revokeObjectURL(url);
  return count;
}
