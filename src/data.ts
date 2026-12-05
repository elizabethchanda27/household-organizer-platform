import { mirrorSchema } from "./schema";
import type {
  AgreedSwap,
  AppState,
  Chore,
  Expense,
  HouseComment,
  InventoryItem,
  Note,
  Roommate,
  ScheduleVote,
  Slice,
  SwapRequest,
  TrackerMonth,
  Vacation,
} from "./types";

//Sample household. Screen data stays here, and a matching API record is kept beside it.
export const CURRENT_USER_ID = "alex";
export const DEMO_WEEK = "week 04 / jan 20 – jan 26";
export const STORAGE_KEY = "roominate-v1";

export const weekDays: { key: string; date: string; chips: { label: string; tone: string }[] }[] = [
  { key: "mon", date: "1/20", chips: [{ label: "dishes", tone: "yellow" }] },
  { key: "tue", date: "1/21", chips: [{ label: "trash", tone: "green" }, { label: "supplies", tone: "pink" }] },
  { key: "wed", date: "1/22", chips: [{ label: "bathroom", tone: "yellow" }] },
  { key: "thu", date: "1/23", chips: [{ label: "vacuum", tone: "green" }] },
  { key: "fri", date: "1/24", chips: [{ label: "laundry", tone: "yellow" }] },
  { key: "sat", date: "1/25", chips: [] },
  { key: "sun", date: "1/26", chips: [{ label: "reset!", tone: "pink" }] },
];

export const scheduleRows = [
  { id: "dishes", name: "wash the dishes", assigneeId: "jamie" },
  { id: "trash", name: "take out the trash", assigneeId: "alex" },
  { id: "bathroom", name: "clean the bathroom", assigneeId: "riley" },
  { id: "vacuum", name: "vacuum living room", assigneeId: "taylor" },
];

const cleaningSlices: Slice[] = [
  { label: "cleaning", pct: 40, color: "#8ec5f6" },
  { label: "maintenance", pct: 20, color: "#f7b4cf" },
  { label: "shared", pct: 20, color: "#ffe08a" },
  { label: "other", pct: 20, color: "#b7e38d" },
];

export const trackerByMonth: Record<"this month" | "last month", TrackerMonth> = {
  "this month": {
    completed: 24,
    inProgress: 6,
    missed: 2,
    types: [
      { label: "cleaning", pct: 40, color: "#8ec5f6" },
      { label: "maintenance", pct: 25, color: "#f7b4cf" },
      { label: "supplies", pct: 20, color: "#ffe08a" },
      { label: "other", pct: 15, color: "#b7e38d" },
    ],
    people: {
      alex: { pct: 88, done: 11, total: 12, score: 210, switched: 1, collab: 2, slices: cleaningSlices },
      jamie: { pct: 75, done: 9, total: 12, score: 160, switched: 2, collab: 4, slices: cleaningSlices },
      riley: {
        pct: 83,
        done: 10,
        total: 12,
        score: 190,
        switched: 2,
        collab: 3,
        slices: [
          { label: "cleaning", pct: 40, color: "#8ec5f6" },
          { label: "maintenance", pct: 20, color: "#f7b4cf" },
          { label: "shared", pct: 20, color: "#ffe08a" },
          { label: "other", pct: 20, color: "#c9b6ef" },
        ],
      },
      taylor: { pct: 71, done: 8, total: 12, score: 140, switched: 3, collab: 1, slices: cleaningSlices },
    },
  },
  "last month": {
    completed: 18,
    inProgress: 7,
    missed: 5,
    types: [
      { label: "cleaning", pct: 32, color: "#8ec5f6" },
      { label: "maintenance", pct: 28, color: "#f7b4cf" },
      { label: "supplies", pct: 22, color: "#ffe08a" },
      { label: "other", pct: 18, color: "#b7e38d" },
    ],
    people: {
      alex: { pct: 74, done: 8, total: 11, score: 150, switched: 2, collab: 1, slices: cleaningSlices },
      jamie: { pct: 69, done: 7, total: 11, score: 120, switched: 1, collab: 3, slices: cleaningSlices },
      riley: { pct: 64, done: 7, total: 11, score: 130, switched: 4, collab: 2, slices: cleaningSlices },
      taylor: { pct: 80, done: 9, total: 11, score: 170, switched: 0, collab: 2, slices: cleaningSlices },
    },
  },
};

export const wrappedPoster = {
  volume: "vol. 01",
  range: "jan 01 – jan 31, 2026",
  score: 1240,
  streak: 14,
  choresTogether: 56,
  mostChores: { id: "alex", count: 28 },
  swappedChore: { name: "take out trash", count: 5 },
  awards: [
    { id: "alex", title: "the clean freak", blurb: "most chores finished" },
    { id: "riley", title: "the chore swapper", blurb: "6 swaps this month" },
    { id: "jamie", title: "the last-minute legend", blurb: "slides in right on time" },
  ],
  mobileAwards: [
    { id: "alex", kicker: "chore champion", detail: "28 chores completed" },
    { id: "riley", kicker: "swap star", detail: "6 chore swaps" },
    { id: "jamie", kicker: "collab hero", detail: "3 group chores" },
    { id: "taylor", kicker: "consistency king", detail: "100% on-time" },
  ],
  breakdown: [
    { label: "cleaning", pct: 36, count: 20, color: "#8ec5f6" },
    { label: "laundry", pct: 23, count: 13, color: "#f7b4cf" },
    { label: "household upkeep", pct: 18, count: 10, color: "#ffe08a" },
    { label: "shared space", pct: 14, count: 8, color: "#b7e38d" },
    { label: "other", pct: 9, count: 5, color: "#c9b6ef" },
  ],
  difficulty: [
    { label: "easy", pct: 50, count: 28, color: "#ffe08a" },
    { label: "medium", pct: 32, count: 18, color: "#f7b4cf" },
    { label: "hard", pct: 18, count: 10, color: "#8ec5f6" },
  ],
  time: [
    { label: "< 15 min", pct: 62, color: "#8ec5f6" },
    { label: "15–30 min", pct: 26, color: "#f7b4cf" },
    { label: "> 30 min", pct: 12, color: "#ffe08a" },
  ],
  highlights: [
    "completed 56 chores together!",
    "kept a 14-day completion streak!",
    "restocked 5 shared items!",
  ],
  stickersEarned: 8,
  stickersTotal: 12,
};

const paid = { alex: true, jamie: true, riley: true, taylor: true };
const unpaid = { alex: false, jamie: false, riley: false, taylor: false };

function vacation(partial: Partial<Vacation> = {}): Vacation {
  return {
    enabled: false,
    from: "2026-01-22",
    to: "2026-01-26",
    preference: "auto",
    note: "",
    coverIds: [],
    ...partial,
  };
}

const roommates: Roommate[] = [
  { id: "alex", name: "alex", points: 120, duties: "dishes, laundry", color: "blue", accessory: "none", isYou: true },
  { id: "jamie", name: "jamie", points: 95, duties: "trash, floors", color: "yellow", accessory: "headphones" },
  { id: "riley", name: "riley", points: 110, duties: "bathroom, kitchen", color: "pink", accessory: "book" },
  { id: "taylor", name: "taylor", points: 88, duties: "supplies, fridge", color: "green", accessory: "sunglasses" },
];

const chores: Chore[] = [
  { id: "dishes", name: "wash the dishes", difficulty: 2, minutes: 15, score: 10, type: "individual", category: "kitchen", assigneeId: "jamie", frequency: "weekly", completed: true, onHome: true },
  { id: "trash", name: "take out the trash", difficulty: 1, minutes: 5, score: 5, type: "individual", category: "cleaning", assigneeId: "alex", frequency: "2× / week", completed: true, onHome: true },
  { id: "bathroom", name: "clean the bathroom", difficulty: 3, minutes: 30, score: 20, type: "individual", category: "cleaning", assigneeId: "riley", frequency: "weekly", completed: false, onHome: true },
  { id: "vacuum", name: "vacuum living room", difficulty: 2, minutes: 20, score: 15, type: "individual", category: "cleaning", assigneeId: "taylor", frequency: "weekly", completed: false, onHome: true },
  { id: "mop", name: "mop the floors", difficulty: 2, minutes: 30, score: 20, type: "collaborative", category: "cleaning", assigneeId: "collaborative", frequency: "biweekly", completed: true },
  { id: "laundry", name: "laundry (shared)", difficulty: 2, minutes: 30, score: 20, type: "collaborative", category: "laundry", assigneeId: "collaborative", frequency: "weekly", completed: true },
  { id: "restock", name: "restock essentials", difficulty: 1, minutes: 10, score: 5, type: "individual", category: "supplies", assigneeId: "alex", frequency: "weekly", completed: true },
  { id: "fridge", name: "clean the fridge", difficulty: 2, minutes: 20, score: 15, type: "individual", category: "kitchen", assigneeId: "jamie", frequency: "biweekly", completed: true },
];

const expenses: Expense[] = [
  { id: "rent", name: "rent", amount: 1200, split: "4-way", due: "2026-01-01", status: "paid", baseStatus: "due soon", month: "2026-01", icon: "rent", sharesPaid: { ...paid } },
  { id: "electric", name: "electric", amount: 86.4, split: "4-way", due: "2026-01-10", status: "due soon", baseStatus: "due soon", month: "2026-01", icon: "electric", sharesPaid: { ...unpaid } },
  { id: "wifi", name: "wifi", amount: 24.99, split: "4-way", due: "2026-01-15", status: "pending", baseStatus: "pending", month: "2026-01", icon: "wifi", sharesPaid: { ...unpaid } },
  { id: "water", name: "water", amount: 32.1, split: "4-way", due: "2026-01-15", status: "pending", baseStatus: "pending", month: "2026-01", icon: "water", sharesPaid: { ...unpaid } },
  { id: "groceries", name: "groceries", amount: 86.2, split: "4-way", due: "2025-12-18", status: "paid", baseStatus: "pending", month: "2025-12", icon: "groceries", sharesPaid: { ...paid } },
];

const inventory: InventoryItem[] = [
  { id: "soap", name: "dish soap", stockLabel: "1 left", level: 14, status: "need restock", lastRestocked: "jan 24", restockedBy: "riley", requested: false },
  { id: "tp", name: "toilet paper", stockLabel: "3 rolls", level: 36, status: "low stock", lastRestocked: "jan 28", restockedBy: "alex", requested: false },
  { id: "towels", name: "paper towels", stockLabel: "4 rolls", level: 74, status: "ok", lastRestocked: "jan 10", restockedBy: "jamie", requested: false },
  { id: "bags", name: "trash bags", stockLabel: "2 boxes", level: 32, status: "low stock", lastRestocked: "jan 24", restockedBy: "riley", requested: false },
  { id: "detergent", name: "laundry detergent", stockLabel: "1 left", level: 24, status: "low stock", lastRestocked: "jan 17", restockedBy: "taylor", requested: false },
];

const swaps: SwapRequest[] = [
  {
    id: "bath-mop",
    fromId: "riley",
    toId: "alex",
    giveChoreId: "bathroom",
    giveName: "clean the bathroom",
    giveMeta: "30 min, +20 pts",
    takeChoreId: "mop",
    takeName: "mop the floors",
    takeMeta: "30 min, +20 pts",
    message: "can we switch this week? i have a busy lab on thurs!",
    approvals: [
      { roommateId: "jamie", status: "approved" },
      { roommateId: "taylor", status: "pending" },
      { roommateId: "riley", status: "pending" },
    ],
    status: "pending",
  },
];

const agreedSwaps: AgreedSwap[] = [
  { id: "ag1", leftId: "jamie", rightId: "taylor", leftChore: "trash", rightChore: "supplies", when: "jan 20 – jan 26" },
];

const votes: ScheduleVote[] = [
  { roommateId: "alex", choice: "pending" },
  { roommateId: "jamie", choice: "approve" },
  { roommateId: "riley", choice: "approve" },
  { roommateId: "taylor", choice: "changes", comment: "can we rotate the vacuum next week?" },
];

const comments: HouseComment[] = [
  { id: "c1", roommateId: "riley", text: "can we swap the bathroom for laundry this week? i have a lot of work due!", time: "jan 18, 3:24 pm" },
  { id: "c2", roommateId: "alex", text: "sure! that works for me.", time: "jan 18, 4:07 pm" },
];

const notes: Note[] = [
  { id: "n1", text: "trash day: thurs!" },
  { id: "n2", text: "split electric bill" },
  { id: "n3", text: "restock dish soap" },
  { id: "n4", text: "sunday reset @ 4pm" },
];

export function createSeed(): AppState {
  const view: Omit<AppState, "schema"> = {
    theme: "light",
    householdName: "the 401 house",
    roommates,
    chores,
    expenses,
    inventory,
    swaps,
    agreedSwaps,
    votes,
    yourVote: null,
    voteComment: "",
    comments,
    notes,
    goals: [
      { id: "g1", label: "finish all chores", done: false },
      { id: "g2", label: "restock supplies", done: false },
      { id: "g3", label: "pay shared expenses", done: false },
    ],
    upNext: [
      { id: "u1", label: "vote on new schedule", due: "due today!", urgent: true, href: "/schedule/vote", done: false },
      { id: "u2", label: "pay rent (group)", due: "jan 25", href: "/expenses", done: false },
      { id: "u3", label: "restock toilet paper", due: "jan 26", href: "/inventory", done: false },
    ],
    resetEvery: "weekly",
    customDays: 10,
    lastReset: new Date().toISOString(),
    history: [],
    vacations: {
      alex: vacation(),
      jamie: vacation(),
      riley: vacation(),
      taylor: vacation({
        enabled: true,
        from: "2026-01-22",
        to: "2026-01-26",
        note: "away for a conference!",
      }),
    },
    integrations: {
      autoCalendar: true,
      autoTodo: true,
      google: true,
      apple: false,
      todoist: false,
      notion: false,
    },
    scheduleFinalized: true,
    roles: { alex: "admin", jamie: "member", riley: "member", taylor: "member" },
    stickers: [],
    placed: [],
    hiddenDecor: [],
    month: "this month",
    expenseView: "current",
    expenseMobile: "overview",
    inventoryFilter: "all",
    choreFilter: "all",
    choreSort: "default",
    trackerRoommate: "riley",
    toast: null,
    modal: null,
    notifOpen: false,
  };
  return structuredClone({
    ...view,
    schema: mirrorSchema(undefined, { ...view, currentUserId: CURRENT_USER_ID }),
  });
}

export const colorPalette = ["blue", "pink", "yellow", "green", "purple", "peach"] as const;
export const accessoryPalette = ["flower", "bow", "book", "laptop", "none"] as const;
