/**
 * Runs the tRPC API on Vercel.
 *
 * Locally, `npm run dev` starts server/index.ts on port 3001. Vercel can't keep a
 * server running, so instead it calls this function for every request to
 * /api/trpc/... and we hand the request to the same router.
 */

import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "../../server/api/root";
import { createFetchTRPCContext } from "../../server/api/trpc";

function handler(req: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: createFetchTRPCContext,
    onError({ path, error }) {
      console.error(`❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`);
    },
  });
}

export { handler as GET, handler as POST };
