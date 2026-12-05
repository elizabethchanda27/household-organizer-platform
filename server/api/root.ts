/**
 * The primary tRPC router for the API server.
 */

import { createCallerFactory, createTRPCRouter } from "./trpc";
import { choresApiRouter } from "./routers/chores";
import { expensesApiRouter } from "./routers/expenses";
import { householdApiRouter } from "./routers/household";
import { profilesApiRouter } from "./routers/profiles";
import { scheduleApiRouter } from "./routers/schedule";
import { suppliesApiRouter } from "./routers/supplies";
import { switchesApiRouter } from "./routers/switches";
export const appRouter = createTRPCRouter({
  profiles: profilesApiRouter,
  household: householdApiRouter,
  chores: choresApiRouter,
  switches: switchesApiRouter,
  expenses: expensesApiRouter,
  supplies: suppliesApiRouter,
  schedule: scheduleApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);