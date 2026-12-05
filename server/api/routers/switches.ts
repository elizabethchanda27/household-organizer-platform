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
  // You can only give a chore you're doing, and take a chore you are not currently doing.
  const giveOwner = await db.query.assignmentsTable.findFirst({ where: { choreId: give.id }, orderBy: { id: "desc" } });
  const takeOwner = await db.query.assignmentsTable.findFirst({ where: { choreId: take.id }, orderBy: { id: "desc" } });
  if (giveOwner?.userId !== ctx.subject.id) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "you can only give a chore you're doing" });
  }
  if (!takeOwner?.userId || takeOwner.userId !== input.toId || input.toId === ctx.subject.id) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "you can only take a chore your roommate is doing" });
  }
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
    // Only the person getting the request can approve it
    await db
      .insert(switchApprovalsTable).values({ switchId: request!.id, userId: input.toId, approved: false });  
  return String(request!.id);
});

const setApproval = protectedProcedure.input(SwitchApproval).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const request = await requireSwitch(input.switchId, householdId);
  if (request.status !== "pending") return;
  // Throw error someone other than the recipient is trying to approve
  if (request.recipientId !== ctx.subject.id) throw new TRPCError({ code: "FORBIDDEN", message: "your housemate must approve this" });

  await db
    .insert(switchApprovalsTable)
    .values({ switchId: request.id, userId: input.profileId, approved: input.approved })
    .onConflictDoUpdate({ target: [switchApprovalsTable.switchId, switchApprovalsTable.userId], set: { approved: input.approved } });

  const approvals = await db.query.switchApprovalsTable.findMany({ where: { switchId: request.id } });
  if (approvals.length > 0 && approvals.every((a) => a.approved)) {
    // If the recipient has approved, swap the chores and mark the request as approved.
    await assignChore(request.giveChoreId, request.recipientId);
    await assignChore(request.takeChoreId, request.requesterId);
    await db.update(switchRequestsTable).set({ status: "approved" }).where(eq(switchRequestsTable.id, request.id));
  }
});

const decline = protectedProcedure.input(SwitchIdentity).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const request = await requireSwitch(input.switchId, householdId);
  if (ctx.subject.id !== request.requesterId && ctx.subject.id !== request.recipientId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "only the requester or recipient can decline this" });
  }
  await db.update(switchRequestsTable).set({ status: "declined" }).where(eq(switchRequestsTable.id, request.id));
});

export const switchesApiRouter = createTRPCRouter({
  create,
  setApproval,
  decline,
});