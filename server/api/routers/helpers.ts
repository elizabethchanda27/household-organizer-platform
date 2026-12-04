/** Small helpers shared by the routers. */

import { TRPCError } from "@trpc/server";
import { db } from "../../db/index";

/** The signed-in user's household id. Throws if they don't have one yet. */
export async function requireHouseholdId(profileId: string): Promise<number> {
  const profile = await db.query.profilesTable.findFirst({ where: { id: profileId } });
  if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "no profile for this user" });
  if (profile.householdId == null) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "not in a household" });
  return profile.householdId;
}

/** Make sure a chore belongs to the user's household (so nobody edits another house's chores). */
export async function requireChore(choreId: string, householdId: number) {
  const chore = await db.query.choresTable.findFirst({ where: { id: Number(choreId), householdId } });
  if (!chore) throw new TRPCError({ code: "NOT_FOUND", message: "chore not found" });
  return chore;
}

/** A short random invite code like "k3x9qa". */
export function newInviteCode() {
  return Math.random().toString(36).slice(2, 8);
}