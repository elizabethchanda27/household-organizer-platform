import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  // A household has many members, chores, expenses, supplies, switch requests, vacations, votes, comments, and notes.
  householdsTable: {
    members: r.many.profilesTable({ from: r.householdsTable.id, to: r.profilesTable.householdId }),
    chores: r.many.choresTable({ from: r.householdsTable.id, to: r.choresTable.householdId }),
    expenses: r.many.expensesTable({ from: r.householdsTable.id, to: r.expensesTable.householdId }),
    supplies: r.many.suppliesTable({ from: r.householdsTable.id, to: r.suppliesTable.householdId }),
    switchRequests: r.many.switchRequestsTable({ from: r.householdsTable.id, to: r.switchRequestsTable.householdId }),
    vacations: r.many.vacationsTable({ from: r.householdsTable.id, to: r.vacationsTable.householdId }),
    votes: r.many.scheduleVotesTable({ from: r.householdsTable.id, to: r.scheduleVotesTable.householdId }),
    comments: r.many.commentsTable({ from: r.householdsTable.id, to: r.commentsTable.householdId }),
    notes: r.many.notesTable({ from: r.householdsTable.id, to: r.notesTable.householdId }),
  },

  // A profile belongs to one household.
  profilesTable: {
    household: r.one.householdsTable({ from: r.profilesTable.householdId, to: r.householdsTable.id }),
  },

  // A chore belongs to one household and has assignments (who does it, done or not).
  choresTable: {
    household: r.one.householdsTable({ from: r.choresTable.householdId, to: r.householdsTable.id, optional: false }),
    assignments: r.many.assignmentsTable({ from: r.choresTable.id, to: r.assignmentsTable.choreId }),
  },

  assignmentsTable: {
    chore: r.one.choresTable({ from: r.assignmentsTable.choreId, to: r.choresTable.id }),
    user: r.one.profilesTable({ from: r.assignmentsTable.userId, to: r.profilesTable.id }),
  },

  // An expense has one "share" row per roommate saying whether they paid.
  expensesTable: {
    household: r.one.householdsTable({ from: r.expensesTable.householdId, to: r.householdsTable.id, optional: false }),
    shares: r.many.expenseSharesTable({ from: r.expensesTable.id, to: r.expenseSharesTable.expenseId }),
  },

  expenseSharesTable: {
    expense: r.one.expensesTable({ from: r.expenseSharesTable.expenseId, to: r.expensesTable.id, optional: false }),
    user: r.one.profilesTable({ from: r.expenseSharesTable.userId, to: r.profilesTable.id, optional: false }),
  },

  suppliesTable: {
    household: r.one.householdsTable({ from: r.suppliesTable.householdId, to: r.householdsTable.id, optional: false }),
    restocker: r.one.profilesTable({ from: r.suppliesTable.restockedBy, to: r.profilesTable.id }),
  },

  // A switch request has one approval row per roommate who must agree.
  switchRequestsTable: {
    household: r.one.householdsTable({ from: r.switchRequestsTable.householdId, to: r.householdsTable.id, optional: false }),
    approvals: r.many.switchApprovalsTable({ from: r.switchRequestsTable.id, to: r.switchApprovalsTable.switchId }),
  },

  switchApprovalsTable: {
    request: r.one.switchRequestsTable({ from: r.switchApprovalsTable.switchId, to: r.switchRequestsTable.id, optional: false }),
  },

  vacationsTable: {
    user: r.one.profilesTable({ from: r.vacationsTable.userId, to: r.profilesTable.id, optional: false }),
  },

  scheduleVotesTable: {
    user: r.one.profilesTable({ from: r.scheduleVotesTable.userId, to: r.profilesTable.id, optional: false }),
  },

  commentsTable: {
    user: r.one.profilesTable({ from: r.commentsTable.userId, to: r.profilesTable.id, optional: false }),
  },
}));