import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { accessoryPalette, createSeed, CURRENT_USER_ID, STORAGE_KEY } from "./data";
import { mirrorSchema } from "./schema";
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
import { uid } from "./utils";

export interface Notice {
  id: string;
  text: string;
  href: string;
}

interface HouseholdStore extends AppState {
  currentUserId: string;
  currentUser: Roommate;
  notices: Notice[];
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
  setReset: (every: AppState["resetEvery"]) => void;
  setCustomDays: (days: number) => void;
  setVacation: (id: string, partial: Partial<Vacation>) => void;
  toggleGoal: (id: string) => void;
  toggleUpNext: (id: string) => void;
  addNote: (text: string) => void;
  addComment: (text: string) => void;
  setVoteComment: (text: string) => void;
  submitVote: (choice: "approve" | "changes", comment: string) => void;
  finalizeSchedule: () => void;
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
  setInventoryFilter: (filter: AppState["inventoryFilter"]) => void;
  createSwap: (input: {
    fromId: string;
    toId: string;
    giveChoreId: string;
    takeChoreId: string;
    message: string;
    approverIds: string[];
  }) => string;
  setApproval: (swapId: string, roommateId: string) => void;
  declineSwap: (swapId: string) => void;
  setMonth: (month: AppState["month"]) => void;
  setTrackerRoommate: (id: string) => void;
  resetDemo: () => void;
}

const HouseholdContext = createContext<HouseholdStore | null>(null);

function loadState(): AppState {
  const base = createSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as { version?: number; state?: AppState };
    if (parsed.version !== 1 || !parsed.state) return base;
    const merged = { ...base, ...parsed.state, toast: null, modal: null, notifOpen: false };
    if (!parsed.state.schema) {
      merged.schema = mirrorSchema(undefined, { ...merged, currentUserId: CURRENT_USER_ID });
    }
    return merged;
  } catch {
    return base;
  }
}

function withStatus(expense: Expense, roommates: Roommate[]): Expense {
  const everyonePaid = roommates.every((roommate) => expense.sharesPaid[roommate.id]);
  const status: ExpenseStatus = everyonePaid ? "paid" : expense.baseStatus === "paid" ? "pending" : expense.baseStatus;
  return { ...expense, status };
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
        when: "jan 20 – jan 26",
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

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    const snapshot = { ...state, toast: null, modal: null, notifOpen: false };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: snapshot }));
  }, [state]);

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
    const away = state.roommates.find((roommate) => state.vacations[roommate.id]?.enabled);
    if (away) items.push({ id: "away", text: `${away.name} is away this week`, href: "/schedule/vacation" });
    return items;
  }, [state.swaps, state.yourVote, state.inventory, state.roommates, state.vacations]);

  const fallbackUser: Roommate = {
    id: CURRENT_USER_ID,
    name: "alex",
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
    notices,
    showToast(message) {
      setState((current) => ({ ...current, toast: message }));
      arm();
    },
    toggleTheme() {
      setState((current) => withSchema(current, { ...current, theme: current.theme === "light" ? "dark" : "light" }));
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
    },
    toggleChore(id) {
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
      flash((current) => ({
        ...current,
        modal: null,
        chores: [...current.chores, { ...chore, id: uid("chore"), completed: false }],
      }), "chore added to the master list");
    },
    assignChore(id, assigneeId) {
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
    addRoommate(input) {
      flash((current) => {
        const id = uid("rm");
        const roommate: Roommate = {
          id,
          name: input.name.trim(),
          duties: input.duties.trim() || "new to the house",
          points: 0,
          color: input.color,
          accessory: accessoryPalette[current.roommates.length % accessoryPalette.length] ?? "flower",
        };
        return {
          ...current,
          modal: null,
          roommates: [...current.roommates, roommate],
          roles: { ...current.roles, [id]: "member" },
          vacations: { ...current.vacations, [id]: { enabled: false, from: "2026-01-22", to: "2026-01-26", preference: "auto", note: "", coverIds: [] } },
          expenses: current.expenses.map((expense) => ({
            ...expense,
            sharesPaid: { ...expense.sharesPaid, [id]: expense.status === "paid" },
          })),
        };
      }, `${input.name.trim()} joined the house`);
    },
    setRole(id, role) {
      setState((current) => ({ ...current, roles: { ...current.roles, [id]: role } }));
    },
    setReset(resetEvery) {
      flash((current) => ({ ...current, resetEvery }), "reset schedule updated");
    },
    setCustomDays(customDays) {
      setState((current) => withSchema(current, { ...current, customDays, resetEvery: "custom" }));
    },
    setVacation(id, partial) {
      setState((current) => {
        const existing = current.vacations[id] ?? {
          enabled: false,
          from: "2026-01-22",
          to: "2026-01-26",
          preference: "auto" as const,
          note: "",
          coverIds: [] as string[],
        };
        return withSchema(current, { ...current, vacations: { ...current.vacations, [id]: { ...existing, ...partial } } });
      });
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
      flash((current) => ({
        ...current,
        notes: [...current.notes, { id: uid("note"), text: text.trim() }],
      }), "note added");
    },
    addComment(text) {
      const stamp = new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).toLowerCase();
      flash((current) => ({
        ...current,
        comments: [...current.comments, { id: uid("comment"), roommateId: CURRENT_USER_ID, text: text.trim(), time: stamp }],
      }), "comment posted");
    },
    setVoteComment(voteComment) {
      setState((current) => ({ ...current, voteComment }));
    },
    submitVote(choice, comment) {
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
            ? [...current.comments, { id: uid("comment"), roommateId: CURRENT_USER_ID, text: comment.trim(), time: "just now" }]
            : current.comments,
        upNext: current.upNext.map((item) => (item.id === "u1" ? { ...item, done: true } : item)),
      }), choice === "approve" ? "you approved the schedule" : "change request sent");
    },
    finalizeSchedule() {
      flash((current) => ({ ...current, scheduleFinalized: true }), "schedule sent to your roommates");
    },
    toggleIntegration(key) {
      flash((current) => ({
        ...current,
        integrations: { ...current.integrations, [key]: !current.integrations[key] },
      }), "integration updated");
    },
    addExpense(input) {
      flash((current) => {
        const sharesPaid = Object.fromEntries(current.roommates.map((roommate) => [roommate.id, false]));
        const expense: Expense = {
          id: uid("bill"),
          name: input.name.trim(),
          amount: input.amount,
          split: `${current.roommates.length}-way`,
          due: input.due,
          status: "pending",
          baseStatus: "pending",
          month: input.due.slice(0, 7),
          icon: input.icon,
          sharesPaid,
        };
        return { ...current, modal: null, expenses: [...current.expenses, expense] };
      }, "expense added");
    },
    updateExpense(id, patch) {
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
      setState((current) => {
        const january = current.expenses.filter((expense) => expense.month === "2026-01");
        const allPaid = january.every((expense) => expense.sharesPaid[roommateId]);
        return {
          ...current,
          expenses: current.expenses.map((expense) => {
            if (expense.month !== "2026-01") return expense;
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
      flash((current) => ({
        ...current,
        modal: null,
        inventory: [
          {
            id: uid("item"),
            name: input.name.trim(),
            stockLabel: input.stockLabel.trim(),
            level,
            status: input.status,
            lastRestocked: "today",
            restockedBy: current.roommates.find((roommate) => roommate.isYou)?.name ?? "alex",
            requested: false,
          },
          ...current.inventory,
        ],
      }), "item added to the inventory");
    },
    requestRestock(itemId) {
      const name = state.inventory.find((item) => item.id === itemId)?.name ?? "that item";
      flash((current) => ({
        ...current,
        modal: null,
        inventory: current.inventory.map((item) => (item.id === itemId ? { ...item, requested: true } : item)),
      }), `restock request sent for ${name}`);
    },
    undoRestock(itemId) {
      const name = state.inventory.find((item) => item.id === itemId)?.name ?? "that item";
      flash((current) => ({
        ...current,
        inventory: current.inventory.map((item) => (item.id === itemId ? { ...item, requested: false } : item)),
      }), `restock request removed for ${name}`);
    },
    setInventoryFilter(inventoryFilter) {
      setState((current) => ({ ...current, inventoryFilter }));
    },
    createSwap(input) {
      const id = uid("swap");
      const give = state.chores.find((chore) => chore.id === input.giveChoreId);
      const take = state.chores.find((chore) => chore.id === input.takeChoreId);
      flash((current) => ({
        ...current,
        swaps: [
          {
            id,
            fromId: input.fromId,
            toId: input.toId,
            giveChoreId: input.giveChoreId,
            giveName: give?.name ?? "chore",
            giveMeta: give ? `${give.minutes} min, +${give.score} pts` : "",
            takeChoreId: input.takeChoreId,
            takeName: take?.name ?? "chore",
            takeMeta: take ? `${take.minutes} min, +${take.score} pts` : "",
            message: input.message.trim(),
            approvals: input.approverIds.map((roommateId) => ({ roommateId, status: "pending" as const })),
            status: "pending" as const,
          },
          ...current.swaps,
        ],
      }), "switch request sent");
      return id;
    },
    setApproval(swapId, roommateId) {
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
    resetDemo() {
      localStorage.removeItem(STORAGE_KEY);
      setState({ ...createSeed(), toast: "sample household restored" });
      arm();
    },
  };

  return <HouseholdContext.Provider value={store}>{children}</HouseholdContext.Provider>;
}

export function useHousehold() {
  const value = useContext(HouseholdContext);
  if (!value) throw new Error("useHousehold must be used inside HouseholdProvider");
  return value;
}
