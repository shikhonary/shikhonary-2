import {
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import { validateInvitationSchema, acceptInvitationSchema } from "./invitation.schema"
import { validateInvitation, acceptInvitation } from "./invitation.service"

export const invitationRouter = createTRPCRouter({
  /**
   * Validate an invitation token.
   * Public — no auth required. Used to show the invitation details page.
   */
  validate: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "invitation:validate",
        limit: 20,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .input(validateInvitationSchema)
    .query(({ input }) => validateInvitation(input)),

  /**
   * Accept an invitation.
   * Protected — user must be signed in. Creates a TenantMember record.
   */
  accept: protectedProcedure
    .use(
      rateLimitMiddleware({
        scope: "invitation:accept",
        limit: 10,
        windowMs: 300_000,
        key: "user",
      }),
    )
    .input(acceptInvitationSchema)
    .mutation(({ ctx, input }) => acceptInvitation(ctx.session.user.id, input)),
})
