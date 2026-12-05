/**
 * tRPC APIs for chore switching with consent.
 * A request lists the roommates who must approve. When everyone has approved,
 * the two chores actually trade owners.
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { switchApprovalsTable, switchRequestsTable } from "../../db/schema";
import { NewSwitch, SwitchApproval, SwitchIdentity } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { assignChore } from "./chores";
import { requireChore, requireHouseholdId } from "./helpers";

async function requireSwitch(switchId: string, householdId: number) {
  const request = await db.query.switchRequestsTable.findFirst({
    where: { id: Number(switchId), householdId },
    with: { approvals: true },
  });
  if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "switch request not found" });
  return request;
}


// Create a new switch request.
const create = protectedProcedure.input(NewSwitch).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const give = await requireChore(input.giveChoreId, householdId);
  const take = await requireChore(input.takeChoreId, householdId);
  const [request] = await db
    .insert(switchRequestsTable)
    .values({
      householdId,
      requesterId: ctx.subject.id,
      recipientId: input.toId,
      giveChoreId: give.id,
      takeChoreId: take.id,
      message: input.message,
    })
    .returning();
  if (input.approverIds.length) {
    await db
      .insert(switchApprovalsTable)
      .values(input.approverIds.map((userId) => ({ switchId: request!.id, userId, approved: false })));
  }
  return String(request!.id);
});

const setApproval = protectedProcedure.input(SwitchApproval).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const request = await requireSwitch(input.switchId, householdId);
  if (request.status !== "pending") return;

  await db
    .insert(switchApprovalsTable)
    .values({ switchId: request.id, userId: input.profileId, approved: input.approved })
    .onConflictDoUpdate({ target: [switchApprovalsTable.switchId, switchApprovalsTable.userId], set: { approved: input.approved } });

  const approvals = await db.query.switchApprovalsTable.findMany({ where: { switchId: request.id } });
  if (approvals.length > 0 && approvals.every((a) => a.approved)) {
    // If everyone has approved, swap the chores and mark the request as approved.
    await assignChore(request.giveChoreId, request.recipientId);
    await assignChore(request.takeChoreId, request.requesterId);
    await db.update(switchRequestsTable).set({ status: "approved" }).where(eq(switchRequestsTable.id, request.id));
  }
});

const decline = protectedProcedure.input(SwitchIdentity).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const request = await requireSwitch(input.switchId, householdId);
  await db.update(switchRequestsTable).set({ status: "declined" }).where(eq(switchRequestsTable.id, request.id));
});

export const switchesApiRouter = createTRPCRouter({
  create,
  setApproval,
  decline,
});