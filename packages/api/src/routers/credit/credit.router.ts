import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  publicProcedure,
  tenantMemberProcedure,
  tenantAdminProcedure,
  tenantOwnerProcedure,
  rateLimitMiddleware,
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
    .use(
      rateLimitMiddleware({
        scope: "credit:purchase-pack",
        limit: 5,
        windowMs: 300_000,
        key: "tenant",
        message: "অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করে পুনরায় ক্রেডিট প্যাক কেনার চেষ্টা করুন।",
      }),
    )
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
    .use(
      rateLimitMiddleware({
        scope: "credit:estimate-cost",
        limit: 30,
        windowMs: 60_000,
        key: "user",
      }),
    )
    .input(estimatePaperCostSchema)
    .mutation(({ ctx, input }) =>
      estimatePaperCost(ctx.db, input)
    ),
})
