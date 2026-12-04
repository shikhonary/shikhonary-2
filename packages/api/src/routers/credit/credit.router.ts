import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  publicProcedure,
  tenantMemberProcedure,
  tenantAdminProcedure,
  tenantOwnerProcedure,
} from "../../trpc"
import {
  listCreditTransactionsSchema,
  estimatePaperCostSchema,
  purchaseCreditPackSchema,
} from "./credit.schema"
import {
  getTenantCreditBalance,
  listTenantCreditTransactions,
  getQuestionTypePricing,
  estimatePaperCost,
  listCreditPacks,
  purchaseCreditPack,
} from "./credit.service"

export const creditRouter = createTRPCRouter({
  getBalance: tenantMemberProcedure.query(({ ctx }) =>
    getTenantCreditBalance(ctx.db, ctx.tenant.id)
  ),

  listPacks: tenantMemberProcedure.query(({ ctx }) => listCreditPacks(ctx.db)),

  purchasePack: tenantOwnerProcedure
    .input(purchaseCreditPackSchema)
    .mutation(({ ctx, input }) =>
      purchaseCreditPack(ctx.db, ctx.tenant.id, input)
    ),

  getTransactions: tenantAdminProcedure
    .input(listCreditTransactionsSchema)
    .query(({ ctx, input }) =>
      listTenantCreditTransactions(ctx.db, ctx.tenant.id, input)
    ),

  getPricing: tenantMemberProcedure.query(({ ctx }) =>
    getQuestionTypePricing(ctx.db)
  ),

  getPublicPricing: publicProcedure.query(() =>
    getQuestionTypePricing(db)
  ),

  listPublicPacks: publicProcedure.query(() =>
    listCreditPacks(db)
  ),

  estimateCost: tenantMemberProcedure
    .input(estimatePaperCostSchema)
    .mutation(({ ctx, input }) =>
      estimatePaperCost(ctx.db, input)
    ),
})
