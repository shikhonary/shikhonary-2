import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  protectedProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import { createQuestionReportSchema } from "./question-report.schema"
import { createQuestionReport } from "./question-report.service"

export const questionReportRouter = createTRPCRouter({
  createReport: protectedProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-report:create",
        limit: 10,
        windowMs: 600_000,
        key: "user",
      }),
    )
    .input(createQuestionReportSchema)
    .mutation(({ ctx, input }) =>
      createQuestionReport(db, input, ctx.session?.user?.id)
    ),
})
