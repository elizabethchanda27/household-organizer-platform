import type { IncomingMessage, ServerResponse } from "node:http";
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";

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
