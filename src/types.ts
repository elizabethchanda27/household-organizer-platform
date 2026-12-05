export type Theme = "light" | "dark";
export type ColorName = "blue" | "yellow" | "pink" | "green" | "purple" | "peach";
export type Accessory =
  | "none"
  | "headphones"
  | "sunglasses"
  | "flower"
  | "book"
  | "crown"
  | "laptop"
  | "bow";
export type ChoreType = "individual" | "collaborative";
export type Difficulty = 1 | 2 | 3;
export type ExpenseStatus = "paid" | "due soon" | "pending";
export type StockStatus = "ok" | "good" | "low" | "low stock" | "need restock";
export type ResetEvery = "weekly" | "biweekly" | "monthly" | "custom";
export type VacationPreference = "auto" | "pause" | "specific";
export type VoteChoice = "approve" | "changes" | "pending";
export type MonthKey = "this month" | "last month";
export type ExpenseTab = "current" | "upcoming" | "history";
export type ExpenseMobileTab = "overview" | "calendar";
export type InventoryFilter = "all" | "low" | "restock";
export type ChoreFilter = "all" | "mine" | "collaborative";

export interface Roommate {
  id: string;
  name: string;
  points: number;
  duties: string;
  color: ColorName;
  accessory: string;
  isYou?: boolean;
}

export interface Chore {
  id: string;
  name: string;
  difficulty: Difficulty;
  minutes: number;
  score: number;
  type: ChoreType;
  category: "cleaning" | "maintenance" | "laundry" | "supplies" | "kitchen" | "shared" | "other";
  assigneeId: string;
  frequency: string;
  completed: boolean;
  onHome?: boolean;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  split: string;
  due: string;
  status: ExpenseStatus;
  baseStatus: ExpenseStatus;
  month: string;
  icon: "rent" | "electric" | "wifi" | "water" | "groceries" | "other";
  sharesPaid: Record<string, boolean>;
}

export interface InventoryItem {
  id: string;
  name: string;
  stockLabel: string;
  level: number;
  status: StockStatus;
  lastRestocked: string;
  restockedBy: string;
  requested: boolean;
}

export interface SwapApproval {
  roommateId: string;
  status: "approved" | "pending";
}

export interface SwapRequest {
  id: string;
  fromId: string;
  toId: string;
  giveChoreId: string;
  giveName: string;
  giveMeta: string;
  takeChoreId: string;
  takeName: string;
  takeMeta: string;
  message: string;
  approvals: SwapApproval[];
  status: "pending" | "approved" | "declined";
}

export interface AgreedSwap {
  id: string;
  leftId: string;
  rightId: string;
  leftChore: string;
  rightChore: string;
  when: string;
}

export interface ScheduleVote {
  roommateId: string;
  choice: VoteChoice;
  comment?: string;
}

export interface HouseComment {
  id: string;
  roommateId: string;
  text: string;
  time: string;
}

export interface Vacation {
  enabled: boolean;
  from: string;
  to: string;
  preference: VacationPreference;
  note: string;
  coverIds: string[];
}

export interface Integrations {
  autoCalendar: boolean;
  autoTodo: boolean;
  google: boolean;
  apple: boolean;
  todoist: boolean;
  notion: boolean;
}

export interface CheckItem {
  id: string;
  label: string;
  done: boolean;
  due?: string;
  urgent?: boolean;
  href?: string;
}

export interface Note {
  id: string;
  text: string;
}

export interface Slice {
  label: string;
  pct: number;
  color: string;
  count?: number;
}

// One chore assignment, from this cycle or an earlier one.
export interface HistoryEntry {
  choreId: string;
  choreName: string;
  userId: string | null; // null = collaborative
  category: string;
  difficulty: number;
  minutes: number;
  score: number;
  completed: boolean;
  completedAt: string | null; // ISO timestamp
  createdAt: string; // ISO timestamp
  current: boolean; // true = this cycle
}

export interface TrackerPerson {
  pct: number;
  done: number;
  total: number;
  score: number;
  switched: number;
  collab: number;
  slices: Slice[];
}

export interface TrackerMonth {
  completed: number;
  inProgress: number;
  missed: number;
  types: Slice[];
  people: Record<string, TrackerPerson>;
}

export type ModalState =
  | { type: "chore" }
  | { type: "invite" }
  | { type: "expense" }
  | { type: "item" }
  | { type: "restock"; itemId?: string }
  | { type: "roles" }
  | { type: "plus" }
  | { type: "settings" }
  | { type: "calendar" }
  | { type: "icon" }
  | { type: "stickers" }
  | null;

/** Records shaped like the household API. The screens keep their own view of this data. */
export interface ApiUser {
  id: number;
  user_name: string;
  email: string;
  theme?: Theme;
}

export interface ApiHousehold {
  id: number;
  name: string;
  size: number;
}

export interface ApiMembership {
  id: number;
  household_id: number;
  user_id: number;
}

export interface ApiChore {
  id: number;
  household_id: number;
  chore_name: string;
  description: string;
  difficulty: number;
}

export interface ApiCycle {
  id: number;
  household_id: number;
  start_date: string;
  end_date: string;
}

export interface ApiAssignment {
  id: number;
  user_id: number;
  chore_id: number;
  cycle_id: number;
  status: boolean;
}

export interface ApiVote {
  id: number;
  cycle_id: number;
  user_id: number;
  approve: boolean;
  comment: string | null;
}

export interface ApiSwitch {
  id: number;
  requester_id: number;
  recipient_id: number;
  requester_assignment_id: number;
  target_assignment_id: number;
  status: "pending" | "accepted";
}

export interface ApiVacation {
  id: number;
  household_id: number;
  user_id: number;
  start_date: string;
  end_date: string;
}

export interface SchemaDb {
  meId: number;
  household: ApiHousehold;
  users: ApiUser[];
  memberships: ApiMembership[];
  chores: ApiChore[];
  cycles: ApiCycle[];
  assignments: ApiAssignment[];
  votes: ApiVote[];
  scheduleStatus: "proposed";
  switches: ApiSwitch[];
  vacations: ApiVacation[];
  keys: {
    user: Record<string, number>;
    chore: Record<string, number>;
    assignment: Record<string, number>;
    vote: Record<string, number>;
    switch: Record<string, number>;
    vacation: Record<string, number>;
  };
}

export interface AppState {
  schema: SchemaDb;
  theme: Theme;
  householdName: string;
  roommates: Roommate[];
  chores: Chore[];
  expenses: Expense[];
  inventory: InventoryItem[];
  swaps: SwapRequest[];
  agreedSwaps: AgreedSwap[];
  votes: ScheduleVote[];
  yourVote: "approve" | "changes" | null;
  voteComment: string;
  comments: HouseComment[];
  notes: Note[];
  goals: CheckItem[];
  upNext: CheckItem[];
  resetEvery: ResetEvery;
  customDays: number;
  lastReset: string; // ISO timestamp of when the current chore cycle started
  history: HistoryEntry[];
  vacations: Record<string, Vacation>;
  integrations: Integrations;
  scheduleFinalized: boolean;
  roles: Record<string, "admin" | "member">;
  stickers: string[];
  placed: { n: number; id: string; page: string; x: number; y: number; s: number }[];
  hiddenDecor: string[];
  month: MonthKey;
  expenseView: ExpenseTab;
  expenseMobile: ExpenseMobileTab;
  inventoryFilter: InventoryFilter;
  choreFilter: ChoreFilter;
  choreSort: "default" | "name" | "score";
  trackerRoommate: string;
  toast: string | null;
  modal: ModalState;
  notifOpen: boolean;
}
