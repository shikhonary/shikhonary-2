import { z } from "zod"
import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  getAdminStats,
  getOperationalSummary,
  getAnalyticsOverview,
  getSubscriptionStatusDistribution,
  getRecentSubscriptions,
} from "./dashboard.service"

export const dashboardRouter = createTRPCRouter({
  getStats: rbacProcedure(MODULE_KEYS.DASHBOARD, ACTIONS.READ).query(({ ctx }) =>
    getAdminStats(ctx.db),
  ),
  getOperationalSummary: rbacProcedure(MODULE_KEYS.DASHBOARD, ACTIONS.READ).query(({ ctx }) =>
    getOperationalSummary(ctx.db),
  ),
  getAnalyticsOverview: rbacProcedure(MODULE_KEYS.DASHBOARD, ACTIONS.READ)
    .input(z.object({ months: z.number().int().min(1).max(12).default(6) }).optional())
    .query(({ ctx, input }) => getAnalyticsOverview(ctx.db, input?.months ?? 6)),
  getSubscriptionStatusDistribution: rbacProcedure(
    MODULE_KEYS.DASHBOARD,
    ACTIONS.READ,
  ).query(({ ctx }) => getSubscriptionStatusDistribution(ctx.db)),
  getRecentSubscriptions: rbacProcedure(
    MODULE_KEYS.DASHBOARD,
    ACTIONS.READ,
  ).query(({ ctx }) => getRecentSubscriptions(ctx.db)),
})
