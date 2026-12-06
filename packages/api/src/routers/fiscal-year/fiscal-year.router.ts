import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { z } from "zod"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  createFiscalYearSchema,
  deleteFiscalYearSchema,
  getFiscalYearSchema,
  listFiscalYearsSchema,
  updateFiscalYearSchema,
} from "./fiscal-year.schema"
import {
  createFiscalYear,
  deleteFiscalYear,
  getCurrentFiscalYear,
  getFiscalYearById,
  listFiscalYears,
  updateFiscalYear,
} from "./fiscal-year.service"

export const fiscalYearRouter = createTRPCRouter({
  list: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.READ)
    .input(listFiscalYearsSchema)
    .query(({ ctx, input }) => listFiscalYears(ctx.db, input)),

  byId: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.READ)
    .input(getFiscalYearSchema)
    .query(({ ctx, input }) => getFiscalYearById(ctx.db, input)),

  current: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.READ)
    .input(z.object({ tenantId: z.string().optional() }).optional())
    .query(({ ctx, input }) => getCurrentFiscalYear(ctx.db, input?.tenantId)),

  create: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.CREATE)
    .input(createFiscalYearSchema)
    .mutation(({ ctx, input }) => createFiscalYear(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.UPDATE)
    .input(updateFiscalYearSchema)
    .mutation(({ ctx, input }) => updateFiscalYear(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.FISCAL_YEAR, ACTIONS.DELETE)
    .input(deleteFiscalYearSchema)
    .mutation(({ ctx, input }) => deleteFiscalYear(ctx.db, input)),
})
