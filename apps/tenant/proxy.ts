// proxy.ts  ← renamed from middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitJsonResponse,
  getClientIp,
} from "@workspace/utils/rate-limit";

/**
 * Tenant App Proxy (formerly Middleware)
 *
 * Next.js 16: middleware.ts → proxy.ts, export `proxy` instead of `middleware`.
 * Now runs on the Node.js runtime (no longer Edge-only), so better-auth's
 * getSessionCookie and the shared RateLimitStore work here natively.
 *
 * Still a fast "gate" check — full session validation and granular per-procedure
 * rate limiting happen deeper in tRPC middleware and dedicated API routes.
 */

const PUBLIC_ROUTES = [
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/accept-invitation",
  "/join",
  "/exam",
  "/gate",
] as const;
const AUTH_ROUTES = [
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/forgot-password",
  "/auth/reset-password",
] as const;
const API_PREFIXES = ["/api/auth", "/api/trpc", "/api/health", "/api/uploadthing"] as const;

const BLOCKED_SCRAPER_UA_REGEX =
  /\b(python-requests|python-urllib|aiohttp|httpx|scrapy|curl|wget|go-http-client|libwww-perl|postmanruntime|insomnia|headlesschrome|phantomjs|playwright|puppeteer|selenium)\b/i;

function isSuspiciousApiClient(req: NextRequest): boolean {
  if (process.env.NODE_ENV !== "production") {
    return false;
  }

  const ua = req.headers.get("user-agent")?.trim() ?? "";
  if (!ua || ua.length < 10 || BLOCKED_SCRAPER_UA_REGEX.test(ua)) {
    return true;
  }

  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return true;
  }

  return false;
}

export async function proxy(req: NextRequest): Promise<NextResponse | Response> {
  const { pathname } = req.nextUrl;

  if (req.method === "TRACE" || req.method === "TRACK") {
    return new NextResponse("Method Not Allowed", { status: 405 });
  }

  // 0. Health check must never be rate-limited (Docker/Coolify HEALTHCHECK)
  if (pathname.startsWith("/api/health")) {
    return NextResponse.next();
  }

  // Zero-cost Mini-WAF: block automated scraper clients & cross-site probes on data/AI endpoints
  if (
    (pathname.startsWith("/api/trpc") || pathname.startsWith("/api/ai")) &&
    isSuspiciousApiClient(req)
  ) {
    return new NextResponse(
      JSON.stringify({ error: "Forbidden automated client." }),
      {
        status: 403,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }

  // Coarse outer IP flood protection (granular limits live in Better Auth, API routes, & tRPC)
  const clientIp = getClientIp(req.headers);
  const isTrpc = pathname.startsWith("/api/trpc");
  const isApi = pathname.startsWith("/api/");
  const outerLimit = isTrpc
    ? { scope: "proxy:trpc", limit: 180, windowMs: 60_000 }
    : isApi
      ? { scope: "proxy:api", limit: 120, windowMs: 60_000 }
      : { scope: "proxy:web", limit: 180, windowMs: 60_000 };

  const rl = await checkRateLimit({
    scope: outerLimit.scope,
    key: clientIp,
    limit: outerLimit.limit,
    windowMs: outerLimit.windowMs,
  });

  if (!rl.allowed) {
    if (isApi) {
      return createRateLimitJsonResponse(
        rl,
        `অনেক বেশি অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে ${rl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
      );
    }
    return new NextResponse(
      `অনেক বেশি অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে ${rl.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
      {
        status: 429,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          ...buildRateLimitHeaders(rl),
        },
      },
    );
  }

  // 1. Always allow API routes through (auth API handles its own validation, tRPC has its own middleware)
  if (API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    for (const [k, v] of Object.entries(buildRateLimitHeaders(rl))) {
      res.headers.set(k, v);
    }
    return res;
  }

  // 2. Check for session token
  const sessionCookie = getSessionCookie(req);

  // 3. If user is authenticated and trying to visit auth pages, redirect to dashboard
  if (
    AUTH_ROUTES.some((route) => pathname.startsWith(route)) &&
    sessionCookie
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // 4. Allow public pages for unauthenticated users
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive, nosnippet");
    return res;
  }

  // 5. No session token → redirect to sign-in with callback URL
  if (!sessionCookie) {
    const signInUrl = new URL("/auth/sign-in", req.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // 6. Token exists → allow through
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
