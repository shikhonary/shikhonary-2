import crypto from "node:crypto";
import { NextResponse } from "next/server";

const CHALLENGE_SECRET =
  process.env["BETTER_AUTH_SECRET"] ||
  process.env["AUTH_SECRET"] ||
  "shikhonary-signup-challenge-v1";

export function signSignupChallenge(ts: number): string {
  return crypto
    .createHmac("sha256", CHALLENGE_SECRET)
    .update(`signup:${ts}`)
    .digest("hex")
    .slice(0, 32);
}

export async function GET() {
  const ts = Date.now();
  const token = signSignupChallenge(ts);
  return NextResponse.json(
    { ts, token },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}
