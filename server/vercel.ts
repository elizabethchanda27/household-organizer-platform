import { createHTTPHandler } from "@trpc/server/adapters/standalone";
import { appRouter } from "./api/root";
import { createTRPCContext } from "./api/trpc";

export default createHTTPHandler({
  basePath: "/api/trpc/",
  router: appRouter,
  createContext: createTRPCContext,
});