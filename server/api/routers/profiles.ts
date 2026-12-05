/**
 * tRPC APIs for profiles (users): sign-up, the signed-in user's profile, theme and roles.
 */

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { householdsTable, profilesTable } from "../../db/schema";
import { NewUser, RoleInput, ThemeInput } from "../../models/inputs";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { newInviteCode, requireHouseholdId } from "./helpers";

// Creates the `profiles` row
// They either join the household with the invite code or start a new household.
const handleNewUser = protectedProcedure
  .input(NewUser)
  .mutation(async ({ ctx, input }) => {
    const { subject } = ctx;
    const code = input.inviteCode?.trim().toLowerCase();

    let householdId: number;
    let role = "member";
    if (code) {
      const house = await db.query.householdsTable.findFirst({ where: { inviteCode: code } });
      if (!house) throw new TRPCError({ code: "NOT_FOUND", message: "no household with that invite code" });
      householdId = house.id;
    } else {
      const [house] = await db
        .insert(householdsTable)
        .values({ name: `${input.name.trim()}'s house`, inviteCode: newInviteCode() })
        .returning();
      householdId = house!.id;
      role = "admin";
    }

    await db
      .insert(profilesTable)
      .values({ id: subject.id, userName: input.name.trim().toLowerCase(), theme: "light", householdId, role })
      .onConflictDoUpdate({ target: profilesTable.id, set: { householdId, role } });
  });

// Returns the signed-in user's profile, or null if they haven't signed up yet.
const getAuthedUserProfile = protectedProcedure.query(async ({ ctx }) => {
  const profile = await db.query.profilesTable.findFirst({ where: { id: ctx.subject.id } });
  return profile ?? null;
});

const setTheme = protectedProcedure.input(ThemeInput).mutation(async ({ ctx, input }) => {
  await db.update(profilesTable).set({ theme: input.theme }).where(eq(profilesTable.id, ctx.subject.id));
});

// Change a housemate's role (admin / member).
const setRole = protectedProcedure.input(RoleInput).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  const target = await db.query.profilesTable.findFirst({ where: { id: input.profileId, householdId } });
  if (!target) throw new TRPCError({ code: "NOT_FOUND" });
  await db.update(profilesTable).set({ role: input.role }).where(eq(profilesTable.id, input.profileId));
});

export const profilesApiRouter = createTRPCRouter({
  handleNewUser,
  getAuthedUserProfile,
  setTheme,
  setRole,
});