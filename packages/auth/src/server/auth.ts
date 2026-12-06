import crypto from "node:crypto"
import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { phoneNumber } from "better-auth/plugins"
import { db } from "@workspace/db/main"
import { sendVerificationEmail, sendResetPasswordEmail } from "@workspace/email"
import { sendSms } from "@workspace/sms"
import { checkRateLimit, getRateLimitMode } from "@workspace/utils/rate-limit"

/**
 * Internal email domain used for phone-based registrations.
 * When a student registers with an 11-digit phone number, we generate
 * an internal email like `01712345678@phone.bec.local` so we can reuse
 * Better Auth's email/password signup flow. This email is never shown
 * to the user and is purely an implementation detail.
 */
export const PHONE_EMAIL_DOMAIN = "phone.bec.local"

const MAX_CONCURRENT_SESSIONS_PER_USER = 2
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "guerrillamailblock.com",
  "sharklasers.com",
  "yopmail.com",
  "trashmail.com",
  "throwawaymail.com",
  "getnada.com",
  "maildrop.cc",
  "fakeinbox.com",
  "dispostable.com",
  "mintemail.com",
  "mohmal.com",
  "emailondeck.com",
  "burnermail.io",
])

const ALIAS_RESTRICTED_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "yahoo.com",
])

/**
 * Server-side Better Auth instance.
 *
 * This is the single source of truth for all auth configuration.
 * Import this in your server code (e.g. Next.js route handlers, middleware).
 *
 * The Prisma adapter points at the custom-generated client from
 * packages/db/generated/main — NOT @prisma/client — as required by Prisma 7+.
 */
/**
 * Builds a flat string[] of trusted origins for Better Auth.
 * Must be a plain array — no spreads inside betterAuth() config,
 * as Better Auth's plugin init code re-spreads this and will throw
 * if it encounters a non-iterable value.
 * Wildcards: * matches any host segment (e.g. "http://*.localhost:3001").
 */
function buildTrustedOrigins(): string[] {
  const origins: string[] = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    // Any *.localhost subdomain — local dev (test.localhost:3001, etc.)
    "http://*.localhost:3000",
    "http://*.localhost:3001",
    "http://*.localhost:3002",
  ]
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  if (appUrl) {
    origins.push(appUrl)
    const rootDomain = appUrl.replace(/^https?:\/\//, "")
    origins.push(`https://*.${rootDomain}`)
  }
  const tenantUrl = process.env.NEXT_PUBLIC_TENANT_URL
  if (tenantUrl && !origins.includes(tenantUrl)) {
    origins.push(tenantUrl)
    const rootDomain = tenantUrl.replace(/^https?:\/\//, "")
    origins.push(`https://*.${rootDomain}`)
  }
  const betterAuthUrl = process.env.BETTER_AUTH_URL
  if (betterAuthUrl && !origins.includes(betterAuthUrl)) {
    origins.push(betterAuthUrl)
  }
  if (process.env.TRUSTED_ORIGINS) {
    process.env.TRUSTED_ORIGINS.split(",").forEach((o) => {
      const trimmed = o.trim()
      if (trimmed) origins.push(trimmed)
    })
  }
  return origins
}

export const auth = betterAuth({

  database: prismaAdapter(db, {
    provider: "postgresql",
  }),
  user: {
    additionalFields: {
      phoneNumber: { type: "string" },
      phoneNumberVerified: { type: "boolean" },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  plugins: [
    phoneNumber({
      sendOTP: async ({ phoneNumber: phone, code }) => {
        const phoneLimit = await checkRateLimit({
          scope: "auth:sms-phone",
          key: phone,
          limit: 5,
          windowMs: 3_600_000,
        })
        if (!phoneLimit.allowed) {
          throw new Error("এই নম্বরে অনেক বেশি OTP অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।")
        }
        console.log(`[DEV OTP] Phone: ${phone} | Code: ${code}`)
        try {
          await sendSms(phone, `Your BEC verification code is ${code}`)
        } catch (error) {
          console.error("ERROR [Better Auth/SMS]: Failed to send SMS OTP:", error)
        }
      },
      sendPasswordResetOTP: async ({ phoneNumber: phone, code }) => {
        const phoneLimit = await checkRateLimit({
          scope: "auth:sms-phone",
          key: phone,
          limit: 5,
          windowMs: 3_600_000,
        })
        if (!phoneLimit.allowed) {
          throw new Error("এই নম্বরে অনেক বেশি OTP অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।")
        }
        console.log(`[DEV RESET OTP] Phone: ${phone} | Code: ${code}`)
        try {
          await sendSms(phone, `Your BEC verification code is ${code}`)
        } catch (error) {
          console.error("ERROR [Better Auth/SMS]: Failed to send reset password SMS OTP:", error)
        }
      },
    }),
  ],
  databaseHooks: {
    verification: {
      create: {
        before: async (verification) => {
          if (verification?.identifier) {
            try {
              const deleted = await db.verification.deleteMany({
                where: {
                  identifier: verification.identifier,
                },
              })
              if (deleted.count > 0) {
                console.log(
                  `[Better Auth/Verification Hook] Cleared ${deleted.count} existing verification record(s) for identifier: ${verification.identifier}`
                )
              }
            } catch (error) {
              console.error(
                `[Better Auth/Verification Hook] Failed to clean existing verification records for identifier ${verification.identifier}:`,
                error
              )
            }
          }
          return { data: verification }
        },
      },
    },
    user: {
      create: {
        before: async (user) => {
          const email = user.email?.toLowerCase().trim()
          if (email && !email.endsWith(`@${PHONE_EMAIL_DOMAIN}`)) {
            const parts = email.split("@")
            const localPart = parts[0] ?? ""
            const domain = parts[1] ?? ""

            if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
              throw new Error(
                "অস্থায়ী বা ডিসপোজেবল ইমেইল ঠিকানা দিয়ে নিবন্ধন অনুমোদিত নয়। অনুগ্রহ করে প্রকৃত ইমেইল ব্যবহার করুন।",
              )
            }

            if (ALIAS_RESTRICTED_DOMAINS.has(domain) && localPart.includes("+")) {
              throw new Error(
                "ইমেইল ঠিকানায় '+' অ্যালিয়াস ব্যবহার করে একাধিক অ্যাকাউন্ট খোলা অনুমোদিত নয়।",
              )
            }
          }
          return { data: user }
        },
        after: async (user) => {
          try {
            // Check if this is a phone-based registration
            const isPhoneRegistration = user.email?.endsWith(
              `@${PHONE_EMAIL_DOMAIN}`
            )

            if (isPhoneRegistration) {
              // Extract phone number from the generated email
              const phone = user.email.replace(`@${PHONE_EMAIL_DOMAIN}`, "")
              await db.user.update({
                where: { id: user.id },
                data: {
                  phoneNumber: phone,
                  phoneNumberVerified: false,
                  emailVerified: true, // Skip email verification for phone users
                  roles: {
                    connectOrCreate: {
                      where: { name: "USER" },
                      create: {
                        name: "USER",
                        code: "USER",
                        description: "Default standard user role",
                        isSystem: true,
                        isAdminAccess: false,
                      },
                    },
                  },
                },
              })
            } else {
              // Auto-verify user if they registered via a valid invitation link
              const hasPendingInvitation = user.email
                ? await db.tenantInvitation.findFirst({
                    where: {
                      email: user.email,
                      status: "PENDING",
                      expiresAt: { gt: new Date() },
                    },
                  })
                : null

              await db.user.update({
                where: { id: user.id },
                data: {
                  ...(hasPendingInvitation ? { emailVerified: true } : {}),
                  roles: {
                    connectOrCreate: {
                      where: { name: "USER" },
                      create: {
                        name: "USER",
                        code: "USER",
                        description: "Default standard user role",
                        isSystem: true,
                        isAdminAccess: false,
                      },
                    },
                  },
                },
              })
            }
          } catch (error) {
            console.error(
              "ERROR [Better Auth/User]: Failed to process user registration:",
              error
            )
          }
        },
      },
    },
    session: {
      create: {
        before: async (session, ctx) => {
          const body = ctx?.body as { rememberMe?: boolean } | undefined
          const rememberMe = body?.rememberMe

          // If rememberMe is not checked, shorten database session lifetime to 7 days
          if (!rememberMe) {
            const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
            return {
              data: {
                ...session,
                expiresAt,
              },
            }
          }

          return { data: session }
        },
        after: async (session) => {
          try {
            const activeSessions = await db.session.findMany({
              where: {
                userId: session.userId,
                expiresAt: { gt: new Date() },
              },
              orderBy: { createdAt: "desc" },
              select: { id: true },
            })

            if (activeSessions.length > MAX_CONCURRENT_SESSIONS_PER_USER) {
              const staleIds = activeSessions
                .slice(MAX_CONCURRENT_SESSIONS_PER_USER)
                .map((s) => s.id)
              await db.session.deleteMany({
                where: { id: { in: staleIds } },
              })
            }
          } catch (err) {
            console.error("[Better Auth/Session] Concurrent session cleanup failed:", err)
          }
        },
      },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 6,
    sendResetPassword: async ({ user, url, token }) => {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      const resetUrl = `${appUrl}/auth/reset-password?token=${token}`

      // Check if this is a phone-based user
      if (user.email?.endsWith(`@${PHONE_EMAIL_DOMAIN}`)) {
        const phone = user.email.replace(`@${PHONE_EMAIL_DOMAIN}`, "")

        try {
          console.log(`[DEV RESET SMS LINK] Phone: ${phone} | Link: ${resetUrl}`)
          await sendSms(phone, `Your BEC password reset link: ${resetUrl}`)
        } catch (error) {
          console.error("ERROR [Better Auth/SMS]: Failed to send reset password SMS link:", error)
        }
        return
      }

      const result = await sendResetPasswordEmail({
        to: user.email,
        name: user.name || "User",
        url: resetUrl,
      })

      if (!result.success) {
        console.error(
          "ERROR [Better Auth/Email]: Failed to send reset password email:",
          result.error
        )
      }
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      console.log(`[Better Auth/Email] sendVerificationEmail triggered for user: ${user.email}`)

      // Skip sending verification email for phone-based registrations
      if (user.email?.endsWith(`@${PHONE_EMAIL_DOMAIN}`)) {
        console.log(`[Better Auth/Email] Skipping verification email for internal phone email: ${user.email}`)
        return
      }

      // Check if user is already verified
      const existingUser = await db.user.findUnique({
        where: { id: user.id },
        select: { emailVerified: true },
      })
      if (existingUser?.emailVerified) {
        console.log(`[Better Auth/Email] Skipping verification email for already verified user: ${user.email}`)
        return
      }

      // Resolve the target origin so email verification stays in the requesting app (tenant vs admin)
      const redirectUrl = new URL(url)
      const existingCallback = redirectUrl.searchParams.get("callbackURL")

      let targetOrigin = ""
      if (existingCallback) {
        try {
          const parsed = new URL(existingCallback)
          targetOrigin = parsed.origin
        } catch {
          // relative path
        }
      }

      if (!targetOrigin) {
        targetOrigin =
          process.env.BETTER_AUTH_URL ||
          process.env.NEXT_PUBLIC_TENANT_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          "http://localhost:3001"
      }

      // Align verification URL's protocol & host with target app
      try {
        const targetUrlObj = new URL(targetOrigin)
        redirectUrl.protocol = targetUrlObj.protocol
        redirectUrl.host = targetUrlObj.host
      } catch (e) {
        // ignore parsing error
      }

      // Set callbackURL so that upon email verification, user is redirected back to that app's sign-in
      const finalCallbackUrl =
        existingCallback && existingCallback.startsWith("http")
          ? existingCallback
          : `${targetOrigin.replace(/\/$/, "")}/auth/sign-in?verified=true`

      redirectUrl.searchParams.set("callbackURL", finalCallbackUrl)

      console.log(`\n============================================================`)
      console.log(`[Better Auth DEV] Email Verification Link for ${user.email}:`)
      console.log(`${redirectUrl.toString()}`)
      console.log(`============================================================\n`)

      console.log(`[Better Auth/Email] Dispatching verification email to ${user.email} with URL: ${redirectUrl.toString()}`)

      const result = await sendVerificationEmail({
        to: user.email,
        name: user.name || "User",
        url: redirectUrl.toString(),
      })

      if (!result.success) {
        console.error(
          "ERROR [Better Auth/Email]: Failed to send verification email:",
          result.error
        )
      } else {
        console.log(`[Better Auth/Email] Verification email successfully sent to ${user.email}`)
      }
    },
  },
  // Better Auth v1.x: trustedOrigins must be a plain string[] or async function returning string[].
  // Wildcards are supported: * matches any segment (e.g. "http://*.localhost:3001").
  // Built as a flat array before the config object to avoid any spread issues.
  trustedOrigins: buildTrustedOrigins(),

  // Better Auth built-in rate limiting backed by shared Upstash/Memory RateLimitStore
  rateLimit: {
    enabled: getRateLimitMode() !== "off",
    window: 60,
    max: 60,
    customStorage: {
      get: async () => null,
      set: async () => {},
      consume: async (key, rule) => {
        const result = await checkRateLimit({
          scope: "better-auth",
          key,
          limit: rule.max,
          windowMs: rule.window * 1000,
        })
        return {
          allowed: result.allowed,
          retryAfter: result.allowed ? null : result.retryAfterSec,
        }
      },
    },
    customRules: {
      "/get-session": false,
      "/sign-in/*": { window: 300, max: 10 },
      "/sign-up/*": { window: 900, max: 5 },
      "/forget-password*": { window: 900, max: 3 },
      "/request-password-reset*": { window: 900, max: 3 },
      "/reset-password*": { window: 900, max: 5 },
      "/send-verification-email": { window: 600, max: 3 },
      "/phone-number/send-otp": { window: 900, max: 3 },
      "/phone-number/request-password-reset": { window: 900, max: 3 },
      "/phone-number/verify": { window: 600, max: 5 },
      "/phone-number/reset-password": { window: 600, max: 5 },
    },
  },

  // Share the session cookie across ALL subdomains (only in production).
  // In development, we disable this so that a host-only cookie is set on the specific
  // subdomain (e.g. test.localhost). Browsers reject cookies with domain=".localhost".
  advanced: {
    ipAddress: {
      ipAddressHeaders:
        process.env.TRUST_CLOUDFLARE === "true"
          ? ["cf-connecting-ip", "true-client-ip", "x-real-ip", "x-forwarded-for"]
          : ["x-real-ip", "x-forwarded-for"],
      ...(process.env.TRUSTED_PROXIES
        ? {
            trustedProxies: process.env.TRUSTED_PROXIES.split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          }
        : {}),
    },
    crossSubDomainCookies: {
      enabled: process.env.NODE_ENV === "production",
      domain: process.env.NODE_ENV === "production"
        ? process.env.COOKIE_DOMAIN ?? undefined
        : undefined,
    },
  },
})

export type Auth = typeof auth
