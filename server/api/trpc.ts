/**
 * tRPC setup.
 *
 * Each tRPC route is given context, including:
 * - **subject**: the currently signed-in user, verified by Supabase Auth.
 *
 * Two procedures are defined:
 * - **publicProcedure**: anyone can call it.
 * - **protectedProcedure**: the user must be signed in, or an `UNAUTHORIZED` error is thrown.
 */

import type { CreateHTTPContextOptions } from "@trpc/server/adapters/standalone";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { Subject } from "../models/auth";
import { createSupabaseFetchClient, createSupabaseServerClient } from "../utils/supabase/server";

interface CreateContextOptions {
  subject: Subject | null;
}

const createInnerTRPCContext = ({ subject }: CreateContextOptions) => {
  return {
    subject,
  };
};

export const createTRPCContext = async ({ req, res }: CreateHTTPContextOptions) => {
  const supabase = createSupabaseServerClient(req, res);
  const { data: userData } = await supabase.auth.getClaims();
  return createInnerTRPCContext({
    subject: userData
      ? {
          id: userData.claims.sub,
        }
      : null,
  });
};

// Same as above, for the Vercel deployment (api/trpc/[trpc].ts), which hands us
// a standard web Request instead of Node's req/res.
export const createFetchTRPCContext = async ({ req, resHeaders }: { req: Request; resHeaders: Headers }) => {
  const supabase = createSupabaseFetchClient(req, resHeaders);
  const { data: userData } = await supabase.auth.getClaims();
  return createInnerTRPCContext({
    subject: userData
      ? {
          id: userData.claims.sub,
        }
      : null,
  });
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;

export const createTRPCRouter = t.router;

const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = Date.now();
  const result = await next();
  console.log(`[TRPC] ${path} took ${Date.now() - start}ms to execute`);
  return result;
});

// Public unauthenticated procedure
export const publicProcedure = t.procedure.use(timingMiddleware);

// Protected authenticated procedure
export const protectedProcedure = t.procedure
  .use(timingMiddleware)
  .use(({ ctx, next }) => {
    if (!ctx.subject) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }
    return next({
      ctx: {
        subject: ctx.subject!,
      },
    });
  });