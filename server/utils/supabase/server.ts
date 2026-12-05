import type { IncomingMessage, ServerResponse } from "node:http";
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import "../../ws-polyfill";

export function createSupabaseServerClient(req: IncomingMessage, res: ServerResponse) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(req.headers.cookie ?? "").map(({ name, value }) => ({ name, value: value ?? "" }));
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            res.appendHeader("Set-Cookie", serializeCookieHeader(name, value, options));
          }
        },
      },
    },
  );
}

// For the Vercel function: read cookies from a web Request, write them to the response headers.
export function createSupabaseFetchClient(req: Request, resHeaders: Headers) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(req.headers.get("cookie") ?? "").map(({ name, value }) => ({ name, value: value ?? "" }));
        },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            resHeaders.append("Set-Cookie", serializeCookieHeader(name, value, options));
          }
        },
      },
    },
  );
}
