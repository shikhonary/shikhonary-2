import { z } from "zod"
import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import {
  createTRPCRouter,
  protectedProcedure,
  rbacProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import { db } from "@workspace/db/main"
import {
  submitTenantApplicationSchema,
  listTenantApplicationsSchema,
  rejectTenantApplicationSchema,
} from "./tenant-application.schema"
import {
  submitTenantApplication,
  getMyTenantApplication,
  listTenantApplications,
  getTenantApplicationById,
  getTenantApplicationStats,
  rejectTenantApplication,
} from "./tenant-application.service"

export const tenantApplicationRouter = createTRPCRouter({
  /** Submit or update a minimal tenant onboarding application (any authenticated user) */
  submit: protectedProcedure
    .use(
      rateLimitMiddleware({
        scope: "tenant-application:submit",
        limit: 5,
        windowMs: 600_000,
        key: "user",
      }),
    )
    .input(submitTenantApplicationSchema)
    .mutation(({ ctx, input }) => submitTenantApplication(db, ctx.session.user.id, input)),

  /** Get current authenticated user's latest onboarding application status */
  myStatus: protectedProcedure.query(({ ctx }) =>
    getMyTenantApplication(db, ctx.session.user.id)
  ),

  /** Admin: List all tenant onboarding applications */
  list: rbacProcedure(MODULE_KEYS.TENANT_APPLICATION, ACTIONS.READ)
    .input(listTenantApplicationsSchema)
    .query(({ ctx, input }) => listTenantApplications(ctx.db, input)),

  /** Admin: Get stats (total, pending, approved, rejected) */
  stats: rbacProcedure(MODULE_KEYS.TENANT_APPLICATION, ACTIONS.READ).query(({ ctx }) =>
    getTenantApplicationStats(ctx.db),
  ),

  /** Admin: Get single application details */
  byId: rbacProcedure(MODULE_KEYS.TENANT_APPLICATION, ACTIONS.READ)
    .input(z.object({ id: z.string().min(1) }))
    .query(({ ctx, input }) => getTenantApplicationById(ctx.db, input.id)),

  /** Admin: Reject application with reason */
  reject: rbacProcedure(MODULE_KEYS.TENANT_APPLICATION, ACTIONS.MANAGE)
    .input(rejectTenantApplicationSchema)
    .mutation(({ ctx, input }) =>
      rejectTenantApplication(ctx.db, ctx.session.user.id, input)
    ),
})
