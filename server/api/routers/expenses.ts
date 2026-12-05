/**
 * tRPC APIs for the expense tracker: add an expense, change its due date or
 * status, and mark each roommate's share as paid or unpaid.
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { expenseSharesTable, expensesTable } from "../../db/schema";
import { ExpensePatch, NewExpense, SharesInput } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { requireHouseholdId } from "./helpers";

// Ensure an expense belongs to the user's household.
async function requireExpense(expenseId: string, householdId: number) {
  const expense = await db.query.expensesTable.findFirst({ where: { id: Number(expenseId), householdId } });
  if (!expense) throw new TRPCError({ code: "NOT_FOUND", message: "expense not found" });
  return expense;
}

// Add an expense, with an unpaid share for every roommate in the household.
const create = protectedProcedure.input(NewExpense).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const [expense] = await db
    .insert(expensesTable)
    .values({
      householdId,
      name: input.name,
      amount: input.amount.toFixed(2),
      dueDate: input.due,
      icon: input.icon,
    })
    .returning();

  const members = await db.query.profilesTable.findMany({ where: { householdId } });
  if (members.length) {
    await db
      .insert(expenseSharesTable)
      .values(members.map((member) => ({ expenseId: expense!.id, userId: member.id, paid: false })));
  }
  return String(expense!.id);
});

// Change an expense's due date and/or status.
const update = protectedProcedure.input(ExpensePatch).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const expense = await requireExpense(input.expenseId, householdId);
  const changes: { dueDate?: string; status?: string } = {};
  if (input.due) changes.dueDate = input.due;
  if (input.status) changes.status = input.status;
  if (Object.keys(changes).length === 0) return;
  await db.update(expensesTable).set(changes).where(eq(expensesTable.id, expense.id));
});

// Mark the signed-in roommate's own share(s) as paid or unpaid.
const setShares = protectedProcedure.input(SharesInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  for (const share of input.shares) {
    // Each roommate manages only their own payment status.
    if (share.profileId !== ctx.subject.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: "you can only mark your own share" });
    }
    const expense = await requireExpense(share.expenseId, householdId);
    const member = await db.query.profilesTable.findFirst({ where: { id: share.profileId, householdId } });
    if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "roommate not in this household" });
    await db
      .insert(expenseSharesTable)
      .values({ expenseId: expense.id, userId: member.id, paid: share.paid })
      .onConflictDoUpdate({
        target: [expenseSharesTable.expenseId, expenseSharesTable.userId],
        set: { paid: share.paid },
      });
  }
});

export const expensesApiRouter = createTRPCRouter({
  create,
  update,
  setShares,
});
