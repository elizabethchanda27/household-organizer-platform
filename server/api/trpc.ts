/**
 * tRPC setup (same structure as the Oriole assignment).
 *
 * Each tRPC route is given context, including:
 * - **subject**: the currently signed-in user, verified by Supabase Auth.
 *
 * Two procedure stems are defined:
 * - **publicProcedure**: anyone can call it.
 * - **protectedProcedure**: the user must be signed in, or an `UNAUTHORIZED` error is thrown.
 */

import type { CreateHTTPContextOptions } from "@trpc/server/adapters/standalone";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { Subject } from "../models/auth";
import { createSupabaseServerClient } from "../utils/supabase/server";

/** Define the context */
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

/** Logs how long each procedure takes (like Oriole's timing middleware). */
const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = Date.now();
  const result = await next();
  console.log(`[TRPC] ${path} took ${Date.now() - start}ms to execute`);
  return result;
});

/** Public (unauthenticated) procedure */
export const publicProcedure = t.procedure.use(timingMiddleware);

/** Protected (authenticated) procedure: `ctx.subject` is the signed-in user. */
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