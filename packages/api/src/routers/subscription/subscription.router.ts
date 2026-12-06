import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import {
  createTRPCRouter,
  rbacProcedure,
  tenantMemberProcedure,
  tenantAdminProcedure,
  tenantOwnerProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import {
  cancelSubscriptionSchema,
  changeSubscriptionPlanSchema,
  createSubscriptionSchema,
  deleteSubscriptionSchema,
  getSubscriptionByTenantSchema,
  getSubscriptionSchema,
  listSubscriptionsSchema,
  requestPlanChangeSchema,
  updateSubscriptionSchema,
} from "./subscription.schema"
import {
  cancelSubscription,
  changeSubscriptionPlan,
  createSubscription,
  deleteSubscription,
  getSubscriptionById,
  getSubscriptionByTenantId,
  getSubscriptionStats,
  getTenantInvoices,
  getTenantSubscriptionDetails,
  listSubscriptions,
  tenantChangeSubscriptionPlan,
  updateSubscription,
} from "./subscription.service"
import { listSubscriptionPlans } from "../subscription-plan/subscription-plan.service"

export const subscriptionRouter = createTRPCRouter({
  // ── Tenant Member Procedures ──
  getMySubscription: tenantMemberProcedure.query(({ ctx }) =>
    getTenantSubscriptionDetails(ctx.db, ctx.tenant.id, ctx.tenantDb)
  ),

  listAvailablePlans: tenantMemberProcedure.query(({ ctx }) =>
    listSubscriptionPlans(ctx.db, { isActive: true, limit: 20 })
  ),

  getMyInvoices: tenantAdminProcedure.query(({ ctx }) =>
    getTenantInvoices(ctx.db, ctx.tenant.id)
  ),

  requestPlanChange: tenantOwnerProcedure
    .use(
      rateLimitMiddleware({
        scope: "subscription:plan-change",
        limit: 5,
        windowMs: 300_000,
        key: "tenant",
      }),
    )
    .input(requestPlanChangeSchema)
    .mutation(({ ctx, input }) =>
      tenantChangeSubscriptionPlan(ctx.db, ctx.tenant.id, ctx.session.user.id, input)
    ),

  // ── Admin Procedures ──
  list: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.READ)
    .input(listSubscriptionsSchema)
    .query(({ ctx, input }) => listSubscriptions(ctx.db, input)),

  byId: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.READ)
    .input(getSubscriptionSchema)
    .query(({ ctx, input }) => getSubscriptionById(ctx.db, input)),

  byTenantId: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.READ)
    .input(getSubscriptionByTenantSchema)
    .query(({ ctx, input }) => getSubscriptionByTenantId(ctx.db, input)),

  stats: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.READ)
    .query(({ ctx }) => getSubscriptionStats(ctx.db)),

  create: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.CREATE)
    .input(createSubscriptionSchema)
    .mutation(({ ctx, input }) => createSubscription(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.UPDATE)
    .input(updateSubscriptionSchema)
    .mutation(({ ctx, input }) => updateSubscription(ctx.db, input)),

  changePlan: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.MANAGE)
    .input(changeSubscriptionPlanSchema)
    .mutation(({ ctx, input }) => changeSubscriptionPlan(ctx.db, input)),

  cancel: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.MANAGE)
    .input(cancelSubscriptionSchema)
    .mutation(({ ctx, input }) => cancelSubscription(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.SUBSCRIPTION, ACTIONS.DELETE)
    .input(deleteSubscriptionSchema)
    .mutation(({ ctx, input }) => deleteSubscription(ctx.db, input)),
})

