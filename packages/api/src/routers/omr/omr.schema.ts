import { z } from "zod"

export const omrOptionSchema = z.enum(["ক", "খ", "গ", "ঘ"])
export type OmrOptionLetter = z.infer<typeof omrOptionSchema>

export const omrAnswerKeyMapSchema = z.record(z.string(), omrOptionSchema)

export const omrSubjectRangeSchema = z.object({
  subjectName: z.string(),
  startQuestion: z.number().int().min(1),
  endQuestion: z.number().int().min(1),
  questionCount: z.number().int().min(1),
  marksPerQuestion: z.number().min(0.25).max(20),
  questionsToAttempt: z.number().int().min(1).nullable().optional(),
})
export type OmrSubjectRangeMeta = z.infer<typeof omrSubjectRangeSchema>

export const omrAnswerKeyBundleSchema = z.object({
  default: omrAnswerKeyMapSchema.default({}),
  sets: z.record(z.string(), omrAnswerKeyMapSchema).optional(),
  questionMarks: z.record(z.string(), z.number().min(0.25).max(20)).optional(),
  subjectRanges: z.array(omrSubjectRangeSchema).optional(),
})
export type OmrAnswerKeyBundle = z.infer<typeof omrAnswerKeyBundleSchema>

export const createOmrSessionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  sourceType: z.enum(["QUESTION_PAPER", "ONLINE_EXAM", "CUSTOM"]),
  questionPaperId: z.string().optional().nullable(),
  onlineExamId: z.string().optional().nullable(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(4),
  totalQuestions: z.number().int().min(1).max(100).optional(),
  hasRollNumber: z.boolean().default(true),
  hasSetCode: z.boolean().default(false),
  answerKey: omrAnswerKeyBundleSchema.optional(),
  marksPerCorrect: z.number().min(0.25).max(20).default(1),
  negativeMarking: z.boolean().default(false),
  negativeMarkPerWrong: z.number().min(0).max(10).default(0.25),
  passMarks: z.number().min(0).default(0),
})

export const listOmrSessionsSchema = z.object({
  search: z.string().optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(12),
})

export const getOmrSessionSchema = z.object({
  id: z.string().min(1),
})

export const updateOmrAnswerKeySchema = z.object({
  sessionId: z.string().min(1),
  answerKey: omrAnswerKeyBundleSchema,
  marksPerCorrect: z.number().min(0.25).max(20).optional(),
  negativeMarking: z.boolean().optional(),
  negativeMarkPerWrong: z.number().min(0).max(10).optional(),
  passMarks: z.number().min(0).optional(),
})

export const engineAnswerDetectionSchema = z.object({
  questionNumber: z.number().int().min(1),
  selectedOption: z.string().nullable(),
  markedOptions: z.array(z.string()).default([]),
  bestGuess: z.string().nullable().optional(),
  status: z.enum(["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]),
  confidence: z.number(),
  scores: z.array(z.number()),
  cropBase64: z.string().nullable().optional(),
})

export const engineRollDigitSchema = z.object({
  digitIndex: z.number().int().min(0).max(5),
  digit: z.string().nullable(),
  bestGuess: z.string().nullable().optional(),
  status: z.enum(["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]),
  confidence: z.number(),
})

export const engineSetCodeSchema = z.object({
  selectedSet: z.string().nullable(),
  bestGuess: z.string().nullable().optional(),
  status: z.enum(["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]),
  confidence: z.number(),
})

export const enginePageResultSchema = z.object({
  sourceFilename: z.string(),
  pageNumber: z.number().int().min(1),
  success: z.boolean(),
  failureReason: z.string().nullable().optional(),
  reviewReasons: z.array(z.string()).default([]),
  quality: z.object({
    blurVariance: z.number(),
    meanBrightness: z.number(),
    isBlurry: z.boolean(),
  }),
  detectedMarkerIds: z.array(z.number()).default([]),
  partialFiducial: z.boolean().default(false),
  usedManualCorners: z.boolean().default(false),
  qrDecoded: z.boolean().default(false),
  qrMetadata: z
    .object({
      paperId: z.string(),
      mcqCount: z.number(),
      columns: z.number(),
      rollDigits: z.number(),
      hasSetCode: z.boolean(),
      startQuestion: z.number().int().min(1).optional(),
      sheetPage: z.number().int().min(1).optional(),
      totalSheetPages: z.number().int().min(1).optional(),
      totalExamQuestions: z.number().int().min(1).nullable().optional(),
    })
    .nullable()
    .optional(),
  rollNumber: z.string().nullable().optional(),
  rollNeedsReview: z.boolean().default(false),
  rollDigits: z.array(engineRollDigitSchema).default([]),
  rollCropBase64: z.string().nullable().optional(),
  setCode: engineSetCodeSchema.nullable().optional(),
  answers: z.array(engineAnswerDetectionSchema).default([]),
  ambiguousCount: z.number().int().default(0),
  multiMarkCount: z.number().int().default(0),
  averageConfidence: z.number().default(0),
  warpedPreviewBase64: z.string().nullable().optional(),
  rawPreviewBase64: z.string().nullable().optional(),
})

export const prepareScanBatchSchema = z.object({
  sessionId: z.string().min(1),
  requestedPages: z.number().int().min(1).max(200).default(1),
  isReplace: z.boolean().optional(),
})

export const checkQuickScanQuotaSchema = z.object({
  requestedPages: z.number().int().min(1).max(200).default(1),
  overridePaperId: z.string().min(1).optional(),
})

export const recordScanBatchSchema = z.object({
  sessionId: z.string().min(1),
  replaceScanId: z.string().optional(),
  engineResults: z.array(enginePageResultSchema).min(1),
})

export const recordQuickVerifyBatchSchema = z.object({
  engineResults: z.array(enginePageResultSchema).min(1),
  overridePaperId: z.string().min(1).optional(),
})

export const overrideScanResultSchema = z.object({
  scanId: z.string().min(1),
  studentRoll: z.string().trim().max(20).optional().nullable(),
  studentName: z.string().trim().max(120).optional().nullable(),
  setCode: z.string().trim().max(10).optional().nullable(),
  questionOverrides: z
    .record(
      z.string(),
      z.union([omrOptionSchema, z.literal("BLANK")]),
    )
    .optional(),
  markVerified: z.boolean().default(true),
})

export const deleteScanRecordSchema = z.object({
  scanId: z.string().min(1),
})

export const deleteOmrSessionSchema = z.object({
  id: z.string().min(1),
})

export const pruneScanPreviewsSchema = z.object({
  retentionDays: z.number().int().min(1).max(365).default(30),
})
