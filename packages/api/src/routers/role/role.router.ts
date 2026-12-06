/**
 * Role sub-router.
 *
 * Thin tRPC layer — delegates business logic to `role.service.ts`.
 * No raw DB calls here.
 */
import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  createRoleSchema,
  deleteRoleSchema,
  getRoleSchema,
  listRolesSchema,
  roleForSelectionSchema,
  updateRolePermissionsSchema,
  updateRoleSchema,
} from "./role.schema"
import {
  createRole,
  deleteRole,
  getRoleById,
  getRolePermissions,
  getRolesForSelection,
  listRoles,
  updateRole,
  updateRolePermissions,
} from "./role.service"

export const roleRouter = createTRPCRouter({
  /**
   * Fetch all roles for selection inputs, with optional name/code filter.
   */
  forSelection: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.READ)
    .input(roleForSelectionSchema)
    .query(({ ctx, input }) => getRolesForSelection(ctx.db, input)),

  /**
   * List all roles with cursor-based pagination and optional search filter.
   */
  list: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.READ)
    .input(listRolesSchema)
    .query(({ ctx, input }) => listRoles(ctx.db, input)),

  /**
   * Fetch a single role by ID.
   */
  byId: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.READ)
    .input(getRoleSchema)
    .query(({ ctx, input }) => getRoleById(ctx.db, input)),

  /**
   * Fetch permission matrix for a specific role.
   */
  permissions: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.READ)
    .input(getRoleSchema)
    .query(({ ctx, input }) => getRolePermissions(ctx.db, input.id)),

  /**
   * Replace permission matrix for a specific role.
   */
  updatePermissions: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.MANAGE)
    .input(updateRolePermissionsSchema)
    .mutation(({ ctx, input }) =>
      updateRolePermissions(ctx.db, input, {
        userId: ctx.session.user.id,
        isSuperAdmin: ctx.isSuperAdmin,
        actorRoleIds: ctx.rbacRoles.map((r) => r.id),
      }),
    ),

  /**
   * Create a new role.
   */
  create: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.CREATE)
    .input(createRoleSchema)
    .mutation(({ ctx, input }) => createRole(ctx.db, input)),

  /**
   * Update an existing role.
   */
  update: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.UPDATE)
    .input(updateRoleSchema)
    .mutation(({ ctx, input }) => updateRole(ctx.db, input)),

  /**
   * Delete a role.
   */
  delete: rbacProcedure(MODULE_KEYS.ROLE, ACTIONS.DELETE)
    .input(deleteRoleSchema)
    .mutation(({ ctx, input }) => deleteRole(ctx.db, input)),
})
