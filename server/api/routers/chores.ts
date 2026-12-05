/** tRPC APIs for chores: add a chore, check it off, change who does it. */

import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { assignmentsTable, choresTable } from "../../db/schema";
import { ChoreAssignee, ChoreDone, NewChore } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { latestAssignment, requireChore, requireHouseholdId } from "./helpers";

const create = protectedProcedure.input(NewChore).mutation(async ({ ctx, input }) => {
    const householdId = await requireHouseholdId(ctx.subject.id);
    const [chore] = await db
        .insert(choresTable)
        .values({ 
            householdId, 
            choreName: input.name, 
            difficulty: input.difficulty,
            minutes: input.minutes,
            score: input.score,
            category: input.category,
            frequency: input.frequency,
            onHome: input.onHome,
            choreType: input.type,
        }).returning();
    await db.insert(assignmentsTable).values({ 
        choreId: chore!.id, 
        userId: input.assigneeId === "collaborative" ? null : input.assigneeId,
        status: false, 
    });
});

const setDone = protectedProcedure.input(ChoreDone).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const chore = await requireChore(input.choreId, householdId);
  const current = await latestAssignment(chore.id);
  if (!current) return;
  await db
    .update(assignmentsTable)
    .set({ status: input.completed, completedAt: input.completed ? new Date() : null })
    .where(eq(assignmentsTable.id, current.id));
});

export async function assignChore(choreId: number, assigneeId: string) {
  const collaborative = assigneeId === "collaborative";
  const current = await latestAssignment(choreId);
  if (current) {
    await db
      .update(assignmentsTable)
      .set({ userId: collaborative ? null : assigneeId })
      .where(eq(assignmentsTable.id, current.id));
  }
  await db
    .update(choresTable)
    .set({ choreType: collaborative ? "collaborative" : "individual" })
    .where(eq(choresTable.id, choreId));
}

const setAssignee = protectedProcedure.input(ChoreAssignee).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const chore = await requireChore(input.choreId, householdId);
  await assignChore(chore.id, input.assigneeId);
});

export const choresApiRouter = createTRPCRouter({
  create,
  setDone,
  setAssignee,
});

