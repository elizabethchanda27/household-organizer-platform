/**
 * tRPC APIs for the household as a whole.
 *
 * `load` reads everything for the signed-in user's household in one relational query
 * and turns the rows into exactly the shapes the screens already use (src/types.ts),
 * so the UI code doesn't have to change.
 */

import { eq } from "drizzle-orm";
import { db } from "../../db/index";
import { householdsTable } from "../../db/schema";
import { HouseholdPatch } from "../../models/inputs";
import type {
  AgreedSwap,
  AppState,
  Chore,
  Expense,
  ExpenseStatus,
  HistoryEntry,
  InventoryItem,
  Roommate,
  ScheduleVote,
  SwapRequest,
  Vacation,
} from "../../../src/types";
import { parseBoard } from "../../../src/stickerCatalog";
import { choreMeta, prettyDate } from "../../../src/utils";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { rotateChores } from "./cycles";
import { requireHouseholdId } from "./helpers";

// The parts of the app's state that come from the database.
export type HouseData = Pick<
  AppState,
  | "theme" | "householdName" | "roommates" | "chores" | "expenses" | "inventory" | "swaps" | "agreedSwaps"
  | "votes" | "yourVote" | "comments" | "notes" | "resetEvery" | "customDays" | "vacations" | "scheduleFinalized" | "roles"
  | "lastReset" | "history" | "stickers" | "placed" | "hiddenDecor"
> & { inviteCode: string };

const COLORS = ["blue", "pink", "yellow", "green", "purple", "peach"];
const ACCESSORIES = ["flower", "bow", "book", "laptop", "none"];

function defaultVacation(): Vacation {
  const today = new Date();
  const later = new Date(today);
  later.setDate(today.getDate() + 4);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { enabled: false, from: iso(today), to: iso(later), preference: "auto", note: "", coverIds: [] };
}

function stamp(when: Date) {
  return when
    .toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    .toLowerCase();
}

const load = protectedProcedure.query(async ({ ctx }): Promise<HouseData> => {
  const meId = ctx.subject.id;
  const householdId = await requireHouseholdId(meId);

  // If the chore cycle is over, rotate chores before reading anything.
  await rotateChores(householdId, { force: false });

  const house = await db.query.householdsTable.findFirst({
    where: { id: householdId },
    with: {
      members: { orderBy: { userName: "asc" } },
      chores: { orderBy: { id: "asc" }, with: { assignments: { orderBy: { id: "asc" } } } },
      expenses: { orderBy: { dueDate: "asc" }, with: { shares: true } },
      supplies: { orderBy: { id: "desc" } },
      switchRequests: { orderBy: { createdAt: "desc" }, with: { approvals: { orderBy: { id: "asc" } } } },
      vacations: true,
      votes: true,
      comments: { orderBy: { createdAt: "asc" } },
      notes: { orderBy: { id: "asc" } },
    },
  });
  if (!house) throw new Error("household not found");

  let roommates: Roommate[] = house.members.map((p, index) => ({
    id: p.id,
    name: p.userName,
    points: 0,
    duties: p.duties,
    color: COLORS[index % COLORS.length] as Roommate["color"],
    accessory: (p.accessory || ACCESSORIES[index % ACCESSORIES.length]) as Roommate["accessory"],
    isYou: p.id === meId,
  }));
  roommates = [...roommates.filter((r) => r.isYou), ...roommates.filter((r) => !r.isYou)];
  const nameOf = (id: string | null) => house.members.find((p) => p.id === id)?.userName ?? "—";

  // Chores: the latest assignment decides who does it and whether it's done.
  const chores: Chore[] = house.chores.map((c) => {
    const latest = c.assignments[c.assignments.length - 1];
    const assigneeId = latest?.userId ?? "collaborative";
    return {
      id: String(c.id),
      name: c.choreName,
      difficulty: Math.min(3, Math.max(1, c.difficulty)) as Chore["difficulty"],
      minutes: c.minutes,
      score: c.score,
      type: assigneeId === "collaborative" ? "collaborative" : "individual",
      category: c.category as Chore["category"],
      assigneeId,
      frequency: c.frequency,
      completed: Boolean(latest?.status),
      onHome: c.onHome,
    };
  });

  // Every assignment ever made (oldest first) is the history for the tracker and Wrapped.
  const history: HistoryEntry[] = house.chores.flatMap((c) =>
    c.assignments.map((a, index) => ({
      choreId: String(c.id),
      choreName: c.choreName,
      userId: a.userId,
      category: c.category,
      difficulty: c.difficulty,
      minutes: c.minutes,
      score: c.score,
      completed: Boolean(a.status),
      completedAt: a.completedAt ? a.completedAt.toISOString() : null,
      createdAt: a.createdAt.toISOString(),
      current: index === c.assignments.length - 1,
    })),
  );

  // Points = score of every finished chore (collaborative chores are split evenly).
  roommates = roommates.map((r) => ({
    ...r,
    points: chores
      .filter((c) => c.completed)
      .reduce((sum, c) => {
        if (c.assigneeId === "collaborative") return sum + Math.round(c.score / Math.max(roommates.length, 1));
        return c.assigneeId === r.id ? sum + c.score : sum;
      }, 0),
  }));

  const expenses: Expense[] = house.expenses.map((e) => {
    const sharesPaid: Record<string, boolean> = {};
    for (const r of roommates) sharesPaid[r.id] = false;
    for (const s of e.shares) sharesPaid[s.userId] = s.paid;
    const baseStatus = e.status as ExpenseStatus;
    const everyonePaid = roommates.length > 0 && roommates.every((r) => sharesPaid[r.id]);
    return {
      id: String(e.id),
      name: e.name,
      amount: Number(e.amount),
      split: `${roommates.length}-way`,
      due: e.dueDate,
      status: everyonePaid ? "paid" : baseStatus === "paid" ? "pending" : baseStatus,
      baseStatus,
      month: e.dueDate.slice(0, 7),
      icon: e.icon as Expense["icon"],
      sharesPaid,
    };
  });

  const inventory: InventoryItem[] = house.supplies.map((s) => ({
    id: String(s.id),
    name: s.name,
    stockLabel: s.stockLabel,
    level: s.level,
    status: s.status as InventoryItem["status"],
    lastRestocked: s.lastRestocked ? prettyDate(s.lastRestocked) : "—",
    restockedBy: nameOf(s.restockedBy),
    requested: s.requested,
  }));

  const choreById = (id: number) => chores.find((c) => c.id === String(id));
  const swaps: SwapRequest[] = house.switchRequests.map((s) => {
    const give = choreById(s.giveChoreId);
    const take = choreById(s.takeChoreId);
    return {
      id: String(s.id),
      fromId: s.requesterId,
      toId: s.recipientId,
      giveChoreId: String(s.giveChoreId),
      giveName: give?.name ?? "chore",
      giveMeta: give ? choreMeta(give) : "",
      takeChoreId: String(s.takeChoreId),
      takeName: take?.name ?? "chore",
      takeMeta: take ? choreMeta(take) : "",
      message: s.message,
      approvals: s.approvals.map((a) => ({
        roommateId: a.userId,
        status: a.approved ? ("approved" as const) : ("pending" as const),
      })),
      status: s.status as SwapRequest["status"],
    };
  });
  const agreedSwaps: AgreedSwap[] = house.switchRequests
    .filter((s) => s.status === "approved")
    .map((s) => ({
      id: `agreed-${s.id}`,
      leftId: s.requesterId,
      rightId: s.recipientId,
      leftChore: choreById(s.giveChoreId)?.name ?? "chore",
      rightChore: choreById(s.takeChoreId)?.name ?? "chore",
      when: prettyDate(s.createdAt.toISOString().slice(0, 10)),
    }));

  const vacations: Record<string, Vacation> = {};
  for (const r of roommates) vacations[r.id] = defaultVacation();
  for (const v of house.vacations) {
    vacations[v.userId] = {
      enabled: v.enabled,
      from: v.startDate,
      to: v.endDate,
      preference: v.preference as Vacation["preference"],
      note: v.note,
      coverIds: v.coverIds ?? [],
    };
  }

  const votes: ScheduleVote[] = roommates.map((r) => {
    const row = house.votes.find((v) => v.userId === r.id);
    return row
      ? { roommateId: r.id, choice: row.choice as ScheduleVote["choice"], comment: row.comment ?? undefined }
      : { roommateId: r.id, choice: "pending" };
  });
  const mine = house.votes.find((v) => v.userId === meId);
  const me = house.members.find((p) => p.id === meId);

  const roles: Record<string, "admin" | "member"> = {};
  for (const p of house.members) roles[p.id] = p.role === "admin" ? "admin" : "member";
  const board = parseBoard(me?.stickers);

  return {
    theme: me?.theme === "dark" ? "dark" : "light",
    householdName: house.name,
    inviteCode: house.inviteCode ?? "",
    roommates,
    chores,
    expenses,
    inventory,
    swaps,
    agreedSwaps,
    votes,
    yourVote: mine?.choice === "approve" || mine?.choice === "changes" ? mine.choice : null,
    comments: house.comments.map((c) => ({ id: String(c.id), roommateId: c.userId, text: c.body, time: stamp(c.createdAt) })),
    notes: house.notes.map((n) => ({ id: String(n.id), text: n.body })),
    resetEvery: house.resetEvery as HouseData["resetEvery"],
    customDays: house.customDays,
    lastReset: house.lastResetAt.toISOString(),
    history,
    vacations,
    scheduleFinalized: house.scheduleFinalized,
    roles,
    stickers: board.cabinet,
    placed: board.placed,
    hiddenDecor: board.hidden,
  };
});

// Update the household's name, reset schedule, and other settings.
const update = protectedProcedure.input(HouseholdPatch).mutation(async ({ ctx, input }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  await db.update(householdsTable).set(input).where(eq(householdsTable.id, householdId));
});

// Start the next chore cycle right now (rotate chores, uncheck them, reopen voting).
const startNewCycle = protectedProcedure.mutation(async ({ ctx }) => {
  const householdId = await requireHouseholdId(ctx.subject.id);
  await rotateChores(householdId, { force: true });
});

export const householdApiRouter = createTRPCRouter({
  load,
  update,
  startNewCycle,
});