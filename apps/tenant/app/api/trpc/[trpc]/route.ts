import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { tenantAppRouter, createTRPCContext } from "@workspace/api";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: tenantAppRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
    responseMeta: ({ errors }) => {
      const rateLimitErr = errors.find((e) => e.code === "TOO_MANY_REQUESTS");
      const retryAfterSec = (rateLimitErr?.cause as { retryAfterSec?: number } | undefined)?.retryAfterSec;
      return {
        headers: {
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          ...(rateLimitErr
            ? { "Retry-After": String(retryAfterSec ?? 15) }
            : {}),
        },
      };
    },
    onError: ({ path, error }) => {
      // Expected client errors (sign-out, session expiry, rate limit) should not pollute error logs
      if (error.code === "UNAUTHORIZED" || error.code === "TOO_MANY_REQUESTS") {
        return;
      }
      if (process.env.NODE_ENV === "development") {
        console.error(`tRPC error on [${path ?? "<no-path>"}]:`, error);
      } else {
        console.error(`tRPC error on [${path ?? "<no-path>"}]: ${error.message}`);
      }
    },
  });

export { handler as GET, handler as POST };
