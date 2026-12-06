import crypto from "node:crypto";
import { auth } from "@workspace/auth";
import { toNextJsHandler } from "better-auth/next-js";
import {
  checkRateLimit,
  createRateLimitJsonResponse,
  getClientIp,
} from "@workspace/utils/rate-limit";
import type { NextRequest } from "next/server";

const CHALLENGE_SECRET =
  process.env["BETTER_AUTH_SECRET"] ||
  process.env["AUTH_SECRET"] ||
  "shikhonary-signup-challenge-v1";

const MAX_CHALLENGE_AGE_MS = 30 * 60_000;
const MIN_HUMAN_FILL_MS = 1200;

function verifyChallengeHeader(headerVal: string | null): boolean {
  if (!headerVal) return false;
  const [tsRaw, sig] = headerVal.split(".");
  if (!tsRaw || !sig) return false;
  const ts = Number(tsRaw);
  if (!Number.isFinite(ts)) return false;

  const age = Date.now() - ts;
  if (age < MIN_HUMAN_FILL_MS || age > MAX_CHALLENGE_AGE_MS) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", CHALLENGE_SECRET)
    .update(`signup:${ts}`)
    .digest("hex")
    .slice(0, 32);

  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  if (pathname.endsWith("/sign-up/email")) {
    const honeypot = req.headers.get("x-signup-hp")?.trim();
    if (honeypot) {
      return new Response(JSON.stringify({ message: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const challengeHeader = req.headers.get("x-signup-challenge");
    if (process.env.NODE_ENV === "production" || challengeHeader) {
      if (!verifyChallengeHeader(challengeHeader)) {
        return new Response(
          JSON.stringify({
            message:
              "সাইন-আপ নিরাপত্তা যাচাই ব্যর্থ হয়েছে। অনুগ্রহ করে পেজটি রিলোড করে আবার চেষ্টা করুন।",
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json; charset=utf-8" },
          },
        );
      }
    }

    const ip = getClientIp(req.headers);
    const dailySignupRl = await checkRateLimit({
      scope: "auth:signup-ip-day",
      key: ip,
      limit: 3,
      windowMs: 86_400_000,
    });
    if (!dailySignupRl.allowed) {
      return createRateLimitJsonResponse(
        dailySignupRl,
        "এই নেটওয়ার্ক থেকে আজকে সর্বোচ্চ সংখ্যক অ্যাকাউন্ট তৈরি করা হয়েছে। ২৪ ঘণ্টা পর আবার চেষ্টা করুন।",
      );
    }
  }

  if (pathname.endsWith("/phone-number/send-otp")) {
    const ip = getClientIp(req.headers);
    const dailyOtpRl = await checkRateLimit({
      scope: "auth:phone-otp-ip-day",
      key: ip,
      limit: 5,
      windowMs: 86_400_000,
    });
    if (!dailyOtpRl.allowed) {
      return createRateLimitJsonResponse(
        dailyOtpRl,
        "এই নেটওয়ার্ক থেকে আজকে সর্বোচ্চ সংখ্যক OTP অনুরোধ পাঠানো হয়েছে। ২৪ ঘণ্টা পর আবার চেষ্টা করুন।",
      );
    }
  }

  return handler.POST(req);
}
