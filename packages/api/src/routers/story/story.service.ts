import { sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreateStoryInput,
  DeleteStoryInput,
  GetStoryInput,
  ListStoriesInput,
  UpdateStoryInput,
  BulkDeleteStoriesInput,
  ImportStoriesInput,
  StoriesStatsInput,
} from "./story.schema"

async function resolveStoryQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Story", mode: "insensitive" } },
        { nameEn: { equals: "Completing Story", mode: "insensitive" } },
        { nameEn: { equals: "Completing a Story", mode: "insensitive" } },
        { nameEn: { equals: "STORY", mode: "insensitive" } },
        { nameBn: { equals: "গল্প (Completing Story)" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Story",
        nameBn: "গল্প (Completing Story)",
        label: "Read the beginning of a story. Add at least ten new sentences to complete the story:",
        mark: 10,
        position: 34,
        descriptionEn: "Completing Story Writing",
        descriptionBn: "অসম্পূর্ণ গল্প পূর্ণকরণ",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listStories(db: PrismaClient, input: ListStoriesInput) {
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
      { title: { contains: query, mode: "insensitive" } },
      { preview: { contains: query, mode: "insensitive" } },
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
    db.story.findMany({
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
    db.story.count({ where }),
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

export async function getStoryById(db: PrismaClient, input: GetStoryInput) {
  const item = await db.story.findUnique({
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
      message: `Story with ID ${input.id} not found`,
    })
  }

  return {
    ...item,
    chapter: item.academicChapter,
    chapterId: item.academicChapterId,
  }
}

export async function createStory(db: PrismaClient, input: CreateStoryInput) {
  const resolvedQuestionTypeId = await resolveStoryQuestionTypeId(db)

  const created = await db.story.create({
    data: {
      title: input.title?.trim() || null,
      preview: input.preview.trim(),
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

export async function updateStory(db: PrismaClient, input: UpdateStoryInput) {
  const { id, ...data } = input

  const existing = await db.story.findUnique({
    where: { id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Story with ID ${id} not found`,
    })
  }

  const updated = await db.story.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title?.trim() || null }),
      ...(data.preview !== undefined && { preview: data.preview.trim() }),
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

export async function deleteStory(db: PrismaClient, input: DeleteStoryInput) {
  const existing = await db.story.findUnique({
    where: { id: input.id },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Story with ID ${input.id} not found`,
    })
  }

  await db.story.delete({
    where: { id: input.id },
  })

  return { success: true, id: input.id }
}

export async function bulkDeleteStories(
  db: PrismaClient,
  input: BulkDeleteStoriesInput
) {
  const res = await db.story.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importStories(db: PrismaClient, input: ImportStoriesInput) {
  const resolvedQuestionTypeId = await resolveStoryQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx: any) => {
      const results = []
      for (const item of input.items) {
        const cleanedPreview = item.preview?.trim()
        if (!cleanedPreview) continue

        const createdItem = await tx.story.create({
          data: {
            title: item.title?.trim() || null,
            preview: cleanedPreview,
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

export async function getStoriesStats(
  db: PrismaClient,
  input: StoriesStatsInput = {}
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
      db.story.count({ where }),
      db.story.count({ where: { ...where, isActive: true } }),
      db.story.count({ where: { ...where, isActive: false } }),
      db.story.count({ where: { ...where, difficulty: "EASY" } }),
      db.story.count({ where: { ...where, difficulty: "MEDIUM" } }),
      db.story.count({ where: { ...where, difficulty: "HARD" } }),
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

export async function bulkToggleStoryActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.story.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
