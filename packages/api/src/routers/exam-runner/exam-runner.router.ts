import { createTRPCRouter, publicProcedure, rateLimitMiddleware } from "../../trpc"
import {
  getExamLobbySchema,
  heartbeatSchema,
  logExamViolationSchema,
  saveExamAnswerSchema,
  startExamAttemptSchema,
  submitExamAttemptSchema,
} from "./exam-runner.schema"
import {
  examHeartbeat,
  getExamLobby,
  logExamViolation,
  saveExamAnswer,
  startExamAttempt,
  submitExamAttempt,
} from "./exam-runner.service"

export const examRunnerRouter = createTRPCRouter({
  getLobby: publicProcedure
    .input(getExamLobbySchema)
    .use(
      rateLimitMiddleware<{ tenantSlug?: string; examCode?: string }>({
        scope: "exam:lobby",
        limit: 150,
        windowMs: 60_000,
        key: ({ ip, input }) => `${ip}:${input.tenantSlug ?? ""}:${input.examCode ?? ""}`,
      }),
    )
    .query(({ input }) => getExamLobby(input)),

  startAttempt: publicProcedure
    .input(startExamAttemptSchema)
    .use(
      rateLimitMiddleware<{
        tenantSlug?: string
        examCode?: string
        studentIdentifier?: string
      }>([
        {
          scope: "exam:start:ip-exam",
          limit: 150,
          windowMs: 60_000,
          key: ({ ip, input }) => `${ip}:${input.tenantSlug ?? ""}:${input.examCode ?? ""}`,
        },
        {
          scope: "exam:start:student",
          limit: 5,
          windowMs: 300_000,
          key: ({ input }) =>
            input.studentIdentifier
              ? `${input.tenantSlug ?? ""}:${input.examCode ?? ""}:${input.studentIdentifier.toLowerCase()}`
              : null,
          message:
            "এই পরিচয় ব্যবহার করে খুব দ্রুত অনেকবার পরীক্ষা শুরুর চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।",
        },
      ]),
    )
    .mutation(({ ctx, input }) => {
      const ipAddress =
        ctx.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        ctx.headers.get("x-real-ip") ??
        null
      const userAgent = ctx.headers.get("user-agent") ?? null
      return startExamAttempt(input, { ipAddress, userAgent })
    }),

  saveAnswer: publicProcedure
    .input(saveExamAnswerSchema)
    .use(
      rateLimitMiddleware<{ attemptToken?: string; attemptId?: string }>({
        scope: "exam:save-answer",
        limit: 60,
        windowMs: 60_000,
        key: ({ ip, input }) => input.attemptToken || input.attemptId || ip,
      }),
    )
    .mutation(({ input }) => saveExamAnswer(input)),

  logViolation: publicProcedure
    .input(logExamViolationSchema)
    .use(
      rateLimitMiddleware<{ attemptToken?: string; attemptId?: string }>({
        scope: "exam:violation",
        limit: 20,
        windowMs: 60_000,
        key: ({ ip, input }) => input.attemptToken || input.attemptId || ip,
      }),
    )
    .mutation(({ input }) => logExamViolation(input)),

  heartbeat: publicProcedure
    .input(heartbeatSchema)
    .use(
      rateLimitMiddleware<{ attemptToken?: string; attemptId?: string }>({
        scope: "exam:heartbeat",
        limit: 6,
        windowMs: 60_000,
        key: ({ ip, input }) => input.attemptToken || input.attemptId || ip,
      }),
    )
    .query(({ input }) => examHeartbeat(input)),

  submitAttempt: publicProcedure
    .input(submitExamAttemptSchema)
    .use(
      rateLimitMiddleware<{ attemptToken?: string; attemptId?: string }>({
        scope: "exam:submit",
        limit: 5,
        windowMs: 60_000,
        key: ({ ip, input }) => input.attemptToken || input.attemptId || ip,
      }),
    )
    .mutation(({ input }) => submitExamAttempt(input)),
})
