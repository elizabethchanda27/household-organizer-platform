import "dotenv/config";
import { createHTTPServer } from "@trpc/server/adapters/standalone";
import { appRouter } from "./api/root";
import { createTRPCContext } from "./api/trpc";

const port = Number(process.env.API_PORT ?? 3001);

createHTTPServer({
  basePath: "/api/trpc/",
  router: appRouter,
  createContext: createTRPCContext,
  onError({ path, error }) {
    console.error(`❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`);
  },
}).listen(port);

console.log(`API server running at http://localhost:${port}/api/trpc`);