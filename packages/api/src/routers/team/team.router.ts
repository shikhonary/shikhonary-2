import {
  createTRPCRouter,
  tenantMemberProcedure,
  tenantAdminProcedure,
} from "../../trpc"
import {
  inviteMemberSchema,
  updateMemberRoleSchema,
  removeMemberSchema,
  revokeInvitationSchema,
  resendInvitationSchema,
} from "./team.schema"
import {
  listTeamMembers,
  listTeamInvitations,
  inviteTeamMember,
  updateTeamMemberRole,
  removeTeamMember,
  revokeTeamInvitation,
  resendTeamInvitation,
} from "./team.service"

export const teamRouter = createTRPCRouter({
  /** List all active members of the tenant workspace */
  listMembers: tenantMemberProcedure.query(({ ctx }) =>
    listTeamMembers(ctx.db, ctx.tenant.id)
  ),

  /** List pending member invitations */
  listInvitations: tenantAdminProcedure.query(({ ctx }) =>
    listTeamInvitations(ctx.db, ctx.tenant.id)
  ),

  /** Send a new team invitation with specified TenantRole */
  invite: tenantAdminProcedure
    .input(inviteMemberSchema)
    .mutation(({ ctx, input }) =>
      inviteTeamMember(ctx.db, ctx.tenant, ctx.session.user, input)
    ),

  /** Change an existing member's role (e.g. TEACHER <-> ADMIN <-> OPERATOR) */
  updateRole: tenantAdminProcedure
    .input(updateMemberRoleSchema)
    .mutation(({ ctx, input }) =>
      updateTeamMemberRole(ctx.db, ctx.tenant.id, ctx.membership, input)
    ),

  /** Remove a member from the tenant workspace */
  removeMember: tenantAdminProcedure
    .input(removeMemberSchema)
    .mutation(({ ctx, input }) =>
      removeTeamMember(ctx.db, ctx.tenant.id, ctx.membership, input)
    ),

  /** Revoke/cancel a pending invitation */
  revokeInvitation: tenantAdminProcedure
    .input(revokeInvitationSchema)
    .mutation(({ ctx, input }) =>
      revokeTeamInvitation(ctx.db, ctx.tenant.id, input)
    ),

  /** Resend an invitation email */
  resendInvitation: tenantAdminProcedure
    .input(resendInvitationSchema)
    .mutation(({ ctx, input }) =>
      resendTeamInvitation(ctx.db, ctx.tenant, ctx.session.user, input)
    ),
})
