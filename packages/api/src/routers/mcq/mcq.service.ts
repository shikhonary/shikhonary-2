import { resolveReferenceFilter } from "../../utils/reference-filter"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import { categorizeReference, isIgnoredReference, sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type {
  CreateMcqInput,
  DeleteMcqInput,
  GetMcqInput,
  ListMcqsInput,
  UpdateMcqInput,
  BulkDeleteMcqsInput,
  ToggleMcqActiveInput,
  BulkToggleMcqsActiveInput,
  BulkUpdateMcqsSourceInput,
  ImportMcqsInput,
  McqStatsInput,
  ResolveMcqReportInput,
  AssignMcqReportInput,
} from "./mcq.schema"

export async function listMcqs(db: PrismaClient, input: ListMcqsInput) {
  const where: any = {}
  
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.chapterId && input.chapterId !== "All") where.chapterId = input.chapterId
  if (input.type && input.type !== "All") where.type = input.type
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
      where: { entityType: "MCQ", status: { in: ["PENDING", "ASSIGNED"] } },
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
    if (input.board === "SCHOOL_ALL") {
      const questionsWithRef = await db.mcq.findMany({
        where: {
          NOT: { reference: { equals: [] } },
          ...(where.subjectId ? { subjectId: where.subjectId } : {}),
          ...(where.chapterId ? { chapterId: where.chapterId } : {}),
        },
        select: { reference: true },
      })
      const schoolRefs = new Set<string>()
      for (const q of questionsWithRef) {
        for (const ref of q.reference || []) {
          if (!ref || isIgnoredReference(ref)) continue
          if (categorizeReference(ref) === "SCHOOL") {
            schoolRefs.add(ref)
          }
        }
      }
      if (schoolRefs.size > 0) {
        where.reference = { hasSome: Array.from(schoolRefs) }
      } else {
        where.id = "__NO_MATCHING_SCHOOL_MCQ__"
      }
    } else {
      where.reference = await resolveReferenceFilter(db.mcq, input.board, where)
    }
  }

  if (input.query) {
    where.OR = [
      { question: { contains: input.query, mode: "insensitive" } },
      { explanation: { contains: input.query, mode: "insensitive" } },
      { reference: { has: input.query } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (input.sort === "newest") {
    orderBy = { createdAt: "desc" }
  } else if (input.sort === "oldest") {
    orderBy = { createdAt: "asc" }
  } else if (input.sort === "question_asc") {
    orderBy = { question: "asc" }
  } else if (input.sort === "question_desc") {
    orderBy = { question: "desc" }
  }

  const page = input.page ?? 1
  const limit = input.limit ?? 20
  const skip = (page - 1) * limit

  const [items, totalItems] = await Promise.all([
    db.mcq.findMany({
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
        attachments: {
          orderBy: {
            position: "asc",
          },
        },
      },
    }),
    db.mcq.count({ where }),
  ])

  const itemIds = items.map((it) => it.id)
  const itemReports =
    itemIds.length > 0
      ? await db.questionReport.findMany({
          where: { entityType: "MCQ", entityId: { in: itemIds } },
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

export async function getMcqById(db: PrismaClient, input: GetMcqInput) {
  const mcq = await db.mcq.findUnique({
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
      attachments: {
        orderBy: {
          position: "asc",
        },
      },
    },
  })

  if (!mcq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `MCQ with ID ${input.id} not found`,
    })
  }

  return mcq
}

export async function createMcq(db: PrismaClient, input: CreateMcqInput) {
  const { attachments, context, contextCaption, contextBottomContent, ...data } = input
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
          { label: { contains: "MCQ", mode: "insensitive" } },
          { nameEn: { contains: "MCQ", mode: "insensitive" } },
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
      const defaultMcqQt = await db.questionType.findFirst({
        where: {
          OR: [
            { label: { contains: "MCQ", mode: "insensitive" } },
            { nameEn: { contains: "MCQ", mode: "insensitive" } },
          ],
          isActive: true,
        },
        select: { id: true },
      })
      if (defaultMcqQt) {
        resolvedQuestionTypeId = defaultMcqQt.id
      }
    }
  }

  const refList = sanitizeQuestionReferences(data.reference)

  const currentYear = new Date().getFullYear().toString()
  const itemSource = resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : "গাইড বুক")
  const itemSession = data.session ? data.session.trim() : (data.year ? String(data.year) : currentYear)

  return db.mcq.create({
    data: {
      subjectId: data.subjectId,
      chapterId: data.chapterId,
      question: data.question,
      answer: data.answer,
      options: data.options,
      statements: data.statements,
      type: data.type,
      isMath: data.isMath,
      reference: refList,
      source: itemSource,
      session: itemSession,
      explanation: data.explanation,
      questionUrl: data.questionUrl,
      difficulty: data.difficulty,
      questionTypeId: resolvedQuestionTypeId || undefined,
      isActive: data.isActive,
      attachments: allAttachments.length > 0 ? {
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
      } : undefined,
    } as any,
  })
}

export async function updateMcq(db: PrismaClient, input: UpdateMcqInput) {
  const { id, attachments, context, contextCaption, contextBottomContent, ...data } = input

  // Verify existence and load existing attachments
  const existingMcq = await getMcqById(db, { id })

  // Synchronize context and captions with QuestionAttachment when attachments is not explicitly provided
  if (attachments === undefined && (context !== undefined || contextCaption !== undefined || contextBottomContent !== undefined)) {
    const textAtt = existingMcq.attachments?.find(
      (a) => (a.type === "PASSAGE" || a.type === "text") && Boolean(a.content?.trim())
    ) || existingMcq.attachments?.find(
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
            mcqId: id,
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
          { label: { contains: "MCQ", mode: "insensitive" } },
          { nameEn: { contains: "MCQ", mode: "insensitive" } },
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
      const defaultMcqQt = await db.questionType.findFirst({
        where: {
          OR: [
            { label: { contains: "MCQ", mode: "insensitive" } },
            { nameEn: { contains: "MCQ", mode: "insensitive" } },
          ],
          isActive: true,
        },
        select: { id: true },
      })
      if (defaultMcqQt) {
        resolvedQuestionTypeId = defaultMcqQt.id
      }
    }
  }

  const resolvedReference = data.reference !== undefined ? sanitizeQuestionReferences(data.reference) : undefined

  const updateData: any = {
    subjectId: data.subjectId,
    chapterId: data.chapterId,
    question: data.question,
    answer: data.answer,
    options: data.options,
    statements: data.statements,
    type: data.type,
    isMath: data.isMath,
    reference: resolvedReference,
    explanation: data.explanation,
    questionUrl: data.questionUrl,
    difficulty: data.difficulty,
    questionTypeId: resolvedQuestionTypeId || undefined,
    isActive: data.isActive,
  }

  if (attachments !== undefined) {
    const allAttachments = Array.isArray(attachments) ? [...attachments] : []
    updateData.attachments = {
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
  }

  if (data.source !== undefined) {
    updateData.source = data.source ? data.source.trim() : null
  }

  if (data.session !== undefined) {
    updateData.session = data.session ? data.session.trim() : null
  }

  return db.mcq.update({
    where: { id },
    data: updateData,
  })
}

export async function deleteMcq(db: PrismaClient, input: DeleteMcqInput) {
  await getMcqById(db, { id: input.id })

  return db.mcq.delete({
    where: { id: input.id },
  })
}

export async function bulkDeleteMcqs(db: PrismaClient, input: BulkDeleteMcqsInput) {
  const res = await db.mcq.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function toggleMcqActive(db: PrismaClient, input: ToggleMcqActiveInput) {
  await getMcqById(db, { id: input.id })

  return db.mcq.update({
    where: { id: input.id },
    data: { isActive: input.isActive },
  })
}

export async function bulkToggleMcqsActive(
  db: PrismaClient,
  input: BulkToggleMcqsActiveInput
) {
  const res = await db.mcq.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}

export async function bulkUpdateMcqsSource(
  db: PrismaClient,
  input: BulkUpdateMcqsSourceInput
) {
  const res = await db.mcq.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      source: input.source,
    },
  })
  return { updatedCount: res.count, source: input.source }
}

export async function importMcqs(db: PrismaClient, input: ImportMcqsInput) {
  // Query for the default MCQ question type once to avoid querying inside the transaction loop if possible
  const defaultMcqQt = await db.questionType.findFirst({
    where: {
      OR: [
        { label: { contains: "MCQ", mode: "insensitive" } },
        { nameEn: { contains: "MCQ", mode: "insensitive" } },
      ],
      isActive: true,
    },
    select: { id: true },
  })

  const currentYear = new Date().getFullYear().toString()
  const fallbackSource = input.source?.trim() || "গাইড বুক"
  const fallbackSession = input.session?.trim() || currentYear
  const fallbackDifficulty = input.difficulty || "MEDIUM"

  // Use transaction to support nested attachments with a timeout limit
  const created = await db.$transaction(
    async (tx) => {
      const results = []
      for (const mcq of input.mcqs) {
        const { attachments, context, ...data } = mcq
        const allAttachments = Array.isArray(attachments) ? [...attachments] : []
        if (context && context.trim() && allAttachments.length === 0) {
          allAttachments.push({
            url: "text-context",
            type: "text",
            caption: context.trim(),
            position: 99,
          })
        }

        let resolvedQuestionTypeId = data.questionTypeId
        if (!resolvedQuestionTypeId) {
          if (data.subjectId) {
            const qt = await tx.questionType.findFirst({
              where: {
                OR: [
                  { label: { contains: "MCQ", mode: "insensitive" } },
                  { nameEn: { contains: "MCQ", mode: "insensitive" } },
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
            } else if (defaultMcqQt) {
              resolvedQuestionTypeId = defaultMcqQt.id
            }
          } else if (defaultMcqQt) {
            resolvedQuestionTypeId = defaultMcqQt.id
          }
        }

        const refList = sanitizeQuestionReferences(data.reference)

        const itemSource = resolveSanitizedQuestionSource(data.reference, data.source ? data.source.trim() : fallbackSource)
        const itemSession = data.session ? data.session.trim() : (data.year ? String(data.year) : fallbackSession)

        const createdMcq = await tx.mcq.create({
          data: {
            subjectId: data.subjectId,
            chapterId: data.chapterId,
            question: data.question,
            answer: data.answer,
            options: data.options,
            statements: data.statements || [],
            type: data.type,
            isMath: data.isMath ?? false,
            reference: refList,
            source: itemSource,
            session: itemSession,
            explanation: data.explanation,
            questionUrl: data.questionUrl,
            difficulty: data.difficulty ?? fallbackDifficulty,
            questionTypeId: resolvedQuestionTypeId || undefined,
            isActive: data.isActive ?? true,
            attachments: allAttachments.length > 0 ? {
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
            } : undefined,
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
              entityType: "MCQ",
              entityId: createdMcq.id,
              reportType: "MISSING_IMAGE",
              description: `Image URL missing for ${missingImageAttachments.length} image attachment(s): ${captions}`,
              status: "PENDING",
            },
          })
        }

        results.push(createdMcq)
      }
      return results
    },
    {
      timeout: 30000, // 30 seconds maximum transaction timeout
    }
  )
  return { importedCount: created.length }
}

export async function getMcqStats(db: PrismaClient, input: McqStatsInput = {}) {
  const where: any = {}
  if (input.subjectId) where.subjectId = input.subjectId
  if (input.chapterId) where.chapterId = input.chapterId

  const [totalCount, activeCount, inactiveCount, mathCount, typeGroups] = await Promise.all([
    db.mcq.count({ where }),
    db.mcq.count({ where: { ...where, isActive: true } }),
    db.mcq.count({ where: { ...where, isActive: false } }),
    db.mcq.count({ where: { ...where, isMath: true } }),
    db.mcq.groupBy({
      by: ["type"],
      where,
      _count: { id: true },
    }),
  ])

  const typeCounts = {
    SINGLE: 0,
    MULTIPLE: 0,
    COMBINED: 0,
  }

  for (const group of typeGroups) {
    if (group.type in typeCounts) {
      typeCounts[group.type as keyof typeof typeCounts] = group._count.id
    }
  }

  return {
    totalCount,
    activeCount,
    inactiveCount,
    mathCount,
    typeCounts,
  }
}

export async function getBoardYears(
  db: PrismaClient,
  input: { subjectId?: string; chapterId?: string } = {}
) {
  const where: any = {
    NOT: { reference: { equals: [] } },
  }
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.chapterId && input.chapterId !== "All") where.chapterId = input.chapterId

  const questions = await db.mcq.findMany({
    where,
    select: { reference: true },
  })

  const countMap = new Map<string, number>()
  for (const q of questions) {
    for (const ref of q.reference || []) {
      if (!ref || isIgnoredReference(ref)) continue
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

export async function resolveMcqReport(
  db: PrismaClient,
  input: ResolveMcqReportInput,
  userId?: string | null
) {
  const { mcqId, reportId, resolvedNote } = input

  const mcq = await db.mcq.findUnique({
    where: { id: mcqId },
    select: { id: true },
  })

  if (!mcq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `MCQ with ID ${mcqId} not found`,
    })
  }

  const whereClause: any = {
    entityType: "MCQ",
    entityId: mcqId,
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
      message: "No report found for this MCQ question",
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

export async function assignMcqReport(
  db: PrismaClient,
  input: AssignMcqReportInput,
  currentUserId?: string | null
) {
  const { mcqId, reportId, assignedToId, note } = input

  const mcq = await db.mcq.findUnique({
    where: { id: mcqId },
    select: { id: true },
  })

  if (!mcq) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `MCQ with ID ${mcqId} not found`,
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
    entityType: "MCQ",
    entityId: mcqId,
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
        entityType: "MCQ",
        entityId: mcqId,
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

