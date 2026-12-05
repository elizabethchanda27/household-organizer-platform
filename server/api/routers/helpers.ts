/** Small helpers shared by the routers. */

import { TRPCError } from "@trpc/server";
import { db } from "../../db/index";


// Ensure the user is in a household, and return the household id.
export async function requireHouseholdId(profileId: string): Promise<number> {
  const profile = await db.query.profilesTable.findFirst({ where: { id: profileId } });
  if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "no profile for this user" });
  if (profile.householdId == null) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "not in a household" });
  return profile.householdId;
}

// Ensure a chore belongs to the user's household.
export async function requireChore(choreId: string, householdId: number) {
  const chore = await db.query.choresTable.findFirst({ where: { id: Number(choreId), householdId } });
  if (!chore) throw new TRPCError({ code: "NOT_FOUND", message: "chore not found" });
  return chore;
}

// The newest assignment row of a chore (older rows are history from past cycles).
export async function latestAssignment(choreId: number) {
  const rows = await db.query.assignmentsTable.findMany({ where: { choreId }, orderBy: { id: "desc" }, limit: 1 });
  return rows[0] ?? null;
}

// A short random invite code.
export function newInviteCode() {
  return Math.random().toString(36).slice(2, 8);
}