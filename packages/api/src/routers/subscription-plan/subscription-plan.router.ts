import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import { createTRPCRouter, publicProcedure, rbacProcedure } from "../../trpc"
import {
  createSubscriptionPlanSchema,
  deleteSubscriptionPlanSchema,
  getSubscriptionPlanSchema,
  listSubscriptionPlansSchema,
  updateSubscriptionPlanSchema,
} from "./subscription-plan.schema"
import {
  createSubscriptionPlan,
  deleteSubscriptionPlan,
  getSubscriptionPlanById,
  listSelectionSubscriptionPlans,
  listSubscriptionPlans,
  updateSubscriptionPlan,
} from "./subscription-plan.service"

export const subscriptionPlanRouter = createTRPCRouter({
  /** Public endpoint for pricing / signup UI */
  listPublic: publicProcedure
    .input(listSubscriptionPlansSchema)
    .query(({ input }) => listSubscriptionPlans(db, { ...input, isActive: true })),

  /** Selection endpoint for forms */
  forSelection: publicProcedure
    .query(() => listSelectionSubscriptionPlans(db)),

  /** Admin list endpoint */
  list: rbacProcedure(MODULE_KEYS.SUBSCRIPTION_PLAN, ACTIONS.READ)
    .input(listSubscriptionPlansSchema)
    .query(({ ctx, input }) => listSubscriptionPlans(ctx.db, input)),

  /** Fetch plan by ID */
  byId: publicProcedure
    .input(getSubscriptionPlanSchema)
    .query(({ input }) => getSubscriptionPlanById(db, input)),

  /** Create subscription plan */
  create: rbacProcedure(MODULE_KEYS.SUBSCRIPTION_PLAN, ACTIONS.CREATE)
    .input(createSubscriptionPlanSchema)
    .mutation(({ ctx, input }) => createSubscriptionPlan(ctx.db, input)),

  /** Update subscription plan */
  update: rbacProcedure(MODULE_KEYS.SUBSCRIPTION_PLAN, ACTIONS.UPDATE)
    .input(updateSubscriptionPlanSchema)
    .mutation(({ ctx, input }) => updateSubscriptionPlan(ctx.db, input)),

  /** Delete subscription plan */
  delete: rbacProcedure(MODULE_KEYS.SUBSCRIPTION_PLAN, ACTIONS.DELETE)
    .input(deleteSubscriptionPlanSchema)
    .mutation(({ ctx, input }) => deleteSubscriptionPlan(ctx.db, input)),
})
