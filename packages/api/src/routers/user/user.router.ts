/**
 * User sub-router.
 *
 * Thin tRPC layer — validates input with Zod schemas, then delegates
 * business logic to `user.service.ts`. No raw DB calls here.
 */
import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
  rbacProcedure,
} from "../../trpc"
import { TRPCError } from "@trpc/server"
import { db } from "@workspace/db/main"
import { getUserRbacContext } from "../../utils/rbac"
import {
  createUserSchema,
  deleteUserSchema,
  getUserSchema,
  listUsersSchema,
  updateUserSchema,
  updateUserRolesSchema,
  updateContactSchema,
  usersForSelectionSchema,
  devVerifyEmailSchema,
} from "./user.schema"
import {
  createUser,
  deleteUser,
  getUserById,
  getUsersForSelection,
  getUserStats,
  listUsers,
  updateUser,
  updateUserRoles,
  updateUserContact,
} from "./user.service"

export const userRouter = createTRPCRouter({
  /**
   * Fetch current user's profile, bound roles, and aggregated RBAC permissions.
   */
  me: protectedProcedure.query(async ({ ctx }) => {
    const rbac = ctx.session.user?.id
      ? await getUserRbacContext(db, ctx.session.user.id)
      : { roles: [], permissions: [], isSuperAdmin: false, hasAdminAccess: false }

    return {
      user: ctx.session.user,
      roles: ctx.roles,
      permissions: rbac.permissions,
      isSuperAdmin: rbac.isSuperAdmin,
      hasAdminAccess: rbac.hasAdminAccess,
    }
  }),

  /**
   * Allow current user to update their phone number or email (e.g. to fix typos before verification).
   */
  updateContact: protectedProcedure
    .input(updateContactSchema)
    .mutation(({ ctx, input }) => updateUserContact(db, ctx.session.user.id, input)),

  /**
   * Development-only helper: instant email verification for testing without waiting for email delivery.
   */
  devVerifyEmail: publicProcedure
    .input(devVerifyEmailSchema)
    .mutation(async ({ input }) => {
      if (process.env.NODE_ENV === "production") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only available in development environment",
        })
      }
      const user = await db.user.findUnique({
        where: { email: input.email.toLowerCase().trim() },
      })
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" })
      }
      await db.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      })
      return { success: true }
    }),

  /**
   * Fetch summary statistics for users (total count, delta, verified, pending).
   */
  stats: rbacProcedure(MODULE_KEYS.USER, ACTIONS.READ).query(({ ctx }) =>
    getUserStats(ctx.db),
  ),

  /**
   * Fetch users formatted for selection dropdowns.
   */
  forSelection: rbacProcedure(MODULE_KEYS.USER, ACTIONS.READ)
    .input(usersForSelectionSchema)
    .query(({ ctx, input }) => getUsersForSelection(ctx.db, input)),

  /**
   * Create a new user record.
   */
  create: rbacProcedure(MODULE_KEYS.USER, ACTIONS.CREATE)
    .input(createUserSchema)
    .mutation(({ ctx, input }) => createUser(ctx.db, input)),

  /**
   * List all users with cursor-based or page-offset pagination.
   */
  list: rbacProcedure(MODULE_KEYS.USER, ACTIONS.READ)
    .input(listUsersSchema)
    .query(({ ctx, input }) => listUsers(ctx.db, input)),

  /**
   * Fetch a single user by id.
   */
  byId: rbacProcedure(MODULE_KEYS.USER, ACTIONS.READ)
    .input(getUserSchema)
    .query(({ ctx, input }) => getUserById(ctx.db, input)),

  /**
   * Update a user's profile fields.
   */
  update: rbacProcedure(MODULE_KEYS.USER, ACTIONS.UPDATE)
    .input(updateUserSchema)
    .mutation(({ ctx, input }) => updateUser(ctx.db, input)),

  /**
   * Update a user's assigned roles by role IDs.
   */
  updateRoles: rbacProcedure(MODULE_KEYS.USER, ACTIONS.MANAGE)
    .input(updateUserRolesSchema)
    .mutation(({ ctx, input }) =>
      updateUserRoles(ctx.db, input, { isSuperAdmin: ctx.isSuperAdmin }),
    ),

  /**
   * Permanently delete a user and cascade their sessions/accounts.
   */
  delete: rbacProcedure(MODULE_KEYS.USER, ACTIONS.DELETE)
    .input(deleteUserSchema)
    .mutation(({ ctx, input }) => deleteUser(ctx.db, input)),
})
