import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreatePoemQuestionInput,
  DeletePoemQuestionInput,
  GetPoemQuestionInput,
  ListPoemQuestionsInput,
  UpdatePoemQuestionInput,
  BulkDeletePoemQuestionsInput,
  ImportPoemQuestionsInput,
  PoemQuestionsStatsInput,
} from "./poem-question.schema"

async function resolvePoemQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Poem Question", mode: "insensitive" } },
        { nameEn: { equals: "Poem Questions", mode: "insensitive" } },
        { nameEn: { equals: "POEM_QUESTION", mode: "insensitive" } },
        { nameBn: { equals: "কবিতার প্রশ্ন" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Poem Question",
        nameBn: "কবিতার প্রশ্ন",
        label: "Answer the following questions from the poems of your textbook:",
        mark: 10,
        position: 32,
        descriptionEn: "Poem Questions (English 1st Paper)",
        descriptionBn: "কবিতাভিত্তিক প্রশ্ন",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listPoemQuestions(
  db: PrismaClient,
  input: ListPoemQuestionsInput
) {
  const {
    page,
    limit,
    query,
    academicClassId,
    subjectId,
    chapterId,
    difficulty,
    sort,
    isActive,
  } = input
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

  if (academicClassId && academicClassId !== "All" && (!subjectId || subjectId === "All")) {
    where.subject = {
      classSubjects: {
        some: { classId: academicClassId },
      },
    }
  }

  if (subjectId && subjectId !== "All") where.subjectId = subjectId
  if (chapterId && chapterId !== "All") where.academicChapterId = chapterId
  if (difficulty && difficulty !== "All") where.difficulty = difficulty

  if (query) {
    where.OR = [
      { question: { contains: query, mode: "insensitive" } },
      { answer: { contains: query, mode: "insensitive" } },
      { reference: { has: query } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (sort === "newest" || sort === "createdAt_desc") {
    orderBy = { createdAt: "desc" }
  } else if (sort === "oldest" || sort === "createdAt_asc") {
    orderBy = { createdAt: "asc" }
  } else if (sort === "question_asc" || sort === "name_asc") {
    orderBy = { question: "asc" }
  } else if (sort === "question_desc" || sort === "name_desc") {
    orderBy = { question: "desc" }
  } else if (sort === "popularity" || sort === "popularity_desc") {
    orderBy = { popularityCount: "desc" }
  }

  const [items, totalItems] = await Promise.all([
    db.poemQuestion.findMany({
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
    db.poemQuestion.count({ where }),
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

export async function getPoemQuestionById(
  db: PrismaClient,
  input: GetPoemQuestionInput
) {
  const item = await db.poemQuestion.findUnique({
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
      message: `Poem Question with ID ${input.id} not found`,
    })
  }

  return {
    ...item,
    chapter: item.academicChapter,
    chapterId: item.academicChapterId,
  }
}

export async function createPoemQuestion(
  db: PrismaClient,
  input: CreatePoemQuestionInput
) {
  const resolvedQuestionTypeId = await resolvePoemQuestionTypeId(db)

  const created = await db.poemQuestion.create({
    data: {
      question: input.question.trim(),
      answer: input.answer?.trim() || null,
      reference: sanitizeQuestionReferences(input.reference),
      source: resolveSanitizedQuestionSource(input.reference, input.source ?? null),
      session: input.session ?? null,
      difficulty: input.difficulty,
      popularityCount: input.popularityCount ?? 0,
      subjectId: input.subjectId,
      academicChapterId: input.chapterId || null,
      questionTypeId: resolvedQuestionTypeId,
      isActive: input.isActive !== undefined ? input.isActive : true,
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

export async function updatePoemQuestion(
  db: PrismaClient,
  input: UpdatePoemQuestionInput
) {
  const { id, ...data } = input

  const existing = await db.poemQuestion.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Poem Question with ID ${id} not found`,
    })
  }

  const updated = await db.poemQuestion.update({
    where: { id },
    data: {
      ...(data.question !== undefined && { question: data.question.trim() }),
      ...(data.answer !== undefined && { answer: data.answer?.trim() || null }),
      ...(data.reference !== undefined ? { reference: sanitizeQuestionReferences(data.reference) } : {}),
      ...(data.source !== undefined && { source: data.source }),
      ...(data.session !== undefined && { session: data.session }),
      ...(data.difficulty !== undefined && { difficulty: data.difficulty }),
      ...(data.popularityCount !== undefined && { popularityCount: data.popularityCount }),
      ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
      ...(data.chapterId !== undefined && { academicChapterId: data.chapterId || null }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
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

export async function deletePoemQuestion(
  db: PrismaClient,
  input: DeletePoemQuestionInput
) {
  const existing = await db.poemQuestion.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Poem Question with ID ${input.id} not found`,
    })
  }

  await db.poemQuestion.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeletePoemQuestions(
  db: PrismaClient,
  input: BulkDeletePoemQuestionsInput
) {
  const res = await db.poemQuestion.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importPoemQuestions(
  db: PrismaClient,
  input: ImportPoemQuestionsInput
) {
  const resolvedQuestionTypeId = await resolvePoemQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedQuestion = item.question?.trim()
        if (!cleanedQuestion) continue

        const createdItem = await tx.poemQuestion.create({
          data: {
            question: cleanedQuestion,
            answer: item.answer?.trim() || null,
            reference: sanitizeQuestionReferences(item.reference),
            source: resolveSanitizedQuestionSource(item.reference, item.source ?? null),
            session: item.session ?? String(new Date().getFullYear()),
            difficulty: item.difficulty ?? "MEDIUM",
            popularityCount: item.popularityCount ?? 0,
            subjectId: item.subjectId,
            academicChapterId: item.chapterId || null,
            questionTypeId: resolvedQuestionTypeId,
            isActive: item.isActive !== undefined ? item.isActive : true,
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

export async function getPoemQuestionsStats(
  db: PrismaClient,
  input: PoemQuestionsStatsInput = {}
) {
  const where: any = {}
  if (input.academicClassId && input.academicClassId !== "All" && (!input.subjectId || input.subjectId === "All")) {
    where.subject = {
      classSubjects: {
        some: { classId: input.academicClassId },
      },
    }
  }
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.chapterId && input.chapterId !== "All") where.academicChapterId = input.chapterId

  const [totalCount, activeCount, inactiveCount, easyCount, mediumCount, hardCount] =
    await Promise.all([
      db.poemQuestion.count({ where }),
      db.poemQuestion.count({ where: { ...where, isActive: true } }),
      db.poemQuestion.count({ where: { ...where, isActive: false } }),
      db.poemQuestion.count({ where: { ...where, difficulty: "EASY" } }),
      db.poemQuestion.count({ where: { ...where, difficulty: "MEDIUM" } }),
      db.poemQuestion.count({ where: { ...where, difficulty: "HARD" } }),
    ])

  return {
    totalCount,
    activeCount,
    inactiveCount,
    difficultyCounts: {
      EASY: easyCount,
      MEDIUM: mediumCount,
      HARD: hardCount,
    },
  }
}

export async function bulkTogglePoemQuestionActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.poemQuestion.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
