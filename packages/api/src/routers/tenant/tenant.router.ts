import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  protectedProcedure,
  rbacProcedure,
  tenantMemberProcedure,
  tenantAdminProcedure,
} from "../../trpc"
import {
  bulkTenantActionSchema,
  createTenantSchema,
  deleteTenantSchema,
  getTenantBySlugSchema,
  getTenantSchema,
  listTenantsSchema,
  tenantStatsSchema,
  toggleTenantStatusSchema,
  updateTenantSchema,
  sendInvitationSchema,
  resendInvitationSchema,
  revokeInvitationSchema,
  listInvitationsSchema,
  updateTenantProfileSchema,
} from "./tenant.schema"
import {
  bulkActivateTenants,
  bulkDeactivateTenants,
  bulkDeleteTenants,
  createTenant,
  deleteTenant,
  getTenantById,
  getTenantBySlug,
  getTenantStats,
  listTenants,
  toggleTenantStatus,
  updateTenant,
  sendTenantInvitation,
  listTenantInvitations,
  resendTenantInvitation,
  revokeTenantInvitation,
  getTenantProfile,
  updateTenantProfile,
  listUserTenants,
} from "./tenant.service"

export const tenantRouter = createTRPCRouter({
  /** List all tenants with pagination and filters */
  list: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.READ)
    .input(listTenantsSchema)
    .query(({ ctx, input }) => listTenants(ctx.db, input)),

  /** Fetch tenant stats (total, active, suspended) */
  stats: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.READ)
    .input(tenantStatsSchema)
    .query(({ ctx, input }) => getTenantStats(ctx.db, input)),

  /** Fetch tenant by ID */
  byId: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.READ)
    .input(getTenantSchema)
    .query(({ ctx, input }) => getTenantById(ctx.db, input)),

  /** Fetch tenant by URL slug */
  bySlug: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.READ)
    .input(getTenantBySlugSchema)
    .query(({ ctx, input }) => getTenantBySlug(ctx.db, input)),

  /** Create a new tenant (and optional initial subscription) */
  create: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.CREATE)
    .input(createTenantSchema)
    .mutation(({ ctx, input }) => createTenant(ctx.db, input)),

  /** Update tenant details */
  update: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.UPDATE)
    .input(updateTenantSchema)
    .mutation(({ ctx, input }) => updateTenant(ctx.db, input)),

  /** Toggle tenant active status */
  toggleStatus: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.UPDATE)
    .input(toggleTenantStatusSchema)
    .mutation(({ ctx, input }) => toggleTenantStatus(ctx.db, input)),

  /** Bulk activate tenants */
  bulkActive: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(bulkTenantActionSchema)
    .mutation(({ ctx, input }) => bulkActivateTenants(ctx.db, input)),

  /** Bulk deactivate tenants */
  bulkDeactive: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(bulkTenantActionSchema)
    .mutation(({ ctx, input }) => bulkDeactivateTenants(ctx.db, input)),

  /** Bulk delete tenants */
  bulkDelete: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(bulkTenantActionSchema)
    .mutation(({ ctx, input }) => bulkDeleteTenants(ctx.db, input)),

  /** Delete a single tenant */
  delete: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.DELETE)
    .input(deleteTenantSchema)
    .mutation(({ ctx, input }) => deleteTenant(ctx.db, input)),

  /** Send team invitation */
  sendInvitation: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(sendInvitationSchema)
    .mutation(({ ctx, input }) => sendTenantInvitation(ctx.db, input)),

  /** List team invitations */
  listInvitations: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.READ)
    .input(listInvitationsSchema)
    .query(({ ctx, input }) => listTenantInvitations(ctx.db, input)),

  /** Resend invitation link */
  resendInvitation: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(resendInvitationSchema)
    .mutation(({ ctx, input }) => resendTenantInvitation(ctx.db, input)),

  /** Revoke invitation link */
  revokeInvitation: rbacProcedure(MODULE_KEYS.TENANT, ACTIONS.MANAGE)
    .input(revokeInvitationSchema)
    .mutation(({ ctx, input }) => revokeTenantInvitation(ctx.db, input)),

  /** List all active tenants the current user belongs to (for Tenant Switcher) */
  myTenants: protectedProcedure
    .query(({ ctx }) => listUserTenants(db, ctx.session.user.id)),

  /** Get current tenant profile */
  current: tenantMemberProcedure
    .query(({ ctx }) => getTenantProfile(ctx.db, ctx.tenant.id)),

  /** Update current tenant profile */
  updateCurrent: tenantAdminProcedure
    .input(updateTenantProfileSchema)
    .mutation(({ ctx, input }) => updateTenantProfile(ctx.db, ctx.tenant.id, input)),
})
