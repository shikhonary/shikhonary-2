import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreateConnectorInput,
  DeleteConnectorInput,
  GetConnectorInput,
  ListConnectorsInput,
  UpdateConnectorInput,
  BulkDeleteConnectorsInput,
  ImportConnectorsInput,
  ConnectorsStatsInput,
} from "./connector.schema"

async function resolveConnectorQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Connector", mode: "insensitive" } },
        { nameEn: { equals: "Connectors", mode: "insensitive" } },
        { nameEn: { equals: "Sentence Connectors", mode: "insensitive" } },
        { nameEn: { equals: "CONNECTOR", mode: "insensitive" } },
        { label: { contains: "connector", mode: "insensitive" } },
        { nameBn: { contains: "কানেক্টর" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Connector",
        nameBn: "কানেক্টর (Connectors)",
        label: "Complete the passage using suitable connectors:",
        mark: 5,
        position: 29,
        descriptionEn: "Sentence Connectors",
        descriptionBn: "বাক্য সংযোজক (কানেক্টর)",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listConnectors(db: PrismaClient, input: ListConnectorsInput) {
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
    db.connector.findMany({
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
    db.connector.count({ where }),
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

export async function getConnectorById(db: PrismaClient, input: GetConnectorInput) {
  const item = await db.connector.findUnique({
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
      message: `Connector question with ID ${input.id} not found`,
    })
  }

  return {
    ...item,
    chapter: item.academicChapter,
    chapterId: item.academicChapterId,
  }
}

export async function createConnector(db: PrismaClient, input: CreateConnectorInput) {
  const data = input
  const cleanedOptions = (data.options || []).map((o) => o.trim()).filter(Boolean)
  const cleanedContent = data.content?.trim() || null

  if (!cleanedContent && cleanedOptions.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Either passage content or at least one sentence option must be provided",
    })
  }

  const resolvedQuestionTypeId = await resolveConnectorQuestionTypeId(db)

  const created = await db.connector.create({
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

export async function updateConnector(db: PrismaClient, input: UpdateConnectorInput) {
  const { id, ...data } = input

  const existing = await db.connector.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Connector question with ID ${id} not found`,
    })
  }

  const updated = await db.connector.update({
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

export async function deleteConnector(db: PrismaClient, input: DeleteConnectorInput) {
  const existing = await db.connector.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Connector question with ID ${input.id} not found`,
    })
  }

  await db.connector.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeleteConnectors(db: PrismaClient, input: BulkDeleteConnectorsInput) {
  const res = await db.connector.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importConnectors(db: PrismaClient, input: ImportConnectorsInput) {
  const resolvedQuestionTypeId = await resolveConnectorQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedContent = item.content?.trim() || null
        const cleanedOptions = (item.options || []).map((o) => o.trim()).filter(Boolean)
        if (!cleanedContent && cleanedOptions.length === 0) continue

        const createdItem = await tx.connector.create({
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

export async function getConnectorsStats(db: PrismaClient, input: ConnectorsStatsInput = {}) {
  const where: any = {}
  if (input.subjectId) where.subjectId = input.subjectId
  if (input.chapterId) where.academicChapterId = input.chapterId

  const [totalCount, easyCount, mediumCount, hardCount, activeCount, inactiveCount] = await Promise.all([
    db.connector.count({ where }),
    db.connector.count({ where: { ...where, difficulty: "EASY" } }),
    db.connector.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.connector.count({ where: { ...where, difficulty: "HARD" } }),
    db.connector.count({ where: { ...where, isActive: true } }),
    db.connector.count({ where: { ...where, isActive: false } }),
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

export async function bulkToggleConnectorActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.connector.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
