/**
 * tRPC APIs for the schedule screens: vacation mode, schedule voting,
 * comments on the proposed schedule, and household notes.
 */

import { TRPCError } from "@trpc/server";
import { db } from "../../db/index";
import { commentsTable, notesTable, scheduleVotesTable, vacationsTable } from "../../db/schema";
import { TextInput, VacationInput, VoteInput } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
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
  vote,
  addComment,
  addNote,
});
