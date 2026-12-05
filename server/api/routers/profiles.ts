/**
 * tRPC APIs for profiles (users): sign-up, the signed-in user's profile, theme and roles.
 */

import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { boardText, decorIds } from "../../../src/stickerCatalog";
import { db } from "../../db/index";
import { householdsTable, profilesTable } from "../../db/schema";
import { IconInput, NewUser, RoleInput, StickersInput, ThemeInput } from "../../models/inputs";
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

// Dev runs this file from server/api/routers. The Vercel build bundles it to
// server/build/handler.js, so the same relative path would miss the pictures.
function assetDir(...parts: string[]): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(process.cwd(), "images", ...parts),
    join(here, "../../../images", ...parts),
    join(here, "../../images", ...parts),
  ];
  return candidates.find((dir) => existsSync(dir)) ?? candidates[0];
}

const iconsDir = assetDir("icons");

function offeredIcons(): Set<string> {
  return new Set(
    readdirSync(iconsDir)
      .filter((file) => file.endsWith(".png"))
      .map((file) => file.slice(0, -".png".length)),
  );
}

// Save the signed-in user's profile picture. "none" is the default bunny.
const setIcon = protectedProcedure.input(IconInput).mutation(async ({ ctx, input }) => {
  const icon = input.icon.trim();
  if (icon !== "none" && !offeredIcons().has(icon)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "unknown icon" });
  }
  await db.update(profilesTable).set({ accessory: icon }).where(eq(profilesTable.id, ctx.subject.id));
});

const imagesDir = assetDir();

// Pictures that live directly in images/. The icons folder is a subfolder, so it stays out.
function offeredStickers(): Set<string> {
  return new Set(
    readdirSync(imagesDir)
      .filter((file) => file.endsWith(".png"))
      .map((file) => file.slice(0, -".png".length)),
  );
}

const allowedDecor = new Set<string>(decorIds);

// Save the signed-in user's cabinet, placed stickers, and hidden decorations.
const setStickers = protectedProcedure.input(StickersInput).mutation(async ({ ctx, input }) => {
  const offered = offeredStickers();
  const known = (id: string) => !id.includes("..") && !/[\\/]/.test(id) && offered.has(id) && existsSync(join(imagesDir, `${id}.png`));
  const chosen = [...new Set(input.stickers.map((id) => id.trim()))];
  if (chosen.some((id) => !known(id)) || input.placed.some((sticker) => !known(sticker.id) || !sticker.page.startsWith("/"))) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "unknown sticker" });
  }
  if (input.hidden.some((id) => !allowedDecor.has(id))) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "unknown decoration" });
  }
  const stickers = boardText({
    cabinet: chosen,
    placed: input.placed.map((sticker) => ({ ...sticker, s: sticker.s ?? 72 })),
    hidden: input.hidden,
  });
  await db.update(profilesTable).set({ stickers }).where(eq(profilesTable.id, ctx.subject.id));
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
  setIcon,
  setStickers,
  setRole,
});