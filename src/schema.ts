import type { ResetEvery, SchemaDb, Theme } from "./types";

/** Paths from the household API. The app keeps these records locally until that server is connected. */
export const API_BASE = "/api";

export const API_ROUTES = {
  login: "POST /auth/login",
  user: "GET /users/{id}",
  theme: "PATCH /users/me",
  join: "PATCH /users/me",
  createHousehold: "POST /households",
  households: "GET /households",
  members: "GET /households/{id}/members",
  createChore: "POST /households/{id}/chores",
  chores: "GET /households/{id}/chores",
  deleteChore: "DELETE /chores/{id}",
  cycles: "GET /households/{id}/cycles",
  createCycle: "POST /households/{id}/cycles",
  assignments: "GET /cycles/{id}/assignments",
  vote: "POST /cycles/{id}/votes",
  votes: "GET /cycles/{id}/votes",
  createSwitch: "POST /households/{id}/switch-requests",
  switches: "GET /households/{id}/switch-requests",
  updateSwitch: "PATCH /switch-requests/{id}",
  complete: "PATCH /assignments/{id}",
  createVacation: "POST /households/{id}/vacations",
  vacations: "GET /households/{id}/vacations",
  cancelVacation: "DELETE /vacations/{id}",
} as const;

const HOUSEHOLD_ID = 1;
const CYCLE_ID = 1;
const CYCLE_START = "2026-01-20";

export interface SchemaSource {
  theme: Theme;
  householdName: string;
  currentUserId: string;
  resetEvery: ResetEvery;
  customDays: number;
  roommates: { id: string; name: string }[];
  chores: {
    id: string;
    name: string;
    difficulty: number;
    assigneeId: string;
    completed: boolean;
    category: string;
    frequency: string;
  }[];
  swaps: { id: string; fromId: string; toId: string; giveChoreId: string; takeChoreId: string; status: string }[];
  votes: { roommateId: string; choice: string; comment?: string }[];
  yourVote: "approve" | "changes" | null;
  voteComment: string;
  vacations: Record<string, { enabled: boolean; from: string; to: string } | undefined>;
}

function cycleEnd(every: ResetEvery, customDays: number) {
  const span = every === "weekly" ? 6 : every === "biweekly" ? 13 : every === "monthly" ? 29 : Math.max(customDays, 1) - 1;
  const date = new Date(`${CYCLE_START}T00:00:00`);
  date.setDate(date.getDate() + span);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function remember(map: Record<string, number>, localId: string, used: number[]) {
  const existing = map[localId];
  if (existing) return existing;
  const id = used.reduce((max, value) => Math.max(max, value), 0) + 1;
  map[localId] = id;
  used.push(id);
  return id;
}

/** Rebuild the API records from the screen state without changing what the screen shows. */
export function mirrorSchema(previous: SchemaDb | undefined, source: SchemaSource): SchemaDb {
  const keys = {
    user: { ...(previous?.keys.user ?? {}) },
    chore: { ...(previous?.keys.chore ?? {}) },
    assignment: { ...(previous?.keys.assignment ?? {}) },
    vote: { ...(previous?.keys.vote ?? {}) },
    switch: { ...(previous?.keys.switch ?? {}) },
    vacation: { ...(previous?.keys.vacation ?? {}) },
  };
  const used = {
    user: Object.values(keys.user),
    chore: Object.values(keys.chore),
    assignment: Object.values(keys.assignment),
    vote: Object.values(keys.vote),
    switch: Object.values(keys.switch),
    vacation: Object.values(keys.vacation),
  };

  const userId = (localId: string) => remember(keys.user, localId, used.user);
  const me = source.roommates.find((roommate) => roommate.id === source.currentUserId) ?? source.roommates[0];
  const users = source.roommates.map((roommate) => ({
    id: userId(roommate.id),
    user_name: roommate.name,
    email: `${roommate.name.replace(/\s+/g, "").toLowerCase()}@unc.edu`,
    ...(roommate.id === me?.id ? { theme: source.theme } : {}),
  }));
  const keepUsers = new Set(source.roommates.map((roommate) => roommate.id));
  for (const localId of Object.keys(keys.user)) if (!keepUsers.has(localId)) delete keys.user[localId];

  const chores = source.chores.map((chore) => ({
    id: remember(keys.chore, chore.id, used.chore),
    household_id: HOUSEHOLD_ID,
    chore_name: chore.name,
    description: `${chore.frequency} ${chore.category} chore`,
    difficulty: chore.difficulty,
  }));
  const keepChores = new Set(source.chores.map((chore) => chore.id));
  for (const localId of Object.keys(keys.chore)) if (!keepChores.has(localId)) delete keys.chore[localId];

  const assignments = source.chores.map((chore) => ({
    id: remember(keys.assignment, chore.id, used.assignment),
    user_id: keys.user[chore.assigneeId] ?? userId(me?.id ?? source.currentUserId),
    chore_id: keys.chore[chore.id],
    cycle_id: CYCLE_ID,
    status: chore.completed,
  }));
  for (const localId of Object.keys(keys.assignment)) if (!keepChores.has(localId)) delete keys.assignment[localId];

  const votes = source.roommates.flatMap((roommate) => {
    const posted = source.votes.find((vote) => vote.roommateId === roommate.id);
    const choice = roommate.id === source.currentUserId && source.yourVote ? source.yourVote : posted?.choice;
    if (choice !== "approve" && choice !== "changes") return [];
    const comment = roommate.id === source.currentUserId ? source.voteComment : posted?.comment;
    return [{
      id: remember(keys.vote, roommate.id, used.vote),
      cycle_id: CYCLE_ID,
      user_id: keys.user[roommate.id],
      approve: choice === "approve",
      comment: comment?.trim() ? comment.trim() : null,
    }];
  });
  const voted = new Set(votes.map((vote) => vote.user_id));
  for (const [localId, id] of Object.entries(keys.vote)) {
    if (!voted.has(id)) delete keys.vote[localId];
  }

  const openSwitches = source.swaps.filter((swap) => swap.status === "pending" || swap.status === "approved");
  const switches = openSwitches.flatMap((swap) => {
    const requesterAssignment = keys.assignment[swap.giveChoreId];
    const targetAssignment = keys.assignment[swap.takeChoreId];
    const requester = keys.user[swap.fromId];
    const recipient = keys.user[swap.toId];
    if (!requesterAssignment || !targetAssignment || !requester || !recipient) return [];
    return [{
      id: remember(keys.switch, swap.id, used.switch),
      requester_id: requester,
      recipient_id: recipient,
      requester_assignment_id: requesterAssignment,
      target_assignment_id: targetAssignment,
      status: swap.status === "approved" ? "accepted" as const : "pending" as const,
    }];
  });
  const keepSwitches = new Set(openSwitches.map((swap) => swap.id));
  for (const localId of Object.keys(keys.switch)) if (!keepSwitches.has(localId)) delete keys.switch[localId];

  const away = source.roommates.filter((roommate) => source.vacations[roommate.id]?.enabled);
  const vacations = away.flatMap((roommate) => {
    const trip = source.vacations[roommate.id];
    if (!trip) return [];
    return [{
      id: remember(keys.vacation, roommate.id, used.vacation),
      household_id: HOUSEHOLD_ID,
      user_id: keys.user[roommate.id],
      start_date: trip.from,
      end_date: trip.to,
    }];
  });
  const keepTrips = new Set(away.map((roommate) => roommate.id));
  for (const localId of Object.keys(keys.vacation)) if (!keepTrips.has(localId)) delete keys.vacation[localId];

  return {
    meId: keys.user[me?.id ?? source.currentUserId] ?? 1,
    household: { id: HOUSEHOLD_ID, name: source.householdName, size: source.roommates.length },
    users,
    memberships: users.map((user) => ({ id: user.id, household_id: HOUSEHOLD_ID, user_id: user.id })),
    chores,
    cycles: [{ id: CYCLE_ID, household_id: HOUSEHOLD_ID, start_date: CYCLE_START, end_date: cycleEnd(source.resetEvery, source.customDays) }],
    assignments,
    votes,
    scheduleStatus: "proposed",
    switches,
    vacations,
    keys,
  };
}
