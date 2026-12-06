import { z } from "zod"

export const onlineExamStatusSchema = z.enum([
  "DRAFT",
  "SCHEDULED",
  "LIVE",
  "ENDED",
  "ARCHIVED",
])

export const listOnlineExamsSchema = z.object({
  status: onlineExamStatusSchema.optional(),
  classId: z.string().min(1).optional(),
  search: z.string().trim().optional(),
  sort: z.enum(["All", "newest", "oldest", "title_asc", "title_desc"]).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
})

export const getOnlineExamByIdSchema = z.object({
  id: z.string().min(1),
})

export const requiredStudentFieldsSchema = z.object({
  batchName: z.boolean().default(false),
  institution: z.boolean().default(false),
  guardianPhone: z.boolean().default(false),
})

export const questionDisplayModeSchema = z.enum(["ONE_BY_ONE", "ALL_AT_ONCE"])

export const createOnlineExamSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(200),
    description: z.string().trim().max(1000).optional(),
    questionPaperId: z.string().min(1).optional(),
    classId: z.string().min(1).optional(),
    className: z.string().trim().optional(),
    subjectId: z.string().min(1).optional(),
    autoPickMcqCount: z.number().int().min(1).max(200).default(20),
    mcqIds: z.array(z.string().min(1)).optional(),
    marksPerQuestion: z.number().positive().default(1),
    passcode: z.string().trim().max(50).optional().nullable(),
    startTime: z.date().optional().nullable(),
    endTime: z.date().optional().nullable(),
    durationMinutes: z.number().int().min(1).max(360).default(30),
    passMarks: z.number().min(0).default(0),
    negativeMarking: z.boolean().default(false),
    negativeMarkPerWrong: z.number().min(0).max(10).default(0.25),
    questionDisplayMode: questionDisplayModeSchema.default("ONE_BY_ONE"),
    noBacktracking: z.boolean().default(false),
    enableWatermark: z.boolean().default(true),
    enableDeviceLock: z.boolean().default(false),
    showLeaderboard: z.boolean().default(false),
    restrictToRoster: z.boolean().default(false),
    allowedIdentifiers: z.array(z.string().trim().min(1)).default([]),
    requiredStudentFields: requiredStudentFieldsSchema.default({
      batchName: false,
      institution: false,
      guardianPhone: false,
    }),
    shuffleQuestions: z.boolean().default(true),
    shuffleOptions: z.boolean().default(true),
    maxAttempts: z.number().int().min(1).max(10).default(1),
    requireFullscreen: z.boolean().default(true),
    maxTabSwitches: z.number().int().min(0).max(50).default(3),
    autoSubmitOnViolation: z.boolean().default(true),
    disableCopyPaste: z.boolean().default(true),
    showResultImmediately: z.boolean().default(true),
    showCorrectAnswers: z.boolean().default(false),
    publishImmediately: z.boolean().default(false),
  })
  .refine(
    (data) =>
      Boolean(data.questionPaperId) ||
      Boolean(data.subjectId) ||
      (data.mcqIds && data.mcqIds.length > 0),
    {
      message: "Select an MCQ Question Paper, a Subject, or MCQ questions.",
    },
  )
  .refine(
    (data) =>
      !(data.startTime && data.endTime && data.endTime <= data.startTime),
    {
      message: "End time must be after start time.",
    },
  )

export const updateOnlineExamSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  passcode: z.string().trim().max(50).optional().nullable(),
  startTime: z.date().optional().nullable(),
  endTime: z.date().optional().nullable(),
  durationMinutes: z.number().int().min(1).max(360).optional(),
  passMarks: z.number().min(0).optional(),
  negativeMarking: z.boolean().optional(),
  negativeMarkPerWrong: z.number().min(0).max(10).optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  maxAttempts: z.number().int().min(1).max(10).optional(),
  requireFullscreen: z.boolean().optional(),
  maxTabSwitches: z.number().int().min(0).max(50).optional(),
  autoSubmitOnViolation: z.boolean().optional(),
  disableCopyPaste: z.boolean().optional(),
  showResultImmediately: z.boolean().optional(),
  showCorrectAnswers: z.boolean().optional(),
})

export const examIdInputSchema = z.object({
  id: z.string().min(1),
})

export const browseMcqsSchema = z.object({
  subjectId: z.string().min(1).optional(),
  chapterId: z.string().min(1).optional(),
  mcqType: z.string().trim().optional(),
  board: z.string().trim().optional(),
  source: z.string().trim().optional(),
  ownership: z.enum(["ALL", "OWN", "GLOBAL"]).default("ALL"),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  sort: z.enum(["newest", "oldest", "popular"]).default("newest"),
  search: z.string().trim().max(120).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(30).default(20),
})

export const getMcqFilterOptionsSchema = z.object({
  subjectId: z.string().min(1).optional(),
})

export const replaceExamMcqsSchema = z.object({
  examId: z.string().min(1),
  mcqIds: z.array(z.string().min(1)).min(1, "Select at least one MCQ."),
  marksPerQuestion: z.number().positive().default(1),
})

export const randomMcqIdsSchema = z.object({
  subjectId: z.string().min(1).optional(),
  count: z.number().int().min(1).max(100).default(20),
})

export const removeExamQuestionSchema = z.object({
  examId: z.string().min(1),
  questionId: z.string().min(1),
})

