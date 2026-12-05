/**
 * tRPC APIs for the schedule screens: vacation mode, schedule voting,
 * comments on the proposed schedule, and household notes.
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { assignmentsTable, commentsTable, notesTable, scheduleVotesTable, vacationsTable } from "../../db/schema";
import { TextInput, VacationInput, VoteInput } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { cycleDays } from "./cycles";
import { requireHouseholdId } from "./helpers";

// Turn vacation mode on/off for a roommate in your household, with dates and who covers.
const setVacation = protectedProcedure.input(VacationInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const member = await db.query.profilesTable.findFirst({ where: { id: input.profileId, householdId } });
  if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "roommate not in this household" });
  if (input.to < input.from) throw new TRPCError({ code: "BAD_REQUEST", message: "vacation ends before it starts" });

  const values = {
    householdId,
    userId: member.id,
    enabled: input.enabled,
    startDate: input.from,
    endDate: input.to,
    preference: input.preference,
    note: input.note,
    coverIds: input.coverIds,
  };
  await db
    .insert(vacationsTable)
    .values(values)
    .onConflictDoUpdate({ target: vacationsTable.userId, set: values });
});

const pretty = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleString("en-US", { month: "short", day: "numeric" }).toLowerCase();

/**
 * Called when you press "save changes" on the vacation page.
 * If you're away during the current cycle, your unfinished chores are handed off:
 * - "auto": to the available roommates with the lightest load
 * - "specific": to the roommates you picked to cover you
 * - "pause": nobody takes them (and the next rotation skips you)
 * A comment tells the household what happened.
 */
const applyVacation = protectedProcedure.mutation(async ({ ctx }) => {
  const meId = ctx.subject.id;
  const householdId = await requireHouseholdId(meId);
  const house = await db.query.householdsTable.findFirst({ where: { id: householdId } });
  const me = await db.query.profilesTable.findFirst({ where: { id: meId } });
  const trip = await db.query.vacationsTable.findFirst({ where: { userId: meId } });
  if (!house || !me || !trip || !trip.enabled) return { moved: 0, message: "you're marked available" };

  // Only matters if the trip overlaps the cycle we're in now (later trips are handled by the rotation).
  const today = new Date().toISOString().slice(0, 10);
  const cycleEnd = new Date(house.lastResetAt.getTime() + cycleDays(house.resetEvery, house.customDays) * 864e5)
    .toISOString()
    .slice(0, 10);
  const dates = `${pretty(trip.startDate)} – ${pretty(trip.endDate)}`;
  const post = (body: string) => db.insert(commentsTable).values({ householdId, userId: meId, body });
  if (trip.endDate < today || trip.startDate >= cycleEnd) {
    return { moved: 0, message: "vacation saved — the next rotation will skip you" };
  }
  if (trip.preference === "pause") {
    await post(`🌴 ${me.userName} is away ${dates}. their chores are paused.`);
    return { moved: 0, message: "vacation saved — your chores are paused" };
  }

  // Who can cover: not me, in this household, and not away themselves.
  const members = await db.query.profilesTable.findMany({ where: { householdId }, orderBy: { userName: "asc" } });
  const trips = await db.query.vacationsTable.findMany({ where: { householdId } });
  const away = new Set(trips.filter((v) => v.enabled && v.startDate <= today && today <= v.endDate).map((v) => v.userId));
  const wanted = trip.preference === "specific" ? new Set(trip.coverIds ?? []) : null;
  const covers = members.filter((m) => m.id !== meId && !away.has(m.id) && (!wanted || wanted.has(m.id)));
  if (covers.length === 0) {
    return { moved: 0, message: trip.preference === "specific" ? "pick at least one roommate who isn't away" : "no roommates are available to cover" };
  }

  // Current cycle: the newest assignment of each chore.
  const chores = await db.query.choresTable.findMany({
    where: { householdId },
    with: { assignments: { orderBy: { id: "desc" }, limit: 1 } },
  });
  const current = chores.flatMap((chore) => (chore.assignments[0] ? [{ chore, assignment: chore.assignments[0] }] : []));
  const mine = current
    .filter(({ assignment }) => assignment.userId === meId && !assignment.status)
    .sort((a, b) => b.chore.score - a.chore.score);
  if (mine.length === 0) {
    return { moved: 0, message: "vacation saved — you had no open chores to hand off" };
  }

  // Fair split: each chore (biggest first) goes to whoever has the lightest open load.
  const load = new Map(covers.map((m) => [m.id, 0]));
  for (const { chore, assignment } of current) {
    if (assignment.userId && load.has(assignment.userId) && !assignment.status) {
      load.set(assignment.userId, load.get(assignment.userId)! + chore.score);
    }
  }
  const handoffs: string[] = [];
  for (const { chore, assignment } of mine) {
    const [takerId] = [...load.entries()].sort((a, b) => a[1] - b[1])[0]!;
    await db.update(assignmentsTable).set({ userId: takerId }).where(eq(assignmentsTable.id, assignment.id));
    load.set(takerId, load.get(takerId)! + chore.score);
    handoffs.push(`${chore.choreName} → ${members.find((m) => m.id === takerId)!.userName}`);
  }
  await post(`🌴 ${me.userName} is away ${dates}. covering: ${handoffs.join(", ")}.`);
  return { moved: mine.length, message: `vacation saved — ${mine.length} chore${mine.length === 1 ? "" : "s"} handed off` };
});

// Approve the proposed schedule or request changes. One vote per roommate; voting again replaces it.
const vote = protectedProcedure.input(VoteInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const comment = input.comment.trim() || null;
  await db
    .insert(scheduleVotesTable)
    .values({ householdId, userId: ctx.subject.id, choice: input.choice, comment })
    .onConflictDoUpdate({
      target: [scheduleVotesTable.householdId, scheduleVotesTable.userId],
      set: { choice: input.choice, comment },
    });
});

// Comment on the proposed schedule.
const addComment = protectedProcedure.input(TextInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  await db.insert(commentsTable).values({ householdId, userId: ctx.subject.id, body: input.text.trim() });
});

// Add a household note.
const addNote = protectedProcedure.input(TextInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  await db.insert(notesTable).values({ householdId, body: input.text.trim() });
});

export const scheduleApiRouter = createTRPCRouter({
  setVacation,
  applyVacation,
  vote,
  addComment,
  addNote,
});
