import { createTRPCRouter, publicProcedure } from "../../trpc"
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
    .query(({ input }) => getExamLobby(input)),

  startAttempt: publicProcedure
    .input(startExamAttemptSchema)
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
    .mutation(({ input }) => saveExamAnswer(input)),

  logViolation: publicProcedure
    .input(logExamViolationSchema)
    .mutation(({ input }) => logExamViolation(input)),

  heartbeat: publicProcedure
    .input(heartbeatSchema)
    .query(({ input }) => examHeartbeat(input)),

  submitAttempt: publicProcedure
    .input(submitExamAttemptSchema)
    .mutation(({ input }) => submitExamAttempt(input)),
})
