import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  getAdminStats,
  getSubscriptionStatusDistribution,
  getRecentSubscriptions,
} from "./dashboard.service"

export const dashboardRouter = createTRPCRouter({
  getStats: rbacProcedure(MODULE_KEYS.DASHBOARD, ACTIONS.READ).query(({ ctx }) =>
    getAdminStats(ctx.db),
  ),
  getSubscriptionStatusDistribution: rbacProcedure(
    MODULE_KEYS.DASHBOARD,
    ACTIONS.READ,
  ).query(({ ctx }) => getSubscriptionStatusDistribution(ctx.db)),
  getRecentSubscriptions: rbacProcedure(
    MODULE_KEYS.DASHBOARD,
    ACTIONS.READ,
  ).query(({ ctx }) => getRecentSubscriptions(ctx.db)),
})
