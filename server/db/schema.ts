import {
  boolean,
  date,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

/**
 * This file defines the entire Roominate database schema (all tables).
 *
 * Relations between these tables are defined separately in `relations.ts`
 * using Drizzle's `defineRelations()` API.
 *
 */


export const householdsTable = pgTable("households", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  inviteCode: text("invite_code"), 
  resetEvery: text("reset_every").notNull().default("weekly"),
  customDays: integer("custom_days").notNull().default(7),
  scheduleFinalized: boolean("schedule_finalized").notNull().default(false),
  // When the current chore cycle started (used for automatic resets).
  lastResetAt: timestamp("last_reset_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const profilesTable = pgTable("profiles", {
  id: text("id").primaryKey(), 
  userName: text("user_name").notNull(),
  theme: text("theme"),
  householdId: integer("household_id").references(() => householdsTable.id, { onDelete: "set null" }),
  role: text("role").notNull().default("member"), 
  accessory: text("accessory").notNull().default("none"),
  // JSON board for this person's desktop stickers: cabinet, placed, and hidden decorations.
  stickers: text("stickers").notNull().default(""),
  duties: text("duties").notNull().default(""),
});

export const choresTable = pgTable("chores", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  choreName: text("chore_name").notNull(),
  difficulty: integer("difficulty").notNull(),
  minutes: integer("minutes").notNull().default(15),
  score: integer("score").notNull().default(10),
  category: text("category").notNull().default("other"),
  frequency: text("frequency").notNull().default("weekly"),
  choreType: text("chore_type").notNull().default("individual"), 
  onHome: boolean("on_home").notNull().default(false),
});

// Who does each chore, and whether they have completed it. One row per chore per assignee.
export const assignmentsTable = pgTable("assignments", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => profilesTable.id, { onDelete: "cascade" }),
  choreId: integer("chore_id").references(() => choresTable.id, { onDelete: "cascade" }),
  cycleId: integer("cycle_id"),
  status: boolean("status").default(false), 
  // Each reset adds new rows instead of overwriting, so older rows are the chore history.
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const expensesTable = pgTable("expenses", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("pending"), 
  icon: text("icon").notNull().default("other"),
});

export const expenseSharesTable = pgTable("expense_shares", {
  id: serial("id").primaryKey(),
  expenseId: integer("expense_id").notNull()
    .references(() => expensesTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  paid: boolean("paid").notNull().default(false),
}, (table) => [
  unique("expense_shares_expense_user").on(table.expenseId, table.userId),
]);

export const suppliesTable = pgTable("supplies", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  stockLabel: text("stock_label").notNull().default(""),
  level: integer("level").notNull().default(50),
  status: text("status").notNull().default("ok"),
  lastRestocked: date("last_restocked"),
  restockedBy: text("restocked_by").references(() => profilesTable.id, { onDelete: "set null" }),
  requested: boolean("requested").notNull().default(false),
});

export const switchRequestsTable = pgTable("switch_requests", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  requesterId: text("requester_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  recipientId: text("recipient_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  giveChoreId: integer("give_chore_id").notNull()
    .references(() => choresTable.id, { onDelete: "cascade" }),
  takeChoreId: integer("take_chore_id").notNull()
    .references(() => choresTable.id, { onDelete: "cascade" }),
  message: text("message").notNull().default(""),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One row per roommate who must approve a switch request.
export const switchApprovalsTable = pgTable("switch_approvals", {
  id: serial("id").primaryKey(),
  switchId: integer("switch_id").notNull()
    .references(() => switchRequestsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  approved: boolean("approved").notNull().default(false),
}, (table) => [
  unique("switch_approvals_switch_user").on(table.switchId, table.userId),
]);

export const vacationsTable = pgTable("vacations", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().unique()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  preference: text("preference").notNull().default("auto"), 
  note: text("note").notNull().default(""),
  coverIds: text("cover_ids").array(), 
});

export const scheduleVotesTable = pgTable("schedule_votes", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  choice: text("choice").notNull(), 
  comment: text("comment"),
}, (table) => [
  unique("schedule_votes_household_user").on(table.householdId, table.userId),
]);

export const commentsTable = pgTable("comments", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notesTable = pgTable("notes", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull()
    .references(() => householdsTable.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
});