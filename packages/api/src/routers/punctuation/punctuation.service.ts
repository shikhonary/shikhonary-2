import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreatePunctuationInput,
  DeletePunctuationInput,
  GetPunctuationInput,
  ListPunctuationInput,
  UpdatePunctuationInput,
  BulkDeletePunctuationInput,
  ImportPunctuationInput,
  PunctuationStatsInput,
} from "./punctuation.schema"

async function resolvePunctuationQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Punctuation and Capitalization", mode: "insensitive" } },
        { nameEn: { equals: "Punctuation", mode: "insensitive" } },
        { label: { equals: "Punctuation and Capitalization", mode: "insensitive" } },
        { label: { equals: "Punctuation", mode: "insensitive" } },
        { nameEn: { equals: "PUNCTUATION", mode: "insensitive" } },
        { nameBn: { contains: "বিরাম চিহ্ন" } },
        { nameBn: { contains: "যতিচিহ্ন" } },
        { nameBn: { contains: "Punctuation" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Punctuation",
        nameBn: "যতিচিহ্ন (Punctuation)",
        label: "Use capitals and punctuation marks where necessary in the following text:",
        mark: 5,
        position: 25,
        descriptionEn: "Punctuation and Capitalization",
        descriptionBn: "জ্যোতি বা বিরামচিহ্নের ব্যবহার",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listPunctuations(db: PrismaClient, input: ListPunctuationInput) {
  const { page, limit, query, subjectId, chapterId, academicChapterId, difficulty, sort, isActive } = input
  const resolvedPage = page ?? 1
  const resolvedLimit = limit ?? 20
  const skip = (resolvedPage - 1) * resolvedLimit
  const resolvedChapterId = chapterId || academicChapterId

  const where: any = {}

  if (isActive !== undefined && isActive !== "All" && isActive !== "ALL") {
    if (isActive === true || isActive === "true" || isActive === "ACTIVE") {
      where.isActive = true
    } else if (isActive === false || isActive === "false" || isActive === "INACTIVE") {
      where.isActive = false
    }
  }

  if (subjectId) where.subjectId = subjectId
  if (resolvedChapterId) where.academicChapterId = resolvedChapterId
  if (difficulty) where.difficulty = difficulty

  if (query) {
    where.OR = [
      { content: { contains: query, mode: "insensitive" } },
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
  } else if (sort === "content_asc" || sort === "name_asc") {
    orderBy = { content: "asc" }
  } else if (sort === "content_desc" || sort === "name_desc") {
    orderBy = { content: "desc" }
  } else if (sort === "popularity" || sort === "popularity_desc") {
    orderBy = { popularityCount: "desc" }
  }

  const [items, totalItems] = await Promise.all([
    db.punctuation.findMany({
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
    db.punctuation.count({ where }),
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

export async function getPunctuationById(db: PrismaClient, input: GetPunctuationInput) {
  const item = await db.punctuation.findUnique({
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
      message: `Punctuation question with ID ${input.id} not found`,
    })
  }

  return {
    ...item,
    chapter: item.academicChapter,
    chapterId: item.academicChapterId,
  }
}

export async function createPunctuation(db: PrismaClient, input: CreatePunctuationInput) {
  const data = input
  const cleanedOptions = (data.options || []).map((o) => o.trim()).filter(Boolean)
  const cleanedContent = data.content?.trim() || null
  const resolvedChapterId = data.chapterId ?? data.academicChapterId ?? null

  if (!cleanedContent && cleanedOptions.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Either passage content or at least one sentence option must be provided",
    })
  }

  const resolvedQuestionTypeId = await resolvePunctuationQuestionTypeId(db)

  const created = await db.punctuation.create({
    data: {
      content: cleanedContent,
      options: cleanedOptions,
      answers: (data.answers ?? []).map((a) => a.trim()).filter(Boolean),
      reference: sanitizeQuestionReferences(data.reference),
      source: resolveSanitizedQuestionSource(data.reference, data.source ?? null),
      session: data.session ?? null,
      difficulty: data.difficulty,
      popularityCount: data.popularityCount ?? 0,
      subjectId: data.subjectId,
      academicChapterId: resolvedChapterId || null,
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

export async function updatePunctuation(db: PrismaClient, input: UpdatePunctuationInput) {
  const { id, ...data } = input

  const existing = await db.punctuation.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Punctuation question with ID ${id} not found`,
    })
  }

  const chapterUpdate =
    data.chapterId !== undefined
      ? { academicChapterId: data.chapterId || null }
      : data.academicChapterId !== undefined
      ? { academicChapterId: data.academicChapterId || null }
      : {}

  const updated = await db.punctuation.update({
    where: { id },
    data: {
      ...(data.content !== undefined && { content: data.content?.trim() || null }),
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
      ...chapterUpdate,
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

export async function deletePunctuation(db: PrismaClient, input: DeletePunctuationInput) {
  const existing = await db.punctuation.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Punctuation question with ID ${input.id} not found`,
    })
  }

  await db.punctuation.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeletePunctuations(db: PrismaClient, input: BulkDeletePunctuationInput) {
  const res = await db.punctuation.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importPunctuations(db: PrismaClient, input: ImportPunctuationInput) {
  const resolvedQuestionTypeId = await resolvePunctuationQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedContent = item.content?.trim() || null
        const cleanedOptions = (item.options || []).map((o) => o.trim()).filter(Boolean)
        if (!cleanedContent && cleanedOptions.length === 0) continue
        const resolvedChapterId = item.chapterId ?? item.academicChapterId ?? null

        const createdItem = await tx.punctuation.create({
          data: {
            content: cleanedContent,
            options: cleanedOptions,
            answers: (item.answers ?? []).map((a) => a.trim()).filter(Boolean),
            reference: sanitizeQuestionReferences(item.reference),
            source: resolveSanitizedQuestionSource(item.reference, item.source ?? null),
            session: item.session ?? String(new Date().getFullYear()),
            difficulty: item.difficulty ?? "MEDIUM",
            popularityCount: item.popularityCount ?? 0,
            subjectId: item.subjectId,
            academicChapterId: resolvedChapterId || null,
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

export async function getPunctuationsStats(db: PrismaClient, input: PunctuationStatsInput = {}) {
  const where: any = {}
  const resolvedChapterId = input.chapterId || input.academicChapterId
  if (input.subjectId) where.subjectId = input.subjectId
  if (resolvedChapterId) where.academicChapterId = resolvedChapterId

  const [totalCount, easyCount, mediumCount, hardCount, activeCount, inactiveCount] = await Promise.all([
    db.punctuation.count({ where }),
    db.punctuation.count({ where: { ...where, difficulty: "EASY" } }),
    db.punctuation.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.punctuation.count({ where: { ...where, difficulty: "HARD" } }),
    db.punctuation.count({ where: { ...where, isActive: true } }),
    db.punctuation.count({ where: { ...where, isActive: false } }),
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

export async function bulkTogglePunctuationActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.punctuation.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
