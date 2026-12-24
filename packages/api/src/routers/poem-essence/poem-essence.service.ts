import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreatePoemEssenceInput,
  DeletePoemEssenceInput,
  GetPoemEssenceInput,
  ListPoemEssenceInput,
  UpdatePoemEssenceInput,
  BulkDeletePoemEssenceInput,
  ImportPoemEssenceInput,
  PoemEssenceStatsInput,
} from "./poem-essence.schema"

async function resolvePoemEssenceQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Poem Essence", mode: "insensitive" } },
        { label: { equals: "Poem Essence", mode: "insensitive" } },
        { nameEn: { equals: "POEM_ESSENCE", mode: "insensitive" } },
        { nameBn: { equals: "কবিতার মূলভাব", mode: "insensitive" } },
        { nameBn: { contains: "কবিতার মূলভাব" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Poem Essence",
        nameBn: "কবিতার মূলভাব",
        label: "Poem Essence",
        mark: 5,
        position: 22,
        descriptionEn: "Poem Essence",
        descriptionBn: "কবিতার মূলভাব",
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listPoemEssence(db: PrismaClient, input: ListPoemEssenceInput) {
  const { page, limit, query, subjectId, chapterId, academicChapterId, difficulty, source, session, sort } = input
  const resolvedPage = page ?? 1
  const resolvedLimit = limit ?? 20
  const skip = (resolvedPage - 1) * resolvedLimit

  const where: any = {}
  const targetChapterId = academicChapterId || chapterId

  if (subjectId) where.subjectId = subjectId
  if (targetChapterId) where.academicChapterId = targetChapterId
  if (difficulty) where.difficulty = difficulty
  if (source) where.source = source
  if (session) where.session = session

  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { poemStanza: { contains: query, mode: "insensitive" } },
      { mainTheme: { contains: query, mode: "insensitive" } },
      { source: { contains: query, mode: "insensitive" } },
      { session: { contains: query, mode: "insensitive" } },
      { reference: { has: query } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (sort === "newest" || sort === "createdAt_desc") {
    orderBy = { createdAt: "desc" }
  } else if (sort === "oldest" || sort === "createdAt_asc") {
    orderBy = { createdAt: "asc" }
  } else if (sort === "title_asc") {
    orderBy = { title: "asc" }
  } else if (sort === "title_desc") {
    orderBy = { title: "desc" }
  } else if (sort === "popularity" || sort === "popularity_desc") {
    orderBy = { popularityCount: "desc" }
  }

  const [items, totalItems] = await Promise.all([
    db.poemEssence.findMany({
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
    db.poemEssence.count({ where }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / resolvedLimit) || 1,
    page: resolvedPage,
    limit: resolvedLimit,
  }
}

export async function getPoemEssenceById(db: PrismaClient, input: GetPoemEssenceInput) {
  const item = await db.poemEssence.findUnique({
    where: { id: input.id },
    include: {
      subject: {
        include: {
          classSubjects: true,
        },
      },
      academicChapter: true,
      questionType: true,
    },
  })

  if (!item) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Poem Essence entry with ID ${input.id} not found`,
    })
  }

  return item
}

export async function createPoemEssence(db: PrismaClient, input: CreatePoemEssenceInput, userId?: string | null) {
  const data = input
  const resolvedQuestionTypeId = await resolvePoemEssenceQuestionTypeId(db)
  const targetChapterId = data.academicChapterId || data.chapterId || null
  const currentYear = new Date().getFullYear().toString()

  return db.poemEssence.create({
    data: {
      title: data.title,
      poemStanza: data.poemStanza || null,
      mainTheme: data.mainTheme || null,
      reference: sanitizeQuestionReferences(data.reference),
      source: resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : "গাইড বুক"),
      session: data.session ? data.session.trim() : currentYear,
      difficulty: data.difficulty,
      popularityCount: data.popularityCount ?? 0,
      subjectId: data.subjectId,
      academicChapterId: targetChapterId,
      questionTypeId: resolvedQuestionTypeId,
      ...(userId ? { createdById: userId } : {}),
    },
    include: {
      subject: true,
      academicChapter: true,
      questionType: true,
    },
  })
}

export async function updatePoemEssence(db: PrismaClient, input: UpdatePoemEssenceInput, userId?: string | null) {
  const { id, ...data } = input

  await getPoemEssenceById(db, { id })
  const resolvedQuestionTypeId = await resolvePoemEssenceQuestionTypeId(db)
  const targetChapterId = data.academicChapterId !== undefined ? data.academicChapterId : data.chapterId
  const currentYear = new Date().getFullYear().toString()

  const updateData: any = {
    title: data.title,
    poemStanza: data.poemStanza !== undefined ? data.poemStanza : undefined,
    mainTheme: data.mainTheme !== undefined ? data.mainTheme : undefined,
    reference: data.reference !== undefined ? sanitizeQuestionReferences(data.reference) : undefined,
    difficulty: data.difficulty,
    popularityCount: data.popularityCount,
    subjectId: data.subjectId,
    questionTypeId: resolvedQuestionTypeId,
    ...(userId ? { updatedById: userId } : {}),
  }

  if (data.source !== undefined) {
    updateData.source = data.source ? data.source.trim() : null
  }

  if (data.session !== undefined) {
    updateData.session = data.session ? data.session.trim() : currentYear
  }

  if (targetChapterId !== undefined) {
    updateData.academicChapterId = targetChapterId
  }

  return db.poemEssence.update({
    where: { id },
    data: updateData,
    include: {
      subject: true,
      academicChapter: true,
      questionType: true,
    },
  })
}

export async function deletePoemEssence(db: PrismaClient, input: DeletePoemEssenceInput) {
  await getPoemEssenceById(db, { id: input.id })

  return db.poemEssence.delete({
    where: { id: input.id },
  })
}

export async function bulkDeletePoemEssence(db: PrismaClient, input: BulkDeletePoemEssenceInput) {
  const res = await db.poemEssence.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importPoemEssence(db: PrismaClient, input: ImportPoemEssenceInput, userId?: string | null) {
  const resolvedQuestionTypeId = await resolvePoemEssenceQuestionTypeId(db)
  const currentYear = new Date().getFullYear().toString()

  const created = await db.$transaction(
    async (tx) => {
      const results = []
      for (const q of input.questions) {
        const data = q
        const targetChapterId = data.academicChapterId || data.chapterId || null

        const createdItem = await tx.poemEssence.create({
          data: {
            title: data.title,
            poemStanza: data.poemStanza || null,
            mainTheme: data.mainTheme || null,
            reference: sanitizeQuestionReferences(data.reference),
            source: resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : "গাইড বুক"),
            session: currentYear,
            difficulty: data.difficulty ?? "MEDIUM",
            popularityCount: data.popularityCount ?? 0,
            subjectId: data.subjectId,
            academicChapterId: targetChapterId,
            questionTypeId: resolvedQuestionTypeId,
            ...(userId ? { createdById: userId } : {}),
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

export async function getPoemEssenceStats(db: PrismaClient, input: PoemEssenceStatsInput = {}) {
  const where: any = {}
  const targetChapterId = input.academicChapterId || input.chapterId

  if (input.subjectId) where.subjectId = input.subjectId
  if (targetChapterId) where.academicChapterId = targetChapterId

  const [totalCount, easyCount, mediumCount, hardCount] = await Promise.all([
    db.poemEssence.count({ where }),
    db.poemEssence.count({ where: { ...where, difficulty: "EASY" } }),
    db.poemEssence.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.poemEssence.count({ where: { ...where, difficulty: "HARD" } }),
  ])
  const [activeCount, inactiveCount] = await Promise.all([
    db.poemEssence.count({ where: { ...where, isActive: true } }),
    db.poemEssence.count({ where: { ...where, isActive: false } }),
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

export async function bulkTogglePoemEssenceActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.poemEssence.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
