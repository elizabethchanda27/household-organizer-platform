/**
 * Calendar sync. Google and Outlook open a filled-in event. Apple opens iCloud Calendar.
 * The file download stays as its own choice.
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

function dueDate(source: CalendarSource) {
  return addDays(nextResetDate(source.lastReset, source.resetEvery, source.customDays), -1);
}

function openItems(source: CalendarSource) {
  const chores = source.chores.filter(
    (chore) => !chore.completed && (chore.assigneeId === source.currentUserId || chore.assigneeId === "collaborative"),
  );
  const bills = source.expenses.filter((expense) => !expense.sharesPaid[source.currentUserId]);
  return { chores, bills };
}

function googleDay(date: string) {
  return date.replace(/-/g, "");
}

function eventDetails(source: CalendarSource) {
  const { chores, bills } = openItems(source);
  const details = [
    ...chores.map((chore) => `chore: ${chore.name} (${chore.minutes} min)`),
    ...bills.map((expense) => `bill: ${expense.name}`),
  ].join("\n");
  return { details, count: chores.length + bills.length };
}

function openTab(url: string) {
  return window.open(url, "_blank", "noopener,noreferrer");
}

export function googleCalendarUrl(title: string, date: string, details: string) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${googleDay(date)}/${googleDay(addDays(date, 1))}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function openGoogleCalendar(source: CalendarSource) {
  const due = dueDate(source);
  const { details, count } = eventDetails(source);
  if (count === 0) return 0;
  const opened = openTab(googleCalendarUrl(`${source.householdName} chores`, due, details));
  return opened ? count : -1;
}

export function openOutlookCalendar(source: CalendarSource) {
  const due = dueDate(source);
  const { details, count } = eventDetails(source);
  if (count === 0) return 0;
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: `${source.householdName} chores`,
    body: details,
    startdt: due,
    enddt: due,
    allday: "true",
  });
  const opened = openTab(`https://outlook.office.com/calendar/deeplink/compose?${params}`);
  return opened ? count : -1;
}

export function openAppleCalendar(source: CalendarSource) {
  const { count } = eventDetails(source);
  if (count === 0) return 0;
  const opened = openTab("https://www.icloud.com/calendar/");
  return opened ? count : -1;
}

export function buildCalendar(source: CalendarSource) {
  const due = dueDate(source);
  const { chores, bills } = openItems(source);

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
