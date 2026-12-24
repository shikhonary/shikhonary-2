import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreateDialogueInput,
  DeleteDialogueInput,
  GetDialogueInput,
  ListDialoguesInput,
  UpdateDialogueInput,
  BulkDeleteDialoguesInput,
  ImportDialoguesInput,
  DialoguesStatsInput,
} from "./dialogue.schema"

async function resolveDialogueQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Dialogue", mode: "insensitive" } },
        { nameEn: { equals: "Dialogue Writing", mode: "insensitive" } },
        { nameEn: { equals: "DIALOGUE", mode: "insensitive" } },
        { nameBn: { contains: "ডায়ালগ" } },
        { nameBn: { contains: "সংলাপ" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Dialogue",
        nameBn: "ডায়ালগ / সংলাপ",
        label: "Write a dialogue on the following topic:",
        mark: 10,
        position: 35,
        descriptionEn: "Dialogue Writing",
        descriptionBn: "সংলাপ / ডায়ালগ রচনা",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listDialogues(db: PrismaClient, input: ListDialoguesInput) {
  const {
    page,
    limit,
    query,
    academicClassId,
    subjectId,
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
  if (difficulty && difficulty !== "All") where.difficulty = difficulty

  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { reference: { has: query } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (sort === "newest" || sort === "createdAt_desc") {
    orderBy = { createdAt: "desc" }
  } else if (sort === "oldest" || sort === "createdAt_asc") {
    orderBy = { createdAt: "asc" }
  } else if (sort === "title_asc" || sort === "name_asc") {
    orderBy = { title: "asc" }
  } else if (sort === "title_desc" || sort === "name_desc") {
    orderBy = { title: "desc" }
  } else if (sort === "popularity" || sort === "popularity_desc") {
    orderBy = { popularityCount: "desc" }
  }

  const [items, totalItems] = await Promise.all([
    db.dialogue.findMany({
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
    db.dialogue.count({ where }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / resolvedLimit) || 1,
    page: resolvedPage,
    limit: resolvedLimit,
  }
}

export async function getDialogueById(db: PrismaClient, input: GetDialogueInput) {
  const item = await db.dialogue.findUnique({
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
      questionType: true,
    },
  })

  if (!item) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Dialogue with ID ${input.id} not found`,
    })
  }

  return item
}

export async function createDialogue(db: PrismaClient, input: CreateDialogueInput) {
  const resolvedQuestionTypeId = await resolveDialogueQuestionTypeId(db)

  return db.dialogue.create({
    data: {
      title: input.title.trim(),
      reference: sanitizeQuestionReferences(input.reference),
      source: resolveSanitizedQuestionSource(input.reference, input.source ?? null),
      session: input.session ?? null,
      difficulty: input.difficulty,
      popularityCount: input.popularityCount ?? 0,
      subjectId: input.subjectId,
      questionTypeId: resolvedQuestionTypeId,
      isActive: input.isActive !== undefined ? input.isActive : true,
    },
    include: {
      subject: true,
      questionType: true,
    },
  })
}

export async function updateDialogue(db: PrismaClient, input: UpdateDialogueInput) {
  const { id, ...data } = input

  const existing = await db.dialogue.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Dialogue with ID ${id} not found`,
    })
  }

  return db.dialogue.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title.trim() }),
      ...(data.reference !== undefined ? { reference: sanitizeQuestionReferences(data.reference) } : {}),
      ...(data.source !== undefined && { source: data.source }),
      ...(data.session !== undefined && { session: data.session }),
      ...(data.difficulty !== undefined && { difficulty: data.difficulty }),
      ...(data.popularityCount !== undefined && { popularityCount: data.popularityCount }),
      ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    },
    include: {
      subject: true,
      questionType: true,
    },
  })
}

export async function deleteDialogue(db: PrismaClient, input: DeleteDialogueInput) {
  const existing = await db.dialogue.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Dialogue with ID ${input.id} not found`,
    })
  }

  await db.dialogue.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeleteDialogues(
  db: PrismaClient,
  input: BulkDeleteDialoguesInput
) {
  const res = await db.dialogue.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importDialogues(db: PrismaClient, input: ImportDialoguesInput) {
  const resolvedQuestionTypeId = await resolveDialogueQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedTitle = item.title?.trim()
        if (!cleanedTitle) continue

        const createdItem = await tx.dialogue.create({
          data: {
            title: cleanedTitle,
            reference: sanitizeQuestionReferences(item.reference),
            source: resolveSanitizedQuestionSource(item.reference, item.source ?? null),
            session: item.session ?? String(new Date().getFullYear()),
            difficulty: item.difficulty ?? "MEDIUM",
            popularityCount: item.popularityCount ?? 0,
            subjectId: item.subjectId,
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

export async function getDialoguesStats(
  db: PrismaClient,
  input: DialoguesStatsInput = {}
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

  const [totalCount, activeCount, inactiveCount, easyCount, mediumCount, hardCount] =
    await Promise.all([
      db.dialogue.count({ where }),
      db.dialogue.count({ where: { ...where, isActive: true } }),
      db.dialogue.count({ where: { ...where, isActive: false } }),
      db.dialogue.count({ where: { ...where, difficulty: "EASY" } }),
      db.dialogue.count({ where: { ...where, difficulty: "MEDIUM" } }),
      db.dialogue.count({ where: { ...where, difficulty: "HARD" } }),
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

export async function bulkToggleDialogueActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.dialogue.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
