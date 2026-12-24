import { sanitizeQuestionReferences } from "@workspace/utils"
import { resolveReferenceFilter } from "../../utils/reference-filter"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type {
  CreateUnseenComprehensionInput,
  DeleteUnseenComprehensionInput,
  GetUnseenComprehensionInput,
  ListUnseenComprehensionsInput,
  UpdateUnseenComprehensionInput,
  BulkDeleteUnseenComprehensionsInput,
  ToggleUnseenComprehensionActiveInput,
  ImportUnseenComprehensionsInput,
  UnseenComprehensionStatsInput,
} from "./unseen-comprehension.schema"

async function resolveUnseenComprehensionQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Unseen Comprehension", mode: "insensitive" } },
        { nameEn: { equals: "Unseen Passage", mode: "insensitive" } },
        { label: { contains: "UNSEEN_COMPREHENSION", mode: "insensitive" } },
        { nameBn: { contains: "আনসিন" } },
      ],
      isActive: true,
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Unseen Comprehension",
        nameBn: "আনসিন কম্প্রিহেনশন",
        label: "UNSEEN_COMPREHENSION",
        mark: 15,
        position: 31,
        descriptionEn: "Unseen Passage (Information Transfer & Summary / True-False)",
        descriptionBn: "আনসিন প্যাসেজ (ইনফরমেশন ট্রান্সফার ও সারাংশ)",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listUnseenComprehensions(
  db: PrismaClient,
  input: ListUnseenComprehensionsInput,
  _ctx?: { session?: { user?: { id?: string } } | null; tenantId?: string }
) {
  const where: any = {
    deletedAt: null,
  }

  if (input.subjectId) where.subjectId = input.subjectId

  const chapterId = input.academicChapterId || input.chapterId
  if (chapterId) where.academicChapterId = chapterId

  if (input.subQuestionType) {
    where.questions = {
      some:
        input.subQuestionType === "FILL_IN_THE_GAP" ||
        input.subQuestionType === "FILL_IN_THE_BLANKS"
          ? { type: { in: ["FILL_IN_THE_GAP", "FILL_IN_THE_BLANKS"] } }
          : { type: input.subQuestionType },
    }
  }

  if (input.difficulty) where.difficulty = input.difficulty
  if (input.isActive !== undefined) where.isActive = input.isActive
  if (input.board) where.reference = await resolveReferenceFilter(db.unseenComprehension, input.board, where)

  if (input.query) {
    where.OR = [
      { title: { contains: input.query, mode: "insensitive" } },
      { passage: { contains: input.query, mode: "insensitive" } },
      { instruction: { contains: input.query, mode: "insensitive" } },
      { source: { contains: input.query, mode: "insensitive" } },
      { reference: { has: input.query } },
      {
        questions: {
          some: {
            question: { contains: input.query, mode: "insensitive" },
          },
        },
      },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (input.sort === "newest") {
    orderBy = { createdAt: "desc" }
  } else if (input.sort === "oldest") {
    orderBy = { createdAt: "asc" }
  } else if (input.sort === "title_asc") {
    orderBy = { title: "asc" }
  } else if (input.sort === "title_desc") {
    orderBy = { title: "desc" }
  }

  const page = input.page ?? 1
  const limit = input.limit ?? 20
  const skip = (page - 1) * limit

  const [items, totalItems] = await Promise.all([
    db.unseenComprehension.findMany({
      where,
      take: limit,
      skip,
      orderBy,
      include: {
        subject: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
            code: true,
            group: true,
            classSubjects: {
              select: {
                classId: true,
                academicClass: {
                  select: {
                    id: true,
                    nameBn: true,
                    nameEn: true,
                  },
                },
              },
            },
          },
        },
        academicChapter: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
            position: true,
          },
        },
        questionType: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
            label: true,
            mark: true,
          },
        },
        questions: {
          orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
    db.unseenComprehension.count({ where }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    page,
    limit,
  }
}

export async function getUnseenComprehensionStats(
  db: PrismaClient,
  input: UnseenComprehensionStatsInput
) {
  const where: any = {
    deletedAt: null,
  }

  if (input.subjectId) where.subjectId = input.subjectId
  const chapterId = input.academicChapterId || input.chapterId
  if (chapterId) where.academicChapterId = chapterId

  const [total, active, easy, medium, hard] = await Promise.all([
    db.unseenComprehension.count({ where }),
    db.unseenComprehension.count({ where: { ...where, isActive: true } }),
    db.unseenComprehension.count({ where: { ...where, difficulty: "EASY" } }),
    db.unseenComprehension.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.unseenComprehension.count({ where: { ...where, difficulty: "HARD" } }),
  ])

  return {
    total,
    active,
    inactive: total - active,
    byDifficulty: {
      easy,
      medium,
      hard,
    },
  }
}

export async function getUnseenComprehensionById(
  db: PrismaClient,
  input: GetUnseenComprehensionInput
) {
  const item = await db.unseenComprehension.findFirst({
    where: {
      id: input.id,
      deletedAt: null,
    },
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
      questions: {
        orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
      },
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      updater: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })

  if (!item) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Unseen Comprehension with ID ${input.id} not found`,
    })
  }

  return item
}

export async function getUnseenBoardYears(
  db: PrismaClient,
  input: { subjectId: string; chapterId?: string; academicChapterId?: string }
) {
  const where: any = {
    subjectId: input.subjectId,
    deletedAt: null,
  }

  const chapterId = input.academicChapterId || input.chapterId
  if (chapterId) where.academicChapterId = chapterId

  const records = await db.unseenComprehension.findMany({
    where,
    select: { reference: true },
  })

  const uniqueRefs = new Set<string>()
  for (const r of records) {
    if (Array.isArray(r.reference)) {
      for (const ref of r.reference) {
        if (ref && typeof ref === "string" && ref.trim()) {
          uniqueRefs.add(ref.trim())
        }
      }
    }
  }

  return Array.from(uniqueRefs).sort()
}

export async function createUnseenComprehension(
  db: PrismaClient,
  input: CreateUnseenComprehensionInput,
  ctx?: { session?: { user?: { id?: string } } | null; tenantId?: string }
) {
  const chapterId = input.academicChapterId || input.chapterId || null
  const userId = ctx?.session?.user?.id || null

  const resolvedQuestionTypeId =
    input.questionTypeId || (await resolveUnseenComprehensionQuestionTypeId(db))

  const subQuestions = input.questions || []
  const computedMarks =
    input.totalMarks ??
    (subQuestions.length > 0
      ? subQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0)
      : 15)

  return db.unseenComprehension.create({
    data: {
      subjectId: input.subjectId,
      academicChapterId: chapterId,
      questionTypeId: resolvedQuestionTypeId,
      title: input.title,
      passage: input.passage,
      instruction: input.instruction,
      source: input.source,
      reference: sanitizeQuestionReferences(input.reference),
      session: input.session,
      difficulty: input.difficulty ?? "MEDIUM",
      totalMarks: computedMarks,
      isActive: input.isActive ?? true,
      createdById: userId,
      updatedById: userId,
      tenantId: ctx?.tenantId || null,
      isGlobal: !ctx?.tenantId,
      questions: {
        create: subQuestions.map((q, idx) => ({
          groupNumber: q.groupNumber ?? 1,
          groupTitle: q.groupTitle ?? null,
          itemLabel: q.itemLabel ?? null,
          orderIndex: q.orderIndex ?? idx,
          type: q.type ?? "INFORMATION_TRANSFER",
          question: q.question,
          options: q.options
            ? typeof q.options === "string"
              ? q.options
              : JSON.stringify(q.options)
            : "[]",
          answer: q.answer ?? null,
          answers: (q.answers ?? []).map((a) => a.trim()).filter(Boolean),
          explanation: q.explanation ?? null,
          marks: q.marks ?? 1.0,
        })),
      },
    },
    include: {
      subject: true,
      academicChapter: true,
      questionType: true,
      questions: {
        orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
      },
    },
  })
}

export async function updateUnseenComprehension(
  db: PrismaClient,
  input: UpdateUnseenComprehensionInput,
  ctx?: { session?: { user?: { id?: string } } | null }
) {
  const { id, questions, ...data } = input
  await getUnseenComprehensionById(db, { id })

  const chapterId =
    data.academicChapterId !== undefined ? data.academicChapterId : data.chapterId
  const userId = ctx?.session?.user?.id || null

  const subQuestions = questions !== undefined ? questions : null
  const computedMarks =
    data.totalMarks !== undefined
      ? data.totalMarks
      : subQuestions && subQuestions.length > 0
      ? subQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0)
      : undefined

  return db.$transaction(async (tx) => {
    if (subQuestions !== null) {
      await tx.unseenComprehensionQuestion.deleteMany({
        where: { unseenComprehensionId: id },
      })
      if (subQuestions.length > 0) {
        await tx.unseenComprehensionQuestion.createMany({
          data: subQuestions.map((q, idx) => ({
            unseenComprehensionId: id,
            groupNumber: q.groupNumber ?? 1,
            groupTitle: q.groupTitle ?? null,
            itemLabel: q.itemLabel ?? null,
            orderIndex: q.orderIndex ?? idx,
            type: q.type ?? "INFORMATION_TRANSFER",
            question: q.question,
            options: q.options
              ? typeof q.options === "string"
                ? q.options
                : JSON.stringify(q.options)
              : "[]",
            answer: q.answer ?? null,
            answers: (q.answers ?? []).map((a) => a.trim()).filter(Boolean),
            explanation: q.explanation ?? null,
            marks: q.marks ?? 1.0,
          })),
        })
      }
    }

    return tx.unseenComprehension.update({
      where: { id },
      data: {
        subjectId: data.subjectId,
        academicChapterId: chapterId !== undefined ? chapterId : undefined,
        questionTypeId: data.questionTypeId || undefined,
        title: data.title,
        passage: data.passage,
        instruction: data.instruction,
        source: data.source,
        reference: data.reference !== undefined ? sanitizeQuestionReferences(data.reference) : undefined,
        session: data.session,
        difficulty: data.difficulty,
        totalMarks: computedMarks,
        isActive: data.isActive,
        updatedById: userId,
      },
      include: {
        subject: true,
        academicChapter: true,
        questionType: true,
        questions: {
          orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
        },
      },
    })
  })
}

export async function deleteUnseenComprehension(
  db: PrismaClient,
  input: DeleteUnseenComprehensionInput,
  ctx?: { session?: { user?: { id?: string } } | null }
) {
  await getUnseenComprehensionById(db, { id: input.id })

  return db.unseenComprehension.update({
    where: { id: input.id },
    data: {
      deletedAt: new Date(),
      updatedById: ctx?.session?.user?.id || null,
    },
  })
}

export async function bulkDeleteUnseenComprehensions(
  db: PrismaClient,
  input: BulkDeleteUnseenComprehensionsInput,
  ctx?: { session?: { user?: { id?: string } } | null }
) {
  const userId = ctx?.session?.user?.id || null
  const res = await db.unseenComprehension.updateMany({
    where: {
      id: { in: input.ids },
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
      isActive: false,
      updatedById: userId || undefined,
    },
  })
  return { deletedCount: res.count }
}

export async function toggleUnseenComprehensionActive(
  db: PrismaClient,
  input: ToggleUnseenComprehensionActiveInput,
  ctx?: { session?: { user?: { id?: string } } | null }
) {
  await getUnseenComprehensionById(db, { id: input.id })

  return db.unseenComprehension.update({
    where: { id: input.id },
    data: {
      isActive: input.isActive,
      updatedById: ctx?.session?.user?.id || null,
    },
  })
}

export async function importUnseenComprehensions(
  db: PrismaClient,
  input: ImportUnseenComprehensionsInput,
  ctx?: { session?: { user?: { id?: string } } | null; tenantId?: string }
) {
  const results = []
  for (const item of input.items) {
    const created = await createUnseenComprehension(db, item, ctx)
    results.push(created)
  }
  return {
    count: results.length,
    items: results,
  }
}

export async function bulkToggleUnseenComprehensionActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.unseenComprehension.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
