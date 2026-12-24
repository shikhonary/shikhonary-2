import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreateTagQuestionInput,
  DeleteTagQuestionInput,
  GetTagQuestionInput,
  ListTagQuestionsInput,
  UpdateTagQuestionInput,
  BulkDeleteTagQuestionsInput,
  ImportTagQuestionsInput,
  TagQuestionsStatsInput,
} from "./tag-question.schema"

async function resolveTagQuestionQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Tag Question", mode: "insensitive" } },
        { nameEn: { equals: "Tag Questions", mode: "insensitive" } },
        { label: { equals: "Tag Question", mode: "insensitive" } },
        { nameEn: { equals: "TAG_QUESTION", mode: "insensitive" } },
        { nameBn: { contains: "ট্যাগ" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Tag Question",
        nameBn: "ট্যাগ কোয়েশ্চন",
        label: "Make tag questions of these statements:",
        mark: 5,
        position: 26,
        descriptionEn: "Tag Question",
        descriptionBn: "ট্যাগ কোয়েশ্চন",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listTagQuestions(db: PrismaClient, input: ListTagQuestionsInput) {
  const { page, limit, query, subjectId, chapterId, difficulty, sort, isActive } = input
  const resolvedPage = page ?? 1
  const resolvedLimit = limit ?? 20
  const skip = (resolvedPage - 1) * resolvedLimit

  const where: any = {}

  if (isActive !== undefined && isActive !== "All" && isActive !== "ALL") {
    if (isActive === true || isActive === "true" || isActive === "ACTIVE") {
      where.isActive = true
    } else if (isActive === false || isActive === "false" || isActive === "INACTIVE") {
      where.isActive = false
    }
  }

  if (subjectId) where.subjectId = subjectId
  if (chapterId) where.academicChapterId = chapterId
  if (difficulty) where.difficulty = difficulty

  if (query) {
    where.OR = [
      { options: { has: query } },
      { answers: { has: query } },
      { reference: { has: query } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (sort === "newest" || sort === "createdAt_desc") {
    orderBy = { createdAt: "desc" }
  } else if (sort === "oldest" || sort === "createdAt_asc") {
    orderBy = { createdAt: "asc" }
  } else if (sort === "popularity" || sort === "popularity_desc") {
    orderBy = { popularityCount: "desc" }
  }

  const [items, totalItems] = await Promise.all([
    db.tagQuestion.findMany({
      where,
      skip,
      take: resolvedLimit,
      orderBy,
      include: {
        subject: {
          select: {
            id: true,
            nameEn: true,
            nameBn: true,
            classSubjects: {
              select: {
                classId: true,
                academicClass: {
                  select: {
                    id: true,
                    nameEn: true,
                    nameBn: true,
                  },
                },
              },
            },
          },
        },
        academicChapter: {
          select: {
            id: true,
            nameEn: true,
            nameBn: true,
          },
        },
        questionType: {
          select: {
            id: true,
            nameEn: true,
            nameBn: true,
            label: true,
            mark: true,
          },
        },
      },
    }),
    db.tagQuestion.count({ where }),
  ])

  return {
    items: items.map((item) => ({
      ...item,
      chapter: item.academicChapter,
      chapterId: item.academicChapterId,
    })),
    totalItems,
    totalPages: Math.ceil(totalItems / resolvedLimit) || 1,
    page: resolvedPage,
    limit: resolvedLimit,
  }
}

export async function getTagQuestionById(db: PrismaClient, input: GetTagQuestionInput) {
  const item = await db.tagQuestion.findUnique({
    where: { id: input.id },
    include: {
      subject: {
        include: {
          classSubjects: {
            include: {
              academicClass: true,
            },
          },
        },
      },
      academicChapter: true,
      questionType: true,
    },
  })

  if (!item) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Tag Question with ID ${input.id} not found`,
    })
  }

  return {
    ...item,
    chapter: item.academicChapter,
    chapterId: item.academicChapterId,
  }
}

export async function createTagQuestion(db: PrismaClient, input: CreateTagQuestionInput) {
  const data = input
  const cleanedOptions = (data.options || []).map((o) => o.trim()).filter(Boolean)

  if (cleanedOptions.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "At least one statement option must be provided",
    })
  }

  const resolvedQuestionTypeId = await resolveTagQuestionQuestionTypeId(db)

  const created = await db.tagQuestion.create({
    data: {
      options: cleanedOptions,
      answers: (data.answers ?? []).map((a) => a.trim()).filter(Boolean),
      reference: sanitizeQuestionReferences(data.reference),
      source: resolveSanitizedQuestionSource(data.reference, data.source ?? null),
      session: data.session ?? null,
      difficulty: data.difficulty,
      popularityCount: data.popularityCount ?? 0,
      subjectId: data.subjectId,
      academicChapterId: data.chapterId || null,
      questionTypeId: resolvedQuestionTypeId,
    },
    include: {
      subject: true,
      academicChapter: true,
      questionType: true,
    },
  })

  return {
    ...created,
    chapter: created.academicChapter,
    chapterId: created.academicChapterId,
  }
}

export async function updateTagQuestion(db: PrismaClient, input: UpdateTagQuestionInput) {
  const { id, ...data } = input

  const existing = await db.tagQuestion.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Tag Question with ID ${id} not found`,
    })
  }

  const updated = await db.tagQuestion.update({
    where: { id },
    data: {
      ...(data.options !== undefined && {
        options: data.options.map((o) => o.trim()).filter(Boolean),
      }),
      ...(data.answers !== undefined && {
        answers: data.answers.map((a) => a.trim()).filter(Boolean),
      }),
      ...(data.reference !== undefined ? { reference: sanitizeQuestionReferences(data.reference) } : {}),
      ...(data.source !== undefined && { source: data.source }),
      ...(data.session !== undefined && { session: data.session }),
      ...(data.difficulty !== undefined && { difficulty: data.difficulty }),
      ...(data.popularityCount !== undefined && { popularityCount: data.popularityCount }),
      ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
      ...(data.chapterId !== undefined && { academicChapterId: data.chapterId || null }),
    },
    include: {
      subject: true,
      academicChapter: true,
      questionType: true,
    },
  })

  return {
    ...updated,
    chapter: updated.academicChapter,
    chapterId: updated.academicChapterId,
  }
}

export async function deleteTagQuestion(db: PrismaClient, input: DeleteTagQuestionInput) {
  const existing = await db.tagQuestion.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Tag Question with ID ${input.id} not found`,
    })
  }

  await db.tagQuestion.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeleteTagQuestions(db: PrismaClient, input: BulkDeleteTagQuestionsInput) {
  const res = await db.tagQuestion.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importTagQuestions(db: PrismaClient, input: ImportTagQuestionsInput) {
  const resolvedQuestionTypeId = await resolveTagQuestionQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedOptions = (item.options || []).map((o) => o.trim()).filter(Boolean)
        if (cleanedOptions.length === 0) continue

        const createdItem = await tx.tagQuestion.create({
          data: {
            options: cleanedOptions,
            answers: (item.answers ?? []).map((a) => a.trim()).filter(Boolean),
            reference: sanitizeQuestionReferences(item.reference),
            source: resolveSanitizedQuestionSource(item.reference, item.source ?? null),
            session: item.session ?? String(new Date().getFullYear()),
            difficulty: item.difficulty ?? "MEDIUM",
            popularityCount: item.popularityCount ?? 0,
            subjectId: item.subjectId,
            academicChapterId: item.chapterId || null,
            questionTypeId: resolvedQuestionTypeId,
          },
        })
        results.push(createdItem)
      }
      return results
    },
    {
      timeout: 30000,
    }
  )

  return { importedCount: created.length }
}

export async function getTagQuestionsStats(db: PrismaClient, input: TagQuestionsStatsInput = {}) {
  const where: any = {}
  if (input.subjectId) where.subjectId = input.subjectId
  if (input.chapterId) where.academicChapterId = input.chapterId

  const [totalCount, easyCount, mediumCount, hardCount, activeCount, inactiveCount] = await Promise.all([
    db.tagQuestion.count({ where }),
    db.tagQuestion.count({ where: { ...where, difficulty: "EASY" } }),
    db.tagQuestion.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.tagQuestion.count({ where: { ...where, difficulty: "HARD" } }),
    db.tagQuestion.count({ where: { ...where, isActive: true } }),
    db.tagQuestion.count({ where: { ...where, isActive: false } }),
  ])

  return {
    activeCount,
    inactiveCount,
    totalCount,
    difficultyCounts: {
      EASY: easyCount,
      MEDIUM: mediumCount,
      HARD: hardCount,
    },
  }
}

export async function bulkToggleTagQuestionActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.tagQuestion.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
