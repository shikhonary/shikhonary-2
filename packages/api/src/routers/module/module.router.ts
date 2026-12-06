import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  createModuleSchema,
  deleteModuleSchema,
  getModuleSchema,
  listModulesSchema,
  toggleModuleActiveSchema,
  updateModuleSchema,
} from "./module.schema"
import {
  createModule,
  deleteModule,
  getModuleById,
  getModuleStats,
  listModules,
  syncSystemModuleCatalog,
  toggleModuleActive,
  updateModule,
} from "./module.service"

export const moduleRouter = createTRPCRouter({
  list: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.READ)
    .input(listModulesSchema)
    .query(({ ctx, input }) => listModules(ctx.db, input)),

  stats: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.READ)
    .query(({ ctx }) => getModuleStats(ctx.db)),

  byId: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.READ)
    .input(getModuleSchema)
    .query(({ ctx, input }) => getModuleById(ctx.db, input)),

  create: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.CREATE)
    .input(createModuleSchema)
    .mutation(({ ctx, input }) => createModule(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.UPDATE)
    .input(updateModuleSchema)
    .mutation(({ ctx, input }) => updateModule(ctx.db, input)),

  toggleActive: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.UPDATE)
    .input(toggleModuleActiveSchema)
    .mutation(({ ctx, input }) => toggleModuleActive(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.DELETE)
    .input(deleteModuleSchema)
    .mutation(({ ctx, input }) => deleteModule(ctx.db, input)),

  syncCatalog: rbacProcedure(MODULE_KEYS.MODULE, ACTIONS.MANAGE)
    .mutation(({ ctx }) => syncSystemModuleCatalog(ctx.db)),
})
