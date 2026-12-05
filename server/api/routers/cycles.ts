/**
 * Chore cycles: when a cycle ends, every individual chore moves to the next
 * roommate (skipping anyone on vacation) and starts unchecked.
 *
 * Old assignment rows are kept, so they become the history used by the
 * tracker and Roommate Wrapped.
 */

import { and, eq, lte } from "drizzle-orm";
import { db } from "../../db/index";
import { assignmentsTable, householdsTable, scheduleVotesTable } from "../../db/schema";

export function cycleDays(resetEvery: string, customDays: number) {
  if (resetEvery === "weekly") return 7;
  if (resetEvery === "biweekly") return 14;
  if (resetEvery === "monthly") return 30;
  return Math.max(1, customDays);
}

/**
 * Start a new cycle for a household.
 * With `force: false` it only happens if the current cycle is over, and the
 * conditional update makes sure two requests at once can't rotate twice.
 * Returns true if a new cycle was started.
 */
export async function rotateChores(householdId: number, { force }: { force: boolean }) {
  const house = await db.query.householdsTable.findFirst({ where: { id: householdId } });
  if (!house) return false;

  const now = new Date();
  if (force) {
    await db.update(householdsTable).set({ lastResetAt: now }).where(eq(householdsTable.id, householdId));
  } else {
    const cutoff = new Date(now.getTime() - cycleDays(house.resetEvery, house.customDays) * 24 * 60 * 60 * 1000);
    const claimed = await db
      .update(householdsTable)
      .set({ lastResetAt: now })
      .where(and(eq(householdsTable.id, householdId), lte(householdsTable.lastResetAt, cutoff)))
      .returning({ id: householdsTable.id });
    if (claimed.length === 0) return false;
  }

  const members = await db.query.profilesTable.findMany({ where: { householdId }, orderBy: { userName: "asc" } });
  const vacations = await db.query.vacationsTable.findMany({ where: { householdId } });
  const today = now.toISOString().slice(0, 10);
  const away = new Set(
    vacations.filter((v) => v.enabled && v.startDate <= today && today <= v.endDate).map((v) => v.userId),
  );

  // The next roommate in order after `userId` who isn't away.
  const nextMember = (userId: string) => {
    const start = members.findIndex((m) => m.id === userId);
    for (let step = 1; step <= members.length; step++) {
      const candidate = members[(start + step + members.length) % members.length]!;
      if (!away.has(candidate.id)) return candidate.id;
    }
    return userId; // everyone is away: keep the same person
  };

  const chores = await db.query.choresTable.findMany({
    where: { householdId },
    with: { assignments: { orderBy: { id: "desc" }, limit: 1 } },
  });
  const rows = chores.map((chore) => {
    const latest = chore.assignments[0];
    const userId = latest?.userId ? nextMember(latest.userId) : null; // collaborative chores stay shared
    return { choreId: chore.id, userId, cycleId: (latest?.cycleId ?? 0) + 1, status: false };
  });
  if (rows.length) await db.insert(assignmentsTable).values(rows);

  // A new schedule needs a new vote.
  await db.delete(scheduleVotesTable).where(eq(scheduleVotesTable.householdId, householdId));
  await db.update(householdsTable).set({ scheduleFinalized: false }).where(eq(householdsTable.id, householdId));
  return true;
}
