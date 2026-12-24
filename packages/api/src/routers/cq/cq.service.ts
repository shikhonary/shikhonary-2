import { resolveReferenceFilter } from "../../utils/reference-filter"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import { categorizeReference, sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type {
  CreateCqInput,
  DeleteCqInput,
  GetCqInput,
  ListCqsInput,
  UpdateCqInput,
  BulkDeleteCqsInput,
  ToggleCqActiveInput,
  BulkToggleCqsActiveInput,
  ImportCqsInput,
  CqStatsInput,
  ResolveCqReportInput,
  AssignCqReportInput,
} from "./cq.schema"

export async function listCqs(db: PrismaClient, input: ListCqsInput) {
  const where: any = {}
  
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.chapterId && input.chapterId !== "All") where.chapterId = input.chapterId
  if (input.difficulty && input.difficulty !== "All") where.difficulty = input.difficulty
  if (input.source && input.source !== "All") where.source = input.source
  if (input.session && input.session !== "All") where.session = input.session

  if (input.isActive !== undefined && input.isActive !== "All") {
    if (typeof input.isActive === "boolean") {
      where.isActive = input.isActive
    } else if (input.isActive === "true" || input.isActive === "ACTIVE") {
      where.isActive = true
    } else if (input.isActive === "false" || input.isActive === "INACTIVE") {
      where.isActive = false
    }
  }

  if (input.hasReport !== undefined && input.hasReport !== "All") {
    const isReported = input.hasReport === true || input.hasReport === "YES" || input.hasReport === "true"
    const reports = await db.questionReport.findMany({
      where: { entityType: "CQ", status: { in: ["PENDING", "ASSIGNED"] } },
      select: { entityId: true },
      distinct: ["entityId"],
    })
    const reportedIds = reports.map((r) => r.entityId)
    if (isReported) {
      where.id = { in: reportedIds }
    } else {
      where.id = { notIn: reportedIds }
    }
  }

  if (input.board && input.board !== "All") {
    where.reference = await resolveReferenceFilter(db.cq, input.board, where)
  }

  if (input.query) {
    const queryConditions: any[] = [
      { questionA: { contains: input.query, mode: "insensitive" } },
      { questionB: { contains: input.query, mode: "insensitive" } },
      { questionC: { contains: input.query, mode: "insensitive" } },
      { questionD: { contains: input.query, mode: "insensitive" } },
      { context: { contains: input.query, mode: "insensitive" } },
      { source: { contains: input.query, mode: "insensitive" } },
      { session: { contains: input.query, mode: "insensitive" } },
      { reference: { has: input.query } },
      {
        answer: {
          explanation: { contains: input.query, mode: "insensitive" },
        },
      },
    ]
    if (where.OR) {
      where.AND = [
        ...(where.AND || []),
        { OR: where.OR },
        { OR: queryConditions },
      ]
      delete where.OR
    } else {
      where.OR = queryConditions
    }
  }

  let orderBy: any = { createdAt: "desc" }
  if (input.sort === "newest") {
    orderBy = { createdAt: "desc" }
  } else if (input.sort === "oldest") {
    orderBy = { createdAt: "asc" }
  } else if (input.sort === "question_asc") {
    orderBy = { questionA: "asc" }
  } else if (input.sort === "question_desc") {
    orderBy = { questionA: "desc" }
  } else if (input.sort === "context_asc") {
    orderBy = { context: "asc" }
  } else if (input.sort === "context_desc") {
    orderBy = { context: "desc" }
  }

  const page = input.page ?? 1
  const limit = input.limit ?? 20
  const skip = (page - 1) * limit

  const [items, totalItems] = await Promise.all([
    db.cq.findMany({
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
        chapter: {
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
        answer: true,
        attachments: {
          orderBy: {
            position: "asc",
          },
        },
      },
    }),
    db.cq.count({ where }),
  ])

  const itemIds = items.map((it) => it.id)
  const itemReports =
    itemIds.length > 0
      ? await db.questionReport.findMany({
          where: { entityType: "CQ", entityId: { in: itemIds } },
          select: {
            id: true,
            entityId: true,
            status: true,
            reportType: true,
            description: true,
            suggestedData: true,
            resolvedNote: true,
            resolvedAt: true,
            createdAt: true,
            resolver: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : []

  const reportMap = new Map<string, typeof itemReports>()
  for (const rep of itemReports) {
    if (!reportMap.has(rep.entityId)) reportMap.set(rep.entityId, [])
    reportMap.get(rep.entityId)!.push(rep)
  }

  const enhancedItems = items.map((item) => {
    const repList = reportMap.get(item.id) || []
    const hasActiveReport = repList.some((r) => r.status === "PENDING" || r.status === "ASSIGNED")
    return {
      ...item,
      hasReport: hasActiveReport,
      reports: repList,
    }
  })

  return {
    items: enhancedItems,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    page,
    limit,
  }
}

export async function getCqById(db: PrismaClient, input: GetCqInput) {
  const cq = await db.cq.findUnique({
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
      chapter: true,
      questionType: true,
      answer: true,
      attachments: {
        orderBy: {
          position: "asc",
        },
      },
    },
  })

  if (!cq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `CQ with ID ${input.id} not found`,
    })
  }

  return cq
}

export async function createCq(db: PrismaClient, input: CreateCqInput) {
  const { attachments, answer, context, contextCaption, contextBottomContent, ...data } = input
  const allAttachments = Array.isArray(attachments) ? [...attachments] : []
  const contextText = context?.trim() || null
  const captionText = contextCaption?.trim() || null
  const bottomText = contextBottomContent?.trim() || null
  const hasPassage = allAttachments.some(
    (a) => (a.type === "PASSAGE" || a.type === "text") && Boolean(a.content?.trim())
  )
  if ((contextText || captionText || bottomText) && !hasPassage) {
    allAttachments.unshift({
      type: "PASSAGE",
      content: contextText,
      caption: captionText,
      bottomContent: bottomText,
      position: 0,
    })
  }

  let resolvedQuestionTypeId = data.questionTypeId
  if (!resolvedQuestionTypeId) {
    const qt = await db.questionType.findFirst({
      where: {
        OR: [
          { label: { contains: "CQ", mode: "insensitive" } },
          { nameEn: { contains: "CQ", mode: "insensitive" } },
          { label: { contains: "Creative", mode: "insensitive" } },
          { nameEn: { contains: "Creative", mode: "insensitive" } },
        ],
        isActive: true,
        subjects: {
          some: {
            subjectId: data.subjectId,
          },
        },
      },
      select: { id: true },
    })
    if (qt) {
      resolvedQuestionTypeId = qt.id
    } else {
      const defaultCqQt = await db.questionType.findFirst({
        where: {
          OR: [
            { label: { contains: "CQ", mode: "insensitive" } },
            { nameEn: { contains: "CQ", mode: "insensitive" } },
            { label: { contains: "Creative", mode: "insensitive" } },
            { nameEn: { contains: "Creative", mode: "insensitive" } },
          ],
          isActive: true,
        },
        select: { id: true },
      })
      if (defaultCqQt) {
        resolvedQuestionTypeId = defaultCqQt.id
      }
    }
  }

  // Create standard 10-mark distribution if not specified
  const marksDistribution = data.marks || { a: 1, b: 2, c: data.questionC ? 3 : 0, d: data.questionD ? 4 : 0 }

  const refList = Array.isArray(data.reference) ? [...data.reference] : []

  const currentYear = new Date().getFullYear().toString()
  const resolvedSource = resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : "সহায়ক সংকলন")
  const resolvedSession = data.session ? data.session.trim() : (data.year ? String(data.year) : currentYear)

  const createdCq = await db.cq.create({
    data: {
      subjectId: data.subjectId,
      chapterId: data.chapterId,
      questionA: data.questionA,
      questionB: data.questionB,
      questionC: data.questionC || null,
      questionD: data.questionD || null,
      context: null, // Actual context is stored in QuestionAttachment
      reference: refList,
      source: resolvedSource,
      session: resolvedSession,
      difficulty: data.difficulty,
      marks: marksDistribution,
      questionTypeId: resolvedQuestionTypeId || undefined,
      isActive: data.isActive,
      answer: answer
        ? {
            create: {
              answerA: answer.answerA || null,
              answerB: answer.answerB || null,
              answerC: answer.answerC || null,
              answerD: answer.answerD || null,
              explanation: answer.explanation || null,
            },
          }
        : undefined,
      attachments: allAttachments.length > 0
        ? {
            create: allAttachments.map((att, idx) => ({
              type: att.type ?? "image",
              caption: att.caption ?? null,
              content: att.content ?? null,
              url: att.url ?? null,
              table: att.table ?? undefined,
              bottomContent: att.bottomContent ?? null,
              tableBorder: att.tableBorder ?? false,
              position: att.position !== undefined && att.position !== null ? att.position : idx,
            })),
          }
        : undefined,
    } as any,
    include: {
      answer: true,
      attachments: {
        orderBy: {
          position: "asc",
        },
      },
    },
  })

  // Check if any attachment is of type 'image' but has missing or placeholder URL
  const missingImageAttachments = allAttachments.filter(
    (att) =>
      att.type?.toLowerCase() === "image" &&
      (!att.url || !att.url.trim() || att.url === "text-context" || att.url.toLowerCase() === "null")
  )

  if (missingImageAttachments.length > 0) {
    const captions = missingImageAttachments
      .map((att, i) => (att.caption ? `"${att.caption}"` : `Image #${i + 1}`))
      .join(", ")

    await db.questionReport.create({
      data: {
        entityType: "CQ",
        entityId: createdCq.id,
        reportType: "MISSING_IMAGE",
        description: `Image URL missing for ${missingImageAttachments.length} image attachment(s): ${captions}`,
        status: "PENDING",
      },
    })
  }

  return createdCq
}

export async function updateCq(db: PrismaClient, input: UpdateCqInput) {
  const { id, attachments, answer, context, contextCaption, contextBottomContent, ...data } = input

  // Verify existence and load existing attachments
  const existingCq = await getCqById(db, { id })

  // Synchronize context and captions with QuestionAttachment when attachments is not explicitly provided
  if (attachments === undefined && (context !== undefined || contextCaption !== undefined || contextBottomContent !== undefined)) {
    const textAtt = existingCq.attachments?.find(
      (a) => (a.type === "PASSAGE" || a.type === "text") && Boolean(a.content?.trim())
    ) || existingCq.attachments?.find(
      (a) => a.type === "PASSAGE" || (a.type === "text" && !a.url) || a.url === "text-context"
    )

    const trimmedContext = context !== undefined ? (context?.trim() || null) : (textAtt?.content || null)
    const trimmedCaption = contextCaption !== undefined ? (contextCaption?.trim() || null) : (textAtt?.caption || null)
    const trimmedBottom = contextBottomContent !== undefined ? (contextBottomContent?.trim() || null) : (textAtt?.bottomContent || null)

    if (trimmedContext || trimmedCaption || trimmedBottom) {
      if (textAtt) {
        await db.questionAttachment.update({
          where: { id: textAtt.id },
          data: {
            content: trimmedContext,
            caption: trimmedCaption,
            bottomContent: trimmedBottom,
            type: "PASSAGE",
            url: null,
          },
        })
      } else {
        await db.questionAttachment.create({
          data: {
            cqId: id,
            type: "PASSAGE",
            content: trimmedContext,
            caption: trimmedCaption,
            bottomContent: trimmedBottom,
            url: null,
            position: 0,
          },
        })
      }
    } else {
      // Context and captions were cleared by the user
      if (textAtt) {
        await db.questionAttachment.delete({
          where: { id: textAtt.id },
        })
      }
    }
  }

  let resolvedQuestionTypeId = data.questionTypeId
  if (!resolvedQuestionTypeId && data.subjectId) {
    const qt = await db.questionType.findFirst({
      where: {
        OR: [
          { label: { contains: "CQ", mode: "insensitive" } },
          { nameEn: { contains: "CQ", mode: "insensitive" } },
          { label: { contains: "Creative", mode: "insensitive" } },
          { nameEn: { contains: "Creative", mode: "insensitive" } },
        ],
        isActive: true,
        subjects: {
          some: {
            subjectId: data.subjectId,
          },
        },
      },
      select: { id: true },
    })
    if (qt) {
      resolvedQuestionTypeId = qt.id
    }
  }

  // Create standard marks distribution if questionD or questionC changes
  let marksDistribution = data.marks
  if (!marksDistribution && (data.questionD !== undefined || data.questionC !== undefined)) {
    marksDistribution = { a: 1, b: 2, c: data.questionC ? 3 : 0, d: data.questionD ? 4 : 0 }
  }

  const resolvedReference = data.reference !== undefined ? sanitizeQuestionReferences(data.reference) : undefined

  const updateData: any = {
    subjectId: data.subjectId,
    chapterId: data.chapterId,
    questionA: data.questionA,
    questionB: data.questionB,
    questionC: data.questionC !== undefined ? (data.questionC || null) : undefined,
    questionD: data.questionD !== undefined ? (data.questionD || null) : undefined,
    context: null, // As question attachment is the actual context, do not put it in context value
    reference: resolvedReference,
    source: data.source !== undefined ? (data.source?.trim() || null) : undefined,
    session: data.session !== undefined
      ? (data.session?.trim() || null)
      : (data.year !== undefined ? String(data.year) : undefined),
    difficulty: data.difficulty,
    marks: marksDistribution !== undefined ? marksDistribution : undefined,
    questionTypeId: resolvedQuestionTypeId || undefined,
    isActive: data.isActive,
    answer: answer
      ? {
          upsert: {
            create: {
              answerA: answer.answerA || null,
              answerB: answer.answerB || null,
              answerC: answer.answerC || null,
              answerD: answer.answerD || null,
              explanation: answer.explanation || null,
            },
            update: {
              answerA: answer.answerA !== undefined ? answer.answerA : undefined,
              answerB: answer.answerB !== undefined ? answer.answerB : undefined,
              answerC: answer.answerC !== undefined ? answer.answerC : undefined,
              answerD: answer.answerD !== undefined ? answer.answerD : undefined,
              explanation: answer.explanation !== undefined ? answer.explanation : undefined,
            },
          },
        }
      : undefined,
  }

  if (attachments !== undefined) {
    const allAttachments = Array.isArray(attachments) ? [...attachments] : []
    updateData.attachments = allAttachments.length > 0
      ? {
          deleteMany: {},
          create: allAttachments.map((att, idx) => ({
            type: att.type ?? "image",
            caption: att.caption ?? null,
            content: att.content ?? null,
            url: att.url ?? null,
            table: att.table ?? undefined,
            bottomContent: att.bottomContent ?? null,
            tableBorder: att.tableBorder ?? false,
            position: att.position !== undefined && att.position !== null ? att.position : idx,
          })),
        }
      : { deleteMany: {} }
  }

  return db.cq.update({
    where: { id },
    data: updateData,
    include: {
      answer: true,
      attachments: {
        orderBy: {
          position: "asc",
        },
      },
    },
  })
}

export async function deleteCq(db: PrismaClient, input: DeleteCqInput) {
  await getCqById(db, { id: input.id })

  return db.cq.delete({
    where: { id: input.id },
  })
}

export async function bulkDeleteCqs(db: PrismaClient, input: BulkDeleteCqsInput) {
  const res = await db.cq.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function toggleCqActive(db: PrismaClient, input: ToggleCqActiveInput) {
  await getCqById(db, { id: input.id })

  return db.cq.update({
    where: { id: input.id },
    data: { isActive: input.isActive },
  })
}

export async function bulkToggleCqsActive(
  db: PrismaClient,
  input: BulkToggleCqsActiveInput
) {
  const res = await db.cq.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}

export async function importCqs(db: PrismaClient, input: ImportCqsInput) {
  const defaultCqQt = await db.questionType.findFirst({
    where: {
      OR: [
        { label: { contains: "CQ", mode: "insensitive" } },
        { nameEn: { contains: "CQ", mode: "insensitive" } },
        { label: { contains: "Creative", mode: "insensitive" } },
        { nameEn: { contains: "Creative", mode: "insensitive" } },
      ],
      isActive: true,
    },
    select: { id: true },
  })

  const subjectQtCache: Record<string, string> = {}

  const created = await db.$transaction(
    async (tx) => {
      const results = []
      for (const cq of input.cqs) {
        const { attachments, answer, ...data } = cq
        const allAttachments = Array.isArray(attachments) ? [...attachments] : []
        if (data.context && data.context.trim() && allAttachments.length === 0) {
          allAttachments.push({
            url: "text-context",
            type: "text",
            caption: data.context.trim(),
            position: 99,
          })
        }

        let resolvedQuestionTypeId = data.questionTypeId
        if (!resolvedQuestionTypeId) {
          if (data.subjectId) {
            const qt = await tx.questionType.findFirst({
              where: {
                OR: [
                  { label: { contains: "CQ", mode: "insensitive" } },
                  { nameEn: { contains: "CQ", mode: "insensitive" } },
                  { label: { contains: "Creative", mode: "insensitive" } },
                  { nameEn: { contains: "Creative", mode: "insensitive" } },
                ],
                isActive: true,
                subjects: {
                  some: {
                    subjectId: data.subjectId,
                  },
                },
              },
              select: { id: true },
            })
            if (qt) {
              resolvedQuestionTypeId = qt.id
            } else if (defaultCqQt) {
              resolvedQuestionTypeId = defaultCqQt.id
            }
          } else if (defaultCqQt) {
            resolvedQuestionTypeId = defaultCqQt.id
          }
        }

        const marksDistribution = data.marks || { a: 1, b: 2, c: data.questionC ? 3 : 0, d: data.questionD ? 4 : 0 }

        const refList = Array.isArray(data.reference) ? [...data.reference] : []

        const currentYear = new Date().getFullYear().toString()
        const resolvedSource = resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : "সহায়ক সংকলন")
        const resolvedSession = data.session ? data.session.trim() : (data.year ? String(data.year) : currentYear)

        const createdCq = await tx.cq.create({
          data: {
            subjectId: data.subjectId,
            chapterId: data.chapterId,
            questionA: data.questionA,
            questionB: data.questionB,
            questionC: data.questionC || null,
            questionD: data.questionD || null,
            context: data.context || null,
            reference: refList,
            source: resolvedSource,
            session: resolvedSession,
            difficulty: data.difficulty ?? "MEDIUM",
            marks: marksDistribution,
            questionTypeId: resolvedQuestionTypeId || undefined,
            isActive: data.isActive ?? true,
            answer: answer
              ? {
                  create: {
                    answerA: answer.answerA || null,
                    answerB: answer.answerB || null,
                    answerC: answer.answerC || null,
                    answerD: answer.answerD || null,
                    explanation: answer.explanation || null,
                  },
                }
              : undefined,
            attachments: allAttachments.length > 0
              ? {
                  create: allAttachments.map((att, idx) => ({
                    type: att.type ?? "image",
                    caption: att.caption ?? null,
                    content: att.content ?? null,
                    url: att.url ?? null,
                    table: att.table ?? undefined,
                    bottomContent: att.bottomContent ?? null,
                    tableBorder: att.tableBorder ?? false,
                    position: att.position !== undefined && att.position !== null ? att.position : idx,
                  })),
                }
              : undefined,
          } as any,
        })

        // Check if any attachment is of type 'image' but has missing or placeholder URL
        const missingImageAttachments = allAttachments.filter(
          (att) =>
            att.type?.toLowerCase() === "image" &&
            (!att.url || !att.url.trim() || att.url === "text-context" || att.url.toLowerCase() === "null")
        )

        if (missingImageAttachments.length > 0) {
          const captions = missingImageAttachments
            .map((att, i) => (att.caption ? `"${att.caption}"` : `Image #${i + 1}`))
            .join(", ")

          await tx.questionReport.create({
            data: {
              entityType: "CQ",
              entityId: createdCq.id,
              reportType: "MISSING_IMAGE",
              description: `Image URL missing for ${missingImageAttachments.length} image attachment(s): ${captions}`,
              status: "PENDING",
            },
          })
        }

        results.push(createdCq)
      }
      return results
    },
    {
      timeout: 30000,
    }
  )

  return { importedCount: created.length }
}

export async function getCqStats(db: PrismaClient, input: CqStatsInput = {}) {
  const where: any = {}
  if (input.subjectId) where.subjectId = input.subjectId
  if (input.chapterId) where.chapterId = input.chapterId

  const [totalCount, activeCount, inactiveCount, easyCount, mediumCount, hardCount] = await Promise.all([
    db.cq.count({ where }),
    db.cq.count({ where: { ...where, isActive: true } }),
    db.cq.count({ where: { ...where, isActive: false } }),
    db.cq.count({ where: { ...where, difficulty: "EASY" } }),
    db.cq.count({ where: { ...where, difficulty: "MEDIUM" } }),
    db.cq.count({ where: { ...where, difficulty: "HARD" } }),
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

export async function getBoardYears(
  db: PrismaClient,
  input: { subjectId?: string; chapterId?: string } = {}
) {
  const where: any = {
    OR: [
      { NOT: { reference: { equals: [] } } },
      { AND: [{ source: { not: null } }, { session: { not: null } }] },
    ],
  }
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.chapterId && input.chapterId !== "All") where.chapterId = input.chapterId

  const questions = await db.cq.findMany({
    where,
    select: { reference: true, source: true, session: true },
  })

  const countMap = new Map<string, number>()
  for (const q of questions) {
    if (q.source && q.session) {
      const key = `${q.source}-${q.session}`
      countMap.set(key, (countMap.get(key) || 0) + 1)
    }
    for (const ref of q.reference || []) {
      if (!ref) continue
      if (q.source && q.session && ref === `${q.source}-${q.session}`) continue
      countMap.set(ref, (countMap.get(ref) || 0) + 1)
    }
  }

  const categoryOrder: Record<string, number> = {
    BOARD: 1,
    CADET: 2,
    SCHOOL: 3,
    TEST_EXAM: 4,
    TEXTBOOK: 5,
    OTHER: 6,
  }

  return Array.from(countMap.entries())
    .map(([rawRef, count]) => {
      const parts = rawRef.split("-")
      const yearStr = parts[parts.length - 1]
      const year = !isNaN(Number(yearStr)) ? Number(yearStr) : 0
      const boardName = parts.length > 1 ? parts.slice(0, parts.length - 1).join("-") : rawRef
      const category = categorizeReference(rawRef)
      return {
        rawRef,
        boardName,
        year,
        category,
        count,
      }
    })
    .sort((a, b) => {
      const diff = (categoryOrder[a.category] || 99) - (categoryOrder[b.category] || 99)
      if (diff !== 0) return diff
      return b.count - a.count
    })
}

export async function resolveCqReport(
  db: PrismaClient,
  input: ResolveCqReportInput,
  userId?: string | null
) {
  const { cqId, reportId, resolvedNote } = input

  const cq = await db.cq.findUnique({
    where: { id: cqId },
    select: { id: true },
  })

  if (!cq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `CQ with ID ${cqId} not found`,
    })
  }

  const whereClause: any = {
    entityType: "CQ",
    entityId: cqId,
  }

  if (reportId) {
    whereClause.id = reportId
  }

  const existingReports = await db.questionReport.findMany({
    where: whereClause,
  })

  if (existingReports.length === 0) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "No report found for this CQ question",
    })
  }

  const result = await db.questionReport.updateMany({
    where: whereClause,
    data: {
      status: "RESOLVED",
      resolvedNote: resolvedNote?.trim() || "Resolved by admin",
      resolvedById: userId ?? null,
      resolvedAt: new Date(),
    },
  })

  return {
    success: true,
    resolvedCount: result.count,
  }
}

export async function assignCqReport(
  db: PrismaClient,
  input: AssignCqReportInput,
  currentUserId?: string | null
) {
  const { cqId, reportId, assignedToId, note } = input

  const cq = await db.cq.findUnique({
    where: { id: cqId },
    select: { id: true },
  })

  if (!cq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `CQ with ID ${cqId} not found`,
    })
  }

  const assignee = await db.user.findUnique({
    where: { id: assignedToId },
    select: { id: true, name: true, email: true },
  })

  if (!assignee) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Assignee user with ID ${assignedToId} not found`,
    })
  }

  const whereClause: any = {
    entityType: "CQ",
    entityId: cqId,
  }

  if (reportId) {
    whereClause.id = reportId
  }

  const existingReports = await db.questionReport.findMany({
    where: whereClause,
  })

  if (existingReports.length === 0) {
    const newReport = await db.questionReport.create({
      data: {
        entityType: "CQ",
        entityId: cqId,
        reportType: "OTHER",
        description: note?.trim() || "প্রশ্ন পর্যালোচনা ও যাচাইয়ের জন্য দায়িত্ব অর্পণ করা হয়েছে",
        status: "ASSIGNED",
        reportedById: currentUserId ?? null,
        resolvedById: assignedToId,
        resolvedNote: note?.trim() || null,
        resolvedAt: null,
      },
    })

    return {
      success: true,
      assignedCount: 1,
      assignee,
      createdReportId: newReport.id,
    }
  }

  const result = await db.questionReport.updateMany({
    where: whereClause,
    data: {
      status: "ASSIGNED",
      resolvedById: assignedToId,
      resolvedNote: note?.trim() || null,
      resolvedAt: null,
    },
  })

  return {
    success: true,
    assignedCount: result.count,
    assignee,
  }
}

