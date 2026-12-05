/**
 * The primary tRPC router for the API server.
 */

import { createCallerFactory, createTRPCRouter } from "./trpc";
import { choresApiRouter } from "./routers/chores";
import { householdApiRouter } from "./routers/household";
import { profilesApiRouter } from "./routers/profiles";
import { switchesApiRouter } from "./routers/switches";
export const appRouter = createTRPCRouter({
  profiles: profilesApiRouter,
  household: householdApiRouter,
  chores: choresApiRouter,
  switches: switchesApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);