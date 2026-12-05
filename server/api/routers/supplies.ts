/**
 * tRPC APIs for the household inventory: add a supply and request a restock
 * (or take the request back).
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { suppliesTable } from "../../db/schema";
import { NewSupply, SupplyIdentity, SupplyRequested } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { requireHouseholdId } from "./helpers";

// Ensure a supply belongs to the user's household.
async function requireSupply(itemId: string, householdId: number) {
  const supply = await db.query.suppliesTable.findFirst({ where: { id: Number(itemId), householdId } });
  if (!supply) throw new TRPCError({ code: "NOT_FOUND", message: "supply not found" });
  return supply;
}

// Add a supply to the household inventory.
const create = protectedProcedure.input(NewSupply).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const [supply] = await db
    .insert(suppliesTable)
    .values({
      householdId,
      name: input.name,
      stockLabel: input.stockLabel,
      status: input.status,
      level: Math.min(100, Math.max(0, input.level)),
    })
    .returning();
  return String(supply!.id);
});

// Turn a restock request on or off.
const setRequested = protectedProcedure.input(SupplyRequested).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const supply = await requireSupply(input.itemId, householdId);
  await db.update(suppliesTable).set({ requested: input.requested }).where(eq(suppliesTable.id, supply.id));
});

// Someone bought more: the item is stocked again, and we record who restocked it and when.
const markRestocked = protectedProcedure.input(SupplyIdentity).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const supply = await requireSupply(input.itemId, householdId);
  await db
    .update(suppliesTable)
    .set({
      status: "ok",
      level: 100,
      requested: false,
      lastRestocked: new Date().toISOString().slice(0, 10),
      restockedBy: ctx.subject.id,
    })
    .where(eq(suppliesTable.id, supply.id));
});

export const suppliesApiRouter = createTRPCRouter({
  create,
  setRequested,
  markRestocked,
});
