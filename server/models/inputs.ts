/**
 * Zod validation models for the inputs of our tRPC API functions
 * (same idea as Oriole's `server/models/inputs.ts`).
 *
 * The screens use string ids, so ids arrive as strings and are turned into
 * numbers inside the procedures.
 */

import { z } from "zod";

export const NewUser = z.object({
  name: z.string().min(1),
  inviteCode: z.string().optional(),
});

export const ThemeInput = z.object({ theme: z.enum(["light", "dark"]) });
export const IconInput = z.object({ icon: z.string().min(1).max(80) });
export const StickersInput = z.object({
  stickers: z.array(z.string().min(1).max(80)).max(36),
  placed: z.array(z.object({
    n: z.number().int(),
    id: z.string().min(1).max(80),
    page: z.string().min(1).max(80),
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    s: z.number().min(40).max(220).optional(),
  })).max(24),
  hidden: z.array(z.string().min(1).max(40)).max(20),
});
export const RoleInput = z.object({ profileId: z.string(), role: z.enum(["admin", "member"]) });

export const HouseholdPatch = z.object({
  name: z.string().min(1).optional(),
  resetEvery: z.enum(["weekly", "biweekly", "monthly", "custom"]).optional(),
  customDays: z.number().int().min(1).optional(),
  scheduleFinalized: z.boolean().optional(),
});

export const NewChore = z.object({
  name: z.string().min(1),
  difficulty: z.number().int().min(1).max(3),
  minutes: z.number().int(),
  score: z.number().int(),
  type: z.enum(["individual", "collaborative"]),
  category: z.string(),
  frequency: z.string(),
  assigneeId: z.string(),
  onHome: z.boolean().optional(),
});
export const ChoreDone = z.object({ choreId: z.string(), completed: z.boolean() });
export const ChoreAssignee = z.object({ choreId: z.string(), assigneeId: z.string() });

export const NewExpense = z.object({
  name: z.string().min(1),
  amount: z.number().positive(),
  due: z.string(), 
  icon: z.string(),
});
export const ExpensePatch = z.object({
  expenseId: z.string(),
  due: z.string().optional(),
  status: z.enum(["paid", "due soon", "pending"]).optional(),
});
export const SharesInput = z.object({
  shares: z.array(z.object({ expenseId: z.string(), profileId: z.string(), paid: z.boolean() })),
});

export const NewSupply = z.object({
  name: z.string().min(1),
  stockLabel: z.string(),
  status: z.string(),
  level: z.number().int(),
});
export const SupplyRequested = z.object({ itemId: z.string(), requested: z.boolean() });
export const SupplyIdentity = z.object({ itemId: z.string() });

export const NewSwitch = z.object({
  toId: z.string(),
  giveChoreId: z.string(),
  takeChoreId: z.string(),
  message: z.string(),
  approverIds: z.array(z.string()),
});
export const SwitchApproval = z.object({ switchId: z.string(), profileId: z.string(), approved: z.boolean() });
export const SwitchIdentity = z.object({ switchId: z.string() });

export const VacationInput = z.object({
  profileId: z.string(),
  enabled: z.boolean(),
  from: z.string(),
  to: z.string(),
  preference: z.enum(["auto", "pause", "specific"]),
  note: z.string(),
  coverIds: z.array(z.string()),
});
export const VoteInput = z.object({ choice: z.enum(["approve", "changes"]), comment: z.string() });
export const TextInput = z.object({ text: z.string().min(1) })