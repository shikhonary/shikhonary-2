import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  publicProcedure,
  tenantAdminProcedure,
  rbacProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import {
  getReferralStatsSchema,
  invitePeerSchema,
  listReferralsSchema,
  validateReferralCodeSchema,
} from "./referral.schema"
import {
  getOrCreateTenantReferralCode,
  getReferralStats,
  invitePeerInstitution,
  listTenantReferrals,
  validateReferralCode,
} from "./referral.service"

export const referralRouter = createTRPCRouter({
  /** Get or generate current tenant's unique referral code & share link */
  getMyCode: tenantAdminProcedure.query(({ ctx }) =>
    getOrCreateTenantReferralCode(ctx.db, ctx.tenant.id)
  ),

  /** Get referral program metrics for current tenant */
  getStats: tenantAdminProcedure
    .input(getReferralStatsSchema)
    .query(({ ctx }) => getReferralStats(ctx.db, ctx.tenant.id)),

  /** List institutions referred by current tenant */
  getHistory: tenantAdminProcedure
    .input(listReferralsSchema)
    .query(({ ctx, input }) => listTenantReferrals(ctx.db, ctx.tenant.id, input)),

  /** Directly invite a peer institution / create referral lead */
  invitePeer: tenantAdminProcedure
    .use(
      rateLimitMiddleware({
        scope: "referral:invite-peer",
        limit: 10,
        windowMs: 600_000,
        key: "tenant",
      }),
    )
    .input(invitePeerSchema)
    .mutation(({ ctx, input }) =>
      invitePeerInstitution(ctx.db, ctx.tenant.id, input)
    ),

  /** Validate a referral code (used by Admin creation form or public lead form) */
  validateCode: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "referral:validate-code",
        limit: 20,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .input(validateReferralCodeSchema)
    .query(({ input }) => validateReferralCode(db, input)),

  /** Admin platform-wide referral metrics and overview */
  getAdminOverview: rbacProcedure(MODULE_KEYS.REFERRAL, ACTIONS.READ).query(async ({ ctx }) => {
    const [totalReferrals, activeReferrals, pendingReferrals, totalCodes, recentReferrals] =
      await Promise.all([
        ctx.db.referral.count(),
        ctx.db.referral.count({ where: { status: "REWARDED" } }),
        ctx.db.referral.count({ where: { status: "PENDING" } }),
        ctx.db.referralCode.count({ where: { isActive: true } }),
        ctx.db.referral.findMany({
          take: 15,
          orderBy: { createdAt: "desc" },
          include: {
            referrerTenant: { select: { id: true, name: true, nameBn: true } },
            referredTenant: { select: { id: true, name: true, nameBn: true } },
          },
        }),
      ])

    const baseUrl =
      process.env.NEXT_PUBLIC_TENANT_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3001"
    const platformInviteLink = `${baseUrl.replace(/\/$/, "")}/onboarding`

    return {
      totalReferrals,
      activeReferrals,
      pendingReferrals,
      totalCodes,
      platformInviteLink,
      recentReferrals,
    }
  }),
})
