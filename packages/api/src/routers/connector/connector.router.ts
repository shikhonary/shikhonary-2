import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createConnectorSchema,
  deleteConnectorSchema,
  getConnectorSchema,
  listConnectorsSchema,
  updateConnectorSchema,
  bulkDeleteConnectorsSchema,
  importConnectorsSchema,
  connectorsStatsSchema,
} from "./connector.schema"
import {
  createConnector,
  deleteConnector,
  getConnectorById,
  listConnectors,
  updateConnector,
  bulkDeleteConnectors,
  importConnectors,
  getConnectorsStats,
  bulkToggleConnectorActive,
} from "./connector.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const connectorRouter = createTRPCRouter({
  list: qRbac.read
    .input(listConnectorsSchema)
    .query(({ ctx, input }) => listConnectors(ctx.db, input)),

  stats: qRbac.read
    .input(connectorsStatsSchema.optional())
    .query(({ ctx, input }) => getConnectorsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getConnectorSchema)
    .query(({ ctx, input }) => getConnectorById(ctx.db, input)),

  create: qRbac.create
    .input(createConnectorSchema)
    .mutation(({ ctx, input }) => createConnector(ctx.db, input)),

  update: qRbac.update
    .input(updateConnectorSchema)
    .mutation(({ ctx, input }) => updateConnector(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteConnectorSchema)
    .mutation(({ ctx, input }) => deleteConnector(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteConnectorsSchema)
    .mutation(({ ctx, input }) => bulkDeleteConnectors(ctx.db, input)),

  import: qRbac.manage
    .input(importConnectorsSchema)
    .mutation(({ ctx, input }) => importConnectors(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleConnectorActive(ctx.db, input)),
})
