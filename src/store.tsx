import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createSeed, STORAGE_KEY } from "./data";
import { createSupabaseComponentClient } from "./utils/supabase/component";
import { api } from "./utils/trpc/api";
import type { RouterOutputs } from "./utils/trpc/api";
import { isAwayNow, thisMonth, uid } from "./utils";
import { mirrorSchema } from "./schema";
import { clampStickerSize, packStickers, PLACED_LIMIT } from "./stickerCatalog";
import type {
  AppState,
  Chore,
  Expense,
  ExpenseStatus,
  Integrations,
  ModalState,
  Roommate,
  SwapRequest,
  Vacation,
} from "./types";

export interface Notice {
  id: string;
  text: string;
  href: string;
}

interface HouseholdStore extends AppState {
  currentUserId: string;
  currentUser: Roommate;
  inviteCode: string;
  notices: Notice[];
  refresh: () => Promise<void>;
  showToast: (message: string) => void;
  toggleTheme: () => void;
  openModal: (modal: NonNullable<ModalState>) => void;
  closeModal: () => void;
  toggleNotif: () => void;
  setHouseholdName: (name: string) => void;
  toggleChore: (id: string) => void;
  addChore: (chore: Omit<Chore, "id" | "completed">) => void;
  assignChore: (id: string, assigneeId: string) => void;
  setChoreFilter: (filter: AppState["choreFilter"]) => void;
  setChoreSort: (sort: AppState["choreSort"]) => void;
  addRoommate: (input: { name: string; duties: string; color: Roommate["color"] }) => void;
  setRole: (id: string, role: "admin" | "member") => void;
  setProfileIcon: (icon: string) => void;
  setStickers: (stickers: string[]) => void;
  placeSticker: (id: string, page: string, x: number, y: number, s?: number) => void;
  movePlaced: (n: number, x: number, y: number) => void;
  resizePlaced: (n: number, s: number) => void;
  removePlaced: (n: number) => void;
  hideDecor: (id: string) => void;
  restoreDecor: () => void;
  setReset: (every: AppState["resetEvery"]) => void;
  setCustomDays: (days: number) => void;
  setVacation: (id: string, partial: Partial<Vacation>) => void;
  saveVacation: () => Promise<void>;
  toggleGoal: (id: string) => void;
  toggleUpNext: (id: string) => void;
  addNote: (text: string) => void;
  addComment: (text: string) => void;
  setVoteComment: (text: string) => void;
  submitVote: (choice: "approve" | "changes", comment: string) => void;
  finalizeSchedule: () => void;
  startNewCycle: () => void;
  toggleIntegration: (key: keyof Integrations) => void;
  addExpense: (input: { name: string; amount: number; due: string; icon: Expense["icon"] }) => void;
  updateExpense: (id: string, patch: { due?: string; status?: Expense["status"] }) => void;
  toggleShare: (expenseId: string, roommateId: string) => void;
  settleRoommate: (roommateId: string) => void;
  setExpenseView: (view: AppState["expenseView"]) => void;
  setExpenseMobile: (view: AppState["expenseMobile"]) => void;
  addItem: (input: { name: string; stockLabel: string; status: AppState["inventory"][number]["status"] }) => void;
  requestRestock: (itemId: string) => void;
  undoRestock: (itemId: string) => void;
  markRestocked: (itemId: string) => void;
  setInventoryFilter: (filter: AppState["inventoryFilter"]) => void;
  createSwap: (input: {
    fromId: string;
    toId: string;
    giveChoreId: string;
    takeChoreId: string;
    message: string;
    approverIds: string[];
  }) => Promise<string>;
  setApproval: (swapId: string, roommateId: string) => void;
  declineSwap: (swapId: string) => void;
  setMonth: (month: AppState["month"]) => void;
  setTrackerRoommate: (id: string) => void;
  signOut: () => void;
}

const HouseholdContext = createContext<HouseholdStore | null>(null);

//Everything `api.household.load` returns (the data that lives in Supabase).
export type HouseData = RouterOutputs["household"]["load"];

function defaultVacation(): Vacation {
  const today = new Date();
  const later = new Date(today);
  later.setDate(today.getDate() + 4);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { enabled: false, from: iso(today), to: iso(later), preference: "auto", note: "", coverIds: [] };
}

// Expense is paid once every roommate paid their share.
function withStatus(expense: Expense, roommates: Roommate[]): Expense {
  const everyonePaid = roommates.length > 0 && roommates.every((roommate) => expense.sharesPaid[roommate.id]);
  const status: ExpenseStatus = everyonePaid ? "paid" : expense.baseStatus === "paid" ? "pending" : expense.baseStatus;
  return { ...expense, status };
}

// Small per-user screen preferences that are not worth a database table.
type LocalPrefs = Pick<AppState, "goals" | "upNext" | "integrations">;

function prefsKey(userId: string) {
  return `${STORAGE_KEY}-prefs-${userId}`;
}

function loadPrefs(userId: string): Partial<LocalPrefs> {
  try {
    return JSON.parse(localStorage.getItem(prefsKey(userId)) ?? "{}") as Partial<LocalPrefs>;
  } catch {
    return {};
  }
}

// Start from the sample's screen settings, then put the real household data on top.
function buildState(userId: string, data: HouseData): AppState {
  const base = createSeed();
  const { inviteCode: _inviteCode, ...house } = data;
  void _inviteCode;
  const state: AppState = {
    ...base,
    ...loadPrefs(userId),
    ...house,
    trackerRoommate: data.roommates[0]?.id ?? "",
    toast: null,
    modal: null,
    notifOpen: false,
  };
  return { ...state, schema: mirrorSchema(undefined, { ...state, currentUserId: userId }) };
}

function applySwap(state: AppState, swap: SwapRequest): AppState {
  const chores = state.chores.map((chore) => {
    if (chore.id === swap.giveChoreId) {
      return { ...chore, assigneeId: swap.toId, type: "individual" as const };
    }
    if (chore.id === swap.takeChoreId) {
      return { ...chore, assigneeId: swap.fromId, type: "individual" as const };
    }
    return chore;
  });
  return {
    ...state,
    chores,
    swaps: state.swaps.map((item) => (item.id === swap.id ? { ...swap, status: "approved" } : item)),
    agreedSwaps: [
      {
        id: uid("agreed"),
        leftId: swap.fromId,
        rightId: swap.toId,
        leftChore: swap.giveName,
        rightChore: swap.takeName,
        when: "this week",
      },
      ...state.agreedSwaps,
    ],
  };
}

function finishSwap(state: AppState, swap: SwapRequest): { state: AppState; message: string } {
  const approved = swap.approvals.every((approval) => approval.status === "approved");
  if (!approved) {
    return {
      state: { ...state, swaps: state.swaps.map((item) => (item.id === swap.id ? swap : item)) },
      message: "approval saved",
    };
  }
  return { state: applySwap(state, swap), message: "everyone agreed — those chores are switched" };
}

interface ProviderProps {
  userId: string;
  initial: HouseData;
  children: ReactNode;
}

export function HouseholdProvider({ userId, initial, children }: ProviderProps) {
  const CURRENT_USER_ID = userId;
  // tRPC client, used to call the API from inside the store's actions.
  const client = api.useUtils().client;
  const [state, setState] = useState<AppState>(() => buildState(userId, initial));
  const [inviteCode, setInviteCode] = useState(initial.inviteCode);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    localStorage.setItem(`${STORAGE_KEY}-theme`, state.theme);
  }, [state.theme]);

  useEffect(() => {
    const prefs: LocalPrefs = { goals: state.goals, upNext: state.upNext, integrations: state.integrations };
    localStorage.setItem(prefsKey(userId), JSON.stringify(prefs));
  }, [state.goals, state.upNext, state.integrations, userId]);

  // Re-read everything from Supabase (after adding rows, or when a roommate changed something).
  async function refresh() {
    try {
      const data = await client.household.load.query();
      const { inviteCode: code, ...house } = data;
      setInviteCode(code);
      setState((current) => {
        const next = { ...current, ...house };
        if (!next.roommates.some((roommate) => roommate.id === next.trackerRoommate)) {
          next.trackerRoommate = next.roommates[0]?.id ?? "";
        }
        return withSchema(current, next);
      });
    } catch (error) {
      console.error(error);
    }
  }

  // Pick up roommates' changes when you come back to the tab.
  useEffect(() => {
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  });

  // Run a database write. If it fails, say so and reload the real data.
  function save(work: Promise<unknown>, reload = false) {
    work
      .then(() => (reload ? refresh() : undefined))
      .catch((error: unknown) => {
        console.error(error);
        setState((current) => ({ ...current, toast: "couldn't save that — check your connection" }));
        arm();
        void refresh();
      });
  }

  function arm() {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setState((current) => ({ ...current, toast: null }));
    }, 2600);
  }

  function withSchema(current: AppState, next: AppState): AppState {
    return { ...next, schema: mirrorSchema(current.schema, { ...next, currentUserId: CURRENT_USER_ID }) };
  }

  function flash(recipe: (current: AppState) => AppState, message?: string) {
    setState((current) => {
      const next = recipe(current);
      return withSchema(current, message ? { ...next, toast: message } : next);
    });
    if (message) arm();
  }

  const notices = useMemo<Notice[]>(() => {
    const items: Notice[] = [];
    const pending = state.swaps.find((swap) => swap.status === "pending");
    if (pending) items.push({ id: "swap", text: "a chore swap is waiting on approvals", href: `/swap/${pending.id}` });
    if (!state.yourVote) items.push({ id: "vote", text: "week 04 schedule is ready for your vote", href: "/schedule/vote" });
    const low = state.inventory.find((item) => item.status === "need restock" || item.status === "low stock");
    if (low) items.push({ id: "stock", text: `${low.name} is running low`, href: "/inventory" });
    const away = state.roommates.find((roommate) => isAwayNow(state.vacations[roommate.id]));
    if (away) items.push({ id: "away", text: `${away.name} is away this week`, href: "/schedule/vacation" });
    return items;
  }, [state.swaps, state.yourVote, state.inventory, state.roommates, state.vacations]);

  const fallbackUser: Roommate = {
    id: CURRENT_USER_ID,
    name: "you",
    points: 0,
    duties: "",
    color: "blue",
    accessory: "none",
    isYou: true,
  };
  const currentUser =
    state.roommates.find((roommate) => roommate.id === CURRENT_USER_ID) ?? state.roommates[0] ?? fallbackUser;

  const store: HouseholdStore = {
    ...state,
    currentUserId: CURRENT_USER_ID,
    currentUser,
    inviteCode,
    notices,
    refresh,
    showToast(message) {
      setState((current) => ({ ...current, toast: message }));
      arm();
    },
    toggleTheme() {
      const theme = state.theme === "light" ? "dark" : "light";
      setState((current) => withSchema(current, { ...current, theme }));
      save(client.profiles.setTheme.mutate({ theme }));
    },
    openModal(modal) {
      setState((current) => ({ ...current, modal }));
    },
    closeModal() {
      setState((current) => ({ ...current, modal: null }));
    },
    toggleNotif() {
      setState((current) => ({ ...current, notifOpen: !current.notifOpen }));
    },
    setHouseholdName(name) {
      setState((current) => withSchema(current, { ...current, householdName: name }));
      if (name.trim()) save(client.household.update.mutate({ name: name.trim() }));
    },
    toggleChore(id) {
      const target = state.chores.find((item) => item.id === id);
      if (target) save(client.chores.setDone.mutate({ choreId: id, completed: !target.completed }));
      flash((current) => {
        const chore = current.chores.find((item) => item.id === id);
        if (!chore) return current;
        const completed = !chore.completed;
        const delta = completed ? chore.score : -chore.score;
        const chores = current.chores.map((item) => (item.id === id ? { ...item, completed } : item));
        const roommates = current.roommates.map((roommate) => {
          if (chore.assigneeId === "collaborative") {
            return { ...roommate, points: roommate.points + Math.round(delta / current.roommates.length) };
          }
          if (roommate.id === chore.assigneeId) return { ...roommate, points: roommate.points + delta };
          return roommate;
        });
        const allDone = chores.every((item) => item.completed);
        const goals = allDone
          ? current.goals.map((goal) => (goal.id === "g1" ? { ...goal, done: true } : goal))
          : current.goals;
        return { ...current, chores, roommates, goals };
      }, state.chores.find((item) => item.id === id)?.completed ? "marked incomplete" : "chore checked off");
    },
    addChore(chore) {
      flash((current) => ({ ...current, modal: null }), "chore added to the master list");
      save(client.chores.create.mutate(chore), true);
    },
    assignChore(id, assigneeId) {
      const target = state.chores.find((item) => item.id === id);
      if (target && target.assigneeId !== assigneeId) save(client.chores.setAssignee.mutate({ choreId: id, assigneeId }));
      setState((current) => {
        const chore = current.chores.find((item) => item.id === id);
        if (!chore || chore.assigneeId === assigneeId) return current;
        const shift = (list: Roommate[], target: string, delta: number) => {
          if (target === "collaborative") {
            const share = Math.round(delta / list.length);
            return list.map((roommate) => ({ ...roommate, points: roommate.points + share }));
          }
          return list.map((roommate) => (roommate.id === target ? { ...roommate, points: roommate.points + delta } : roommate));
        };
        const roommates = chore.completed
          ? shift(shift(current.roommates, chore.assigneeId, -chore.score), assigneeId, chore.score)
          : current.roommates;
        return withSchema(current, {
          ...current,
          roommates,
          chores: current.chores.map((item) => (
            item.id === id
              ? { ...item, assigneeId, type: assigneeId === "collaborative" ? "collaborative" : "individual" }
              : item
          )),
        });
      });
    },
    setChoreFilter(choreFilter) {
      setState((current) => ({ ...current, choreFilter }));
    },
    setChoreSort(choreSort) {
      setState((current) => ({ ...current, choreSort }));
    },
    addRoommate() {
      // Roommates join by signing up and entering the invite code, so this just shares the code.
      void navigator.clipboard?.writeText(inviteCode).catch(() => undefined);
      flash((current) => ({ ...current, modal: null }), `invite code ${inviteCode} copied — send it to your roommate`);
    },
    setRole(id, role) {
      setState((current) => ({ ...current, roles: { ...current.roles, [id]: role } }));
      save(client.profiles.setRole.mutate({ profileId: id, role }));
    },
    setProfileIcon(icon) {
      save(client.profiles.setIcon.mutate({ icon }));
      flash((current) => ({
        ...current,
        modal: null,
        roommates: current.roommates.map((roommate) =>
          roommate.id === CURRENT_USER_ID ? { ...roommate, accessory: icon } : roommate,
        ),
      }), icon === "none" ? "back to the default bunny" : "profile icon saved");
    },
    setStickers(stickers) {
      const next = packStickers(stickers);
      setState((current) => withSchema(current, { ...current, stickers: next }));
      save(client.profiles.setStickers.mutate({ stickers: next, placed: state.placed, hidden: state.hiddenDecor }));
    },
    placeSticker(id, page, x, y, s = 72) {
      if (state.placed.length >= PLACED_LIMIT) {
        flash((current) => current, `the pages can hold ${PLACED_LIMIT} stickers`);
        return;
      }
      const placed = [...state.placed, { n: Date.now(), id, page, x, y, s: clampStickerSize(s) }];
      setState((current) => withSchema(current, { ...current, placed }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed, hidden: state.hiddenDecor }));
    },
    movePlaced(n, x, y) {
      const placed = state.placed.map((sticker) => (sticker.n === n ? { ...sticker, x, y } : sticker));
      setState((current) => withSchema(current, { ...current, placed }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed, hidden: state.hiddenDecor }));
    },
    resizePlaced(n, s) {
      const placed = state.placed.map((sticker) => (sticker.n === n ? { ...sticker, s: clampStickerSize(s) } : sticker));
      setState((current) => withSchema(current, { ...current, placed }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed, hidden: state.hiddenDecor }));
    },
    removePlaced(n) {
      const placed = state.placed.filter((sticker) => sticker.n !== n);
      setState((current) => withSchema(current, { ...current, placed }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed, hidden: state.hiddenDecor }));
    },
    hideDecor(id) {
      const hiddenDecor = state.hiddenDecor.includes(id) ? state.hiddenDecor : [...state.hiddenDecor, id];
      setState((current) => withSchema(current, { ...current, hiddenDecor }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed: state.placed, hidden: hiddenDecor }));
    },
    restoreDecor() {
      setState((current) => withSchema(current, { ...current, placed: [], hiddenDecor: [] }));
      save(client.profiles.setStickers.mutate({ stickers: state.stickers, placed: [], hidden: [] }));
      flash((current) => current, "layout restored");
    },
    setReset(resetEvery) {
      flash((current) => ({ ...current, resetEvery }), "reset schedule updated");
      save(client.household.update.mutate({ resetEvery }));
    },
    setCustomDays(customDays) {
      setState((current) => withSchema(current, { ...current, customDays, resetEvery: "custom" }));
      save(client.household.update.mutate({ customDays, resetEvery: "custom" }));
    },
    setVacation(id, partial) {
      const updated: Vacation = { ...(state.vacations[id] ?? defaultVacation()), ...partial };
      save(client.schedule.setVacation.mutate({ profileId: id, ...updated }));
      setState((current) => {
        const existing = current.vacations[id] ?? defaultVacation();
        return withSchema(current, { ...current, vacations: { ...current.vacations, [id]: { ...existing, ...partial } } });
      });
    },
    async saveVacation() {
      try {
        const result = await client.schedule.applyVacation.mutate();
        await refresh();
        flash((current) => current, result.message);
      } catch (error) {
        console.error(error);
        flash((current) => current, "couldn't save that — check your connection");
      }
    },
    toggleGoal(id) {
      setState((current) => ({
        ...current,
        goals: current.goals.map((goal) => (goal.id === id ? { ...goal, done: !goal.done } : goal)),
      }));
    },
    toggleUpNext(id) {
      setState((current) => ({
        ...current,
        upNext: current.upNext.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
      }));
    },
    addNote(text) {
      flash((current) => current, "note added");
      save(client.schedule.addNote.mutate({ text: text.trim() }), true);
    },
    addComment(text) {
      flash((current) => current, "comment posted");
      save(client.schedule.addComment.mutate({ text: text.trim() }), true);
    },
    setVoteComment(voteComment) {
      setState((current) => ({ ...current, voteComment }));
    },
    submitVote(choice, comment) {
      save(
        Promise.all([
          client.schedule.vote.mutate({ choice, comment }),
          client.household.update.mutate({ scheduleFinalized: true }),
          choice === "changes" && comment.trim() ? client.schedule.addComment.mutate({ text: comment.trim() }) : null,
        ]),
        true,
      );
      flash((current) => ({
        ...current,
        yourVote: choice,
        voteComment: comment,
        scheduleFinalized: true,
        votes: current.votes.map((vote) =>
          vote.roommateId === CURRENT_USER_ID ? { ...vote, choice, comment } : vote,
        ),
        comments:
          choice === "changes" && comment.trim()
            ? [...current.comments, { id: `comment-${Date.now()}`, roommateId: CURRENT_USER_ID, text: comment.trim(), time: "just now" }]
            : current.comments,
        upNext: current.upNext.map((item) => (item.id === "u1" ? { ...item, done: true } : item)),
      }), choice === "approve" ? "you approved the schedule" : "change request sent");
    },
    finalizeSchedule() {
      flash((current) => ({ ...current, scheduleFinalized: true }), "schedule sent to your roommates");
      save(client.household.update.mutate({ scheduleFinalized: true }));
    },
    startNewCycle() {
      flash((current) => current, "new cycle started — chores rotated");
      save(client.household.startNewCycle.mutate(), true);
    },
    toggleIntegration(key) {
      flash((current) => ({
        ...current,
        integrations: { ...current.integrations, [key]: !current.integrations[key] },
      }), "integration updated");
    },
    addExpense(input) {
      flash((current) => ({ ...current, modal: null }), "expense added");
      save(client.expenses.create.mutate({ ...input, name: input.name.trim() }), true);
    },
    updateExpense(id, patch) {
      save(client.expenses.update.mutate({ expenseId: id, ...patch }));
      setState((current) => ({
        ...current,
        expenses: current.expenses.map((expense) => {
          if (expense.id !== id) return expense;
          const due = patch.due ?? expense.due;
          const status = patch.status ?? expense.status;
          return {
            ...expense,
            due,
            month: due.slice(0, 7),
            status,
            baseStatus: patch.status ?? expense.baseStatus,
          };
        }),
      }));
    },
    toggleShare(expenseId, roommateId) {
      const expense = state.expenses.find((item) => item.id === expenseId);
      if (expense) save(client.expenses.setShares.mutate({ shares: [{ expenseId, profileId: roommateId, paid: !expense.sharesPaid[roommateId] }] }));
      setState((current) => ({
        ...current,
        expenses: current.expenses.map((expense) => {
          if (expense.id !== expenseId) return expense;
          const sharesPaid = { ...expense.sharesPaid, [roommateId]: !expense.sharesPaid[roommateId] };
          return withStatus({ ...expense, sharesPaid }, current.roommates);
        }),
      }));
    },
    settleRoommate(roommateId) {
      const month = thisMonth();
      const january = state.expenses.filter((expense) => expense.month === month);
      const allPaidNow = january.every((expense) => expense.sharesPaid[roommateId]);
      save(client.expenses.setShares.mutate({ shares: january.map((expense) => ({ expenseId: expense.id, profileId: roommateId, paid: !allPaidNow })) }));
      setState((current) => {
        const january = current.expenses.filter((expense) => expense.month === month);
        const allPaid = january.every((expense) => expense.sharesPaid[roommateId]);
        return {
          ...current,
          expenses: current.expenses.map((expense) => {
            if (expense.month !== month) return expense;
            const sharesPaid = { ...expense.sharesPaid, [roommateId]: !allPaid };
            return withStatus({ ...expense, sharesPaid }, current.roommates);
          }),
        };
      });
    },
    setExpenseView(expenseView) {
      setState((current) => ({ ...current, expenseView }));
    },
    setExpenseMobile(expenseMobile) {
      setState((current) => ({ ...current, expenseMobile }));
    },
    addItem(input) {
      const level = input.status === "ok" || input.status === "good" ? 78 : input.status === "need restock" ? 12 : 34;
      flash((current) => ({ ...current, modal: null }), "item added to the inventory");
      save(client.supplies.create.mutate({ name: input.name.trim(), stockLabel: input.stockLabel.trim(), status: input.status, level }), true);
    },
    requestRestock(itemId) {
      const name = state.inventory.find((item) => item.id === itemId)?.name ?? "that item";
      save(client.supplies.setRequested.mutate({ itemId, requested: true }));
      flash((current) => ({
        ...current,
        modal: null,
        inventory: current.inventory.map((item) => (item.id === itemId ? { ...item, requested: true } : item)),
      }), `restock request sent for ${name}`);
    },
    undoRestock(itemId) {
      const name = state.inventory.find((item) => item.id === itemId)?.name ?? "that item";
      save(client.supplies.setRequested.mutate({ itemId, requested: false }));
      flash((current) => ({
        ...current,
        inventory: current.inventory.map((item) => (item.id === itemId ? { ...item, requested: false } : item)),
      }), `restock request removed for ${name}`);
    },
    markRestocked(itemId) {
      const name = state.inventory.find((item) => item.id === itemId)?.name ?? "that item";
      save(client.supplies.markRestocked.mutate({ itemId }), true);
      flash((current) => ({
        ...current,
        modal: null,
        inventory: current.inventory.map((item) => (
          item.id === itemId
            ? { ...item, status: "ok", level: 100, requested: false, lastRestocked: "today", restockedBy: currentUser.name }
            : item
        )),
      }), `${name} restocked — thank you!`);
    },
    setInventoryFilter(inventoryFilter) {
      setState((current) => ({ ...current, inventoryFilter }));
    },
    async createSwap(input) {
      try {
        const id = await client.switches.create.mutate({
          toId: input.toId,
          giveChoreId: input.giveChoreId,
          takeChoreId: input.takeChoreId,
          message: input.message.trim(),
          approverIds: input.approverIds,
        });
        await refresh();
        flash((current) => current, "switch request sent");
        return id;
      } catch (error) {
        console.error(error);
        flash((current) => current, "couldn't send that request — try again");
        return "";
      }
    },
    setApproval(swapId, roommateId) {
      const existing = state.swaps.find((swap) => swap.id === swapId);
      if (existing && existing.status === "pending") {
        const approvals = existing.approvals.map((approval) =>
          approval.roommateId === roommateId
            ? { ...approval, status: approval.status === "approved" ? ("pending" as const) : ("approved" as const) }
            : approval,
        );
        const nowApproved = approvals.find((approval) => approval.roommateId === roommateId)?.status === "approved";
        const everyone = approvals.every((approval) => approval.status === "approved");
        // The server switches the two chores once everyone has approved.
        save(client.switches.setApproval.mutate({ switchId: swapId, profileId: roommateId, approved: nowApproved }), everyone);
      }
      flash((current) => {
        const existing = current.swaps.find((swap) => swap.id === swapId);
        if (!existing || existing.status !== "pending") return current;
        const swap: SwapRequest = {
          ...existing,
          approvals: existing.approvals.map((approval) =>
            approval.roommateId === roommateId
              ? { ...approval, status: approval.status === "approved" ? "pending" : "approved" }
              : approval,
          ),
        };
        if (swap.approvals.every((approval) => approval.status === "approved")) {
          const result = finishSwap(current, swap);
          return { ...result.state, toast: result.message };
        }
        return {
          ...current,
          swaps: current.swaps.map((item) => (item.id === swapId ? swap : item)),
          toast: "approval saved",
        };
      }, undefined);
      arm();
    },
    declineSwap(swapId) {
      save(client.switches.decline.mutate({ switchId: swapId }));
      flash((current) => ({
        ...current,
        swaps: current.swaps.map((swap) => (swap.id === swapId ? { ...swap, status: "declined" } : swap)),
      }), "swap declined");
    },
    setMonth(month) {
      setState((current) => ({ ...current, month }));
    },
    setTrackerRoommate(trackerRoommate) {
      setState((current) => ({ ...current, trackerRoommate }));
    },
    signOut() {
      void createSupabaseComponentClient().auth.signOut().then(() => {
        window.location.href = "/login";
      });
    },
  };

  return <HouseholdContext.Provider value={store}>{children}</HouseholdContext.Provider>;
}

export function useHousehold() {
  const value = useContext(HouseholdContext);
  if (!value) throw new Error("useHousehold must be used inside HouseholdProvider");
  return value;
}