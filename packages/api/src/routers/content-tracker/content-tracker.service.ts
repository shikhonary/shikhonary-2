import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import type { SpellingSuggestionPayload } from "@workspace/utils"
import type {
  GetGlobalSummaryInput,
  GetSubjectPipelineInput,
  GetMissingAttachmentsInput,
  UpdateAttachmentUrlInput,
  ToggleQuestionActiveInput,
  GetQualityQueueInput,
  ResolveReportInput,
  ApplySpellingSuggestionInput,
} from "./content-tracker.schema"

export async function getGlobalSummary(
  db: PrismaClient,
  input: GetGlobalSummaryInput,
) {
  const [
    subjects,
    totalMcq,
    activeMcq,
    totalCq,
    activeCq,
    totalSa,
    activeSa,
    totalVisualAttachments,
    uploadedVisualAttachments,
    totalTables,
    pendingReports,
    resolvedReports,
    missingImageReports,
    contentErrorReports,
  ] = await Promise.all([
    db.academicSubject.findMany({
      where: input.classId
        ? { classSubjects: { some: { classId: input.classId } } }
        : undefined,
      include: {
        classSubjects: {
          include: {
            academicClass: true,
          },
        },
        chapters: {
          select: { id: true },
        },
        _count: {
          select: {
            mcqs: true,
            cqs: true,
            shortAnswers: true,
          },
        },
      },
      orderBy: { nameEn: "asc" },
    }),
    db.mcq.count(),
    db.mcq.count({ where: { isActive: true } }),
    db.cq.count(),
    db.cq.count({ where: { isActive: true } }),
    db.shortAnswer.count(),
    db.shortAnswer.count({ where: { isActive: true } }),
    db.questionAttachment.count({
      where: { type: { in: ["DIAGRAM", "IMAGE", "CHART", "MAP"] } },
    }),
    db.questionAttachment.count({
      where: {
        type: { in: ["DIAGRAM", "IMAGE", "CHART", "MAP"] },
        url: { not: null },
      },
    }),
    db.questionAttachment.count({
      where: { type: "TABLE" },
    }),
    db.questionReport.count({ where: { status: "PENDING" } }),
    db.questionReport.count({ where: { status: "RESOLVED" } }),
    db.questionReport.count({
      where: { reportType: "MISSING_IMAGE", status: "PENDING" },
    }),
    db.questionReport.count({
      where: { reportType: "CONTENT_ERROR", status: "PENDING" },
    }),
  ])

  const totalQuestions = totalMcq + totalCq + totalSa
  const totalActive = activeMcq + activeCq + activeSa
  const totalInactive = totalQuestions - totalActive
  const activePercentage =
    totalQuestions > 0 ? Math.round((totalActive / totalQuestions) * 100) : 100

  const missingVisualAttachments =
    totalVisualAttachments - uploadedVisualAttachments
  const attachmentProgressPercentage =
    totalVisualAttachments > 0
      ? Math.round((uploadedVisualAttachments / totalVisualAttachments) * 100)
      : 100

  const subjectOptions = subjects.map((s) => ({
    id: s.id,
    nameBn: s.nameBn,
    nameEn: s.nameEn,
    code: s.code,
    group: s.group,
    classNames: s.classSubjects
      .map((cs) => cs.academicClass.nameBn)
      .join(", "),
    chapterCount: s.chapters.length,
    totalQuestions: s._count.mcqs + s._count.cqs + s._count.shortAnswers,
    mcqCount: s._count.mcqs,
    cqCount: s._count.cqs,
    shortAnswerCount: s._count.shortAnswers,
  }))

  return {
    metrics: {
      totalQuestions,
      totalActive,
      totalInactive,
      activePercentage,
      totalMcq,
      totalCq,
      totalSa,
      totalVisualAttachments,
      uploadedVisualAttachments,
      missingVisualAttachments,
      attachmentProgressPercentage,
      totalTables,
      pendingReports,
      resolvedReports,
      missingImageReports,
      contentErrorReports,
    },
    subjects: subjectOptions,
  }
}

export async function getSubjectPipeline(
  db: PrismaClient,
  input: GetSubjectPipelineInput,
) {
  const subject = await db.academicSubject.findUnique({
    where: { id: input.subjectId },
    include: {
      classSubjects: {
        include: { academicClass: true },
      },
      chapters: {
        orderBy: { position: "asc" },
      },
    },
  })

  if (!subject) {
    throw new Error(`Subject not found for ID: ${input.subjectId}`)
  }

  const [
    mcqAll,
    mcqActive,
    cqAll,
    cqActive,
    saAll,
    saActive,
    attachments,
    pendingReports,
    mcqQuestions,
    cqQuestions,
    saQuestions,
  ] = await Promise.all([
    db.mcq.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId },
      _count: { id: true },
    }),
    db.mcq.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId, isActive: true },
      _count: { id: true },
    }),
    db.cq.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId },
      _count: { id: true },
    }),
    db.cq.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId, isActive: true },
      _count: { id: true },
    }),
    db.shortAnswer.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId },
      _count: { id: true },
    }),
    db.shortAnswer.groupBy({
      by: ["chapterId"],
      where: { subjectId: input.subjectId, isActive: true },
      _count: { id: true },
    }),
    db.questionAttachment.findMany({
      where: {
        OR: [
          { mcq: { subjectId: input.subjectId } },
          { cq: { subjectId: input.subjectId } },
          { shortAnswer: { subjectId: input.subjectId } },
        ],
      },
      select: {
        id: true,
        type: true,
        url: true,
        table: true,
        mcq: { select: { chapterId: true } },
        cq: { select: { chapterId: true } },
        shortAnswer: { select: { chapterId: true } },
      },
    }),
    db.questionReport.findMany({
      where: { status: "PENDING" },
      select: {
        id: true,
        entityType: true,
        entityId: true,
        reportType: true,
        description: true,
      },
    }),
    db.mcq.findMany({
      where: { subjectId: input.subjectId },
      select: { id: true, chapterId: true },
    }),
    db.cq.findMany({
      where: { subjectId: input.subjectId },
      select: { id: true, chapterId: true },
    }),
    db.shortAnswer.findMany({
      where: { subjectId: input.subjectId },
      select: { id: true, chapterId: true },
    }),
  ])

  // Build question-to-chapter index for fast report attribution
  const entityChapterMap = new Map<string, string>()
  for (const q of mcqQuestions) entityChapterMap.set(q.id, q.chapterId)
  for (const q of cqQuestions) entityChapterMap.set(q.id, q.chapterId)
  for (const q of saQuestions) entityChapterMap.set(q.id, q.chapterId)

  // Map pending reports to chapters
  const chapterReportCount = new Map<string, number>()
  let subjectPendingReports = 0
  for (const rep of pendingReports) {
    const chId = entityChapterMap.get(rep.entityId)
    if (chId) {
      chapterReportCount.set(chId, (chapterReportCount.get(chId) ?? 0) + 1)
      subjectPendingReports++
    }
  }

  // Chapter matrix
  let totalSubjectQuestions = 0
  let totalSubjectActive = 0
  let totalSubjectVisual = 0
  let totalSubjectUploadedVisual = 0
  let totalSubjectTables = 0

  const chaptersData = subject.chapters.map((ch) => {
    const mcq = mcqAll.find((m) => m.chapterId === ch.id)?._count.id ?? 0
    const mcqAct = mcqActive.find((m) => m.chapterId === ch.id)?._count.id ?? 0
    const cq = cqAll.find((c) => c.chapterId === ch.id)?._count.id ?? 0
    const cqAct = cqActive.find((c) => c.chapterId === ch.id)?._count.id ?? 0
    const sa = saAll.find((s) => s.chapterId === ch.id)?._count.id ?? 0
    const saAct = saActive.find((s) => s.chapterId === ch.id)?._count.id ?? 0

    const totalQ = mcq + cq + sa
    const activeQ = mcqAct + cqAct + saAct
    const inactiveQ = totalQ - activeQ

    totalSubjectQuestions += totalQ
    totalSubjectActive += activeQ

    // Chapter attachments
    const chAtts = attachments.filter(
      (a) =>
        a.mcq?.chapterId === ch.id ||
        a.cq?.chapterId === ch.id ||
        a.shortAnswer?.chapterId === ch.id,
    )

    const visualAtts = chAtts.filter((a) =>
      ["DIAGRAM", "IMAGE", "CHART", "MAP"].includes(a.type),
    )
    const uploadedVisual = visualAtts.filter(
      (a) => a.url && a.url.trim().length > 0,
    ).length
    const missingVisual = visualAtts.length - uploadedVisual
    const tableAtts = chAtts.filter(
      (a) => a.type === "TABLE" || Boolean(a.table),
    ).length

    totalSubjectVisual += visualAtts.length
    totalSubjectUploadedVisual += uploadedVisual
    totalSubjectTables += tableAtts

    const reportsCount = chapterReportCount.get(ch.id) ?? 0

    // Determine status badge
    let statusBadge: "READY" | "MISSING_ATTACHMENTS" | "NEEDS_REVIEW" | "EMPTY"
    if (totalQ === 0) {
      statusBadge = "EMPTY"
    } else if (missingVisual > 0) {
      statusBadge = "MISSING_ATTACHMENTS"
    } else if (reportsCount > 0 || inactiveQ > 0) {
      statusBadge = "NEEDS_REVIEW"
    } else {
      statusBadge = "READY"
    }

    // Readiness score calculation
    let readinessScore = 0
    if (totalQ > 0) {
      const visualScore =
        visualAtts.length === 0
          ? 100
          : Math.round((uploadedVisual / visualAtts.length) * 100)
      const activeScore = Math.round((activeQ / totalQ) * 100)
      readinessScore = Math.round(0.4 * visualScore + 0.6 * activeScore)
    }

    return {
      id: ch.id,
      nameBn: ch.nameBn,
      nameEn: ch.nameEn,
      position: ch.position,
      totalQuestions: totalQ,
      activeQuestions: activeQ,
      inactiveQuestions: inactiveQ,
      mcqCount: mcq,
      cqCount: cq,
      shortAnswerCount: sa,
      visualAttachmentsCount: visualAtts.length,
      uploadedVisualCount: uploadedVisual,
      missingVisualCount: missingVisual,
      tableCount: tableAtts,
      pendingReportsCount: reportsCount,
      statusBadge,
      readinessScore,
    }
  })

  const totalSubjectMissingVisual =
    totalSubjectVisual - totalSubjectUploadedVisual
  const totalSubjectInactive = totalSubjectQuestions - totalSubjectActive
  const activeRate =
    totalSubjectQuestions > 0
      ? Math.round((totalSubjectActive / totalSubjectQuestions) * 100)
      : 100
  const attachmentRate =
    totalSubjectVisual > 0
      ? Math.round((totalSubjectUploadedVisual / totalSubjectVisual) * 100)
      : 100

  return {
    subject: {
      id: subject.id,
      nameBn: subject.nameBn,
      nameEn: subject.nameEn,
      code: subject.code,
      group: subject.group,
      classNames: subject.classSubjects
        .map((cs) => cs.academicClass.nameBn)
        .join(", "),
    },
    summary: {
      totalChapters: subject.chapters.length,
      totalQuestions: totalSubjectQuestions,
      totalActive: totalSubjectActive,
      totalInactive: totalSubjectInactive,
      activeRate,
      totalVisual: totalSubjectVisual,
      uploadedVisual: totalSubjectUploadedVisual,
      missingVisual: totalSubjectMissingVisual,
      attachmentRate,
      totalTables: totalSubjectTables,
      pendingReports: subjectPendingReports,
    },
    chapters: chaptersData,
  }
}

export async function getMissingAttachments(
  db: PrismaClient,
  input: GetMissingAttachmentsInput,
) {
  const page = input.page ?? 1
  const limit = input.limit ?? 20
  const visualTypes =
    input.type === "ALL" || !input.type
      ? ["DIAGRAM", "IMAGE", "CHART", "MAP"]
      : [input.type]

  const whereConditions: any[] = [
    { type: { in: visualTypes } },
    {
      OR: [{ url: null }, { url: "" }],
    },
  ]

  if (input.subjectId) {
    whereConditions.push({
      OR: [
        { mcq: { subjectId: input.subjectId } },
        { cq: { subjectId: input.subjectId } },
        { shortAnswer: { subjectId: input.subjectId } },
        { cs: { subjectId: input.subjectId } },
        { descriptiveQuestion: { subjectId: input.subjectId } },
      ],
    })
  }

  if (input.chapterId) {
    whereConditions.push({
      OR: [
        { mcq: { chapterId: input.chapterId } },
        { cq: { chapterId: input.chapterId } },
        { shortAnswer: { chapterId: input.chapterId } },
        { cs: { chapterId: input.chapterId } },
        { descriptiveQuestion: { chapterId: input.chapterId } },
      ],
    })
  }

  if (input.search && input.search.trim()) {
    const s = input.search.trim()
    whereConditions.push({
      OR: [
        { caption: { contains: s, mode: "insensitive" } },
        { mcq: { question: { contains: s, mode: "insensitive" } } },
        { cq: { questionA: { contains: s, mode: "insensitive" } } },
        { cq: { context: { contains: s, mode: "insensitive" } } },
        { shortAnswer: { question: { contains: s, mode: "insensitive" } } },
      ],
    })
  }

  const where = { AND: whereConditions }

  const [total, items] = await Promise.all([
    db.questionAttachment.count({ where }),
    db.questionAttachment.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        mcq: {
          include: {
            chapter: true,
            subject: true,
          },
        },
        cq: {
          include: {
            chapter: true,
            subject: true,
          },
        },
        shortAnswer: {
          include: {
            chapter: true,
            subject: true,
          },
        },
      },
    }),
  ])

  const formattedItems = items.map((att) => {
    let parentType = "UNKNOWN"
    let parentId = ""
    let questionStem = ""
    let context: string | null = null
    let reference: string[] = []
    let isMath = false
    let chapter: { id: string; nameBn: string; nameEn: string } | null = null
    let subject: { id: string; nameBn: string; nameEn: string } | null = null

    if (att.mcq) {
      parentType = "MCQ"
      parentId = att.mcq.id
      questionStem = att.mcq.question
      reference = att.mcq.reference
      isMath = att.mcq.isMath
      chapter = att.mcq.chapter
      subject = att.mcq.subject
    } else if (att.cq) {
      parentType = "CQ"
      parentId = att.cq.id
      questionStem = att.cq.questionA
      context = att.cq.context
      reference = att.cq.reference
      chapter = att.cq.chapter
      subject = att.cq.subject
    } else if (att.shortAnswer) {
      parentType = "SHORT_ANSWER"
      parentId = att.shortAnswer.id
      questionStem = att.shortAnswer.question
      reference = att.shortAnswer.reference
      isMath = att.shortAnswer.isMath
      chapter = att.shortAnswer.chapter
      subject = att.shortAnswer.subject
    }

    return {
      id: att.id,
      type: att.type,
      caption: att.caption,
      url: att.url,
      position: att.position,
      parentType,
      parentId,
      questionStem,
      context,
      reference,
      isMath,
      chapter,
      subject,
      createdAt: att.createdAt,
    }
  })

  return {
    items: formattedItems,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function updateAttachmentUrl(
  db: PrismaClient,
  input: UpdateAttachmentUrlInput,
) {
  const updated = await db.questionAttachment.update({
    where: { id: input.attachmentId },
    data: {
      url: input.url,
      caption: input.caption !== undefined ? input.caption : undefined,
    },
  })

  const parentId =
    updated.mcqId ||
    updated.cqId ||
    updated.shortAnswerId ||
    updated.csId ||
    updated.descriptiveQuestionId ||
    updated.shortQuestionId

  if (parentId) {
    await db.questionReport.updateMany({
      where: {
        entityId: parentId,
        reportType: "MISSING_IMAGE",
        status: "PENDING",
      },
      data: {
        status: "RESOLVED",
        resolvedNote: `Asset URL linked: ${input.url}`,
        resolvedAt: new Date(),
      },
    })
  }

  return updated
}

export async function toggleQuestionActive(
  db: PrismaClient,
  input: ToggleQuestionActiveInput,
  userId?: string,
) {
  // 1. Update isActive on the target question model
  switch (input.entityType) {
    case "MCQ":
      await db.mcq.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "CQ":
      await db.cq.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "SHORT_ANSWER":
      await db.shortAnswer.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "PBQ":
      await db.pBQ.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "DESCRIPTIVE_QUESTION":
      await db.descriptiveQuestion.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "CS":
      await db.cS.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
    case "SHORT_QUESTION":
      await db.shortQuestion.update({
        where: { id: input.entityId },
        data: { isActive: input.isActive },
      })
      break
  }

  // 2. Report handling:
  // If deactivated and note is provided, log an issue report
  if (!input.isActive && input.note) {
    await db.questionReport.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        reportType: "CONTENT_ERROR",
        description: input.note,
        status: "PENDING",
        reportedById: userId ?? null,
      },
    })
  }

  // If activated, resolve any open reports for this question
  if (input.isActive) {
    await db.questionReport.updateMany({
      where: {
        entityId: input.entityId,
        status: "PENDING",
      },
      data: {
        status: "RESOLVED",
        resolvedNote:
          input.note || "Verified and published during content proofing",
        resolvedById: userId ?? null,
        resolvedAt: new Date(),
      },
    })
  }

  return { success: true, isActive: input.isActive }
}

type QualityEntityType = "MCQ" | "CQ" | "CS" | "SHORT_ANSWER"

const QUALITY_ENTITY_TYPES: QualityEntityType[] = [
  "MCQ",
  "CQ",
  "CS",
  "SHORT_ANSWER",
]

function buildQualityEntityWhere(
  entityType: QualityEntityType,
  input: {
    subjectId?: string
    chapterId?: string
    filter?: "ALL" | "INACTIVE" | "FLAGGED"
    search?: string
  },
  flaggedIds?: string[],
): Record<string, any> | null {
  const where: Record<string, any> = {}
  if (input.subjectId && input.subjectId !== "All") {
    where.subjectId = input.subjectId
  }
  if (input.chapterId && input.chapterId !== "All") {
    where.chapterId = input.chapterId
  }

  if (input.filter === "INACTIVE") {
    where.isActive = false
  } else if (input.filter === "FLAGGED") {
    if (!flaggedIds || flaggedIds.length === 0) {
      return null
    }
    where.id = { in: flaggedIds }
  }

  const search = input.search?.trim()
  if (search) {
    if (entityType === "CQ") {
      where.OR = [
        { context: { contains: search, mode: "insensitive" } },
        { questionA: { contains: search, mode: "insensitive" } },
        { questionB: { contains: search, mode: "insensitive" } },
        { questionC: { contains: search, mode: "insensitive" } },
        { questionD: { contains: search, mode: "insensitive" } },
        { reference: { has: search } },
      ]
    } else if (entityType === "CS") {
      where.OR = [
        { questionA: { contains: search, mode: "insensitive" } },
        { questionB: { contains: search, mode: "insensitive" } },
        { reference: { has: search } },
      ]
    } else {
      where.OR = [
        { question: { contains: search, mode: "insensitive" } },
        { reference: { has: search } },
      ]
    }
  }

  return where
}

function getQualityModelDelegate(db: PrismaClient, entityType: QualityEntityType) {
  switch (entityType) {
    case "MCQ":
      return db.mcq as any
    case "CQ":
      return db.cq as any
    case "CS":
      return db.cS as any
    case "SHORT_ANSWER":
      return db.shortAnswer as any
  }
}

export async function getQualityQueue(
  db: PrismaClient,
  input: GetQualityQueueInput,
) {
  const page = input.page ?? 1
  const limit = input.limit ?? 15
  const skip = (page - 1) * limit
  const requestedType = input.entityType ?? "ALL"
  const activeTypes: QualityEntityType[] =
    requestedType === "ALL" ? QUALITY_ENTITY_TYPES : [requestedType]

  const flaggedIdsByType = new Map<QualityEntityType, string[]>()
  if (input.filter === "FLAGGED") {
    const flaggedReports = await db.questionReport.findMany({
      where: {
        entityType: { in: QUALITY_ENTITY_TYPES },
        status: { in: ["PENDING", "ASSIGNED"] },
      },
      select: { entityId: true, entityType: true },
      distinct: ["entityId"],
    })

    for (const rep of flaggedReports) {
      const et = rep.entityType as QualityEntityType
      const list = flaggedIdsByType.get(et) ?? []
      list.push(rep.entityId)
      flaggedIdsByType.set(et, list)
    }
  }

  const wheresByType = new Map<QualityEntityType, Record<string, any> | null>()
  for (const et of QUALITY_ENTITY_TYPES) {
    wheresByType.set(
      et,
      buildQualityEntityWhere(et, input, flaggedIdsByType.get(et)),
    )
  }

  // Count all four types in the current chapter/filter/search scope so UI tabs stay accurate
  const countEntries = await Promise.all(
    QUALITY_ENTITY_TYPES.map(async (et) => {
      const where = wheresByType.get(et)
      if (!where) return [et, 0] as const
      const delegate = getQualityModelDelegate(db, et)
      const c = await delegate.count({ where })
      return [et, c] as const
    }),
  )

  const counts = {
    all: 0,
    MCQ: 0,
    CQ: 0,
    CS: 0,
    SHORT_ANSWER: 0,
  }
  for (const [et, c] of countEntries) {
    counts[et] = c
    counts.all += c
  }

  const total =
    requestedType === "ALL" ? counts.all : counts[requestedType]

  // Fetch lightweight (id, isActive, updatedAt) cursors up to skip + limit per active type
  const headerSlices = await Promise.all(
    activeTypes.map(async (et) => {
      if (counts[et] === 0) return []
      const where = wheresByType.get(et)
      if (!where) return []
      const delegate = getQualityModelDelegate(db, et)
      const rows = (await delegate.findMany({
        where,
        take: skip + limit,
        orderBy: [{ isActive: "asc" }, { updatedAt: "desc" }],
        select: { id: true, isActive: true, updatedAt: true },
      })) as Array<{ id: string; isActive: boolean; updatedAt: Date }>

      return rows.map((row) => ({
        id: row.id,
        entityType: et,
        isActive: row.isActive,
        updatedAt: row.updatedAt,
      }))
    }),
  )

  const pagedHeaders = headerSlices
    .flat()
    .sort((a, b) => {
      if (a.isActive !== b.isActive) return Number(a.isActive) - Number(b.isActive)
      return b.updatedAt.getTime() - a.updatedAt.getTime()
    })
    .slice(skip, skip + limit)

  if (pagedHeaders.length === 0) {
    return {
      items: [],
      counts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  const idsByType = new Map<QualityEntityType, string[]>()
  for (const h of pagedHeaders) {
    const list = idsByType.get(h.entityType) ?? []
    list.push(h.id)
    idsByType.set(h.entityType, list)
  }

  const commonInclude = {
    chapter: { select: { id: true, nameBn: true, nameEn: true } },
    subject: { select: { id: true, nameBn: true, nameEn: true } },
    attachments: { orderBy: { position: "asc" as const } },
  }

  const pageIds = pagedHeaders.map((h) => h.id)
  const [mcqs, cqs, css, shortAnswers, reports] = await Promise.all([
    idsByType.get("MCQ")?.length
      ? db.mcq.findMany({
          where: { id: { in: idsByType.get("MCQ")! } },
          include: commonInclude,
        })
      : Promise.resolve([]),
    idsByType.get("CQ")?.length
      ? db.cq.findMany({
          where: { id: { in: idsByType.get("CQ")! } },
          include: {
            ...commonInclude,
            answer: {
              select: {
                answerA: true,
                answerB: true,
                answerC: true,
                answerD: true,
              },
            },
          },
        })
      : Promise.resolve([]),
    idsByType.get("CS")?.length
      ? db.cS.findMany({
          where: { id: { in: idsByType.get("CS")! } },
          include: commonInclude,
        })
      : Promise.resolve([]),
    idsByType.get("SHORT_ANSWER")?.length
      ? db.shortAnswer.findMany({
          where: { id: { in: idsByType.get("SHORT_ANSWER")! } },
          include: commonInclude,
        })
      : Promise.resolve([]),
    db.questionReport.findMany({
      where: {
        entityId: { in: pageIds },
        status: { in: ["PENDING", "ASSIGNED"] },
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const reportsByEntityId = new Map<string, typeof reports>()
  for (const r of reports) {
    const list = reportsByEntityId.get(r.entityId) ?? []
    list.push(r)
    reportsByEntityId.set(r.entityId, list)
  }

  const itemByKey = new Map<string, any>()

  for (const m of mcqs) {
    itemByKey.set(`MCQ:${m.id}`, {
      id: m.id,
      entityType: "MCQ" as const,
      question: m.question,
      options: m.options,
      answer: m.answer,
      statements: m.statements,
      type: m.type,
      isMath: m.isMath,
      reference: m.reference,
      isActive: m.isActive,
      chapter: m.chapter,
      subject: m.subject,
      attachments: m.attachments,
      pendingReports: reportsByEntityId.get(m.id) ?? [],
    })
  }

  for (const c of cqs) {
    itemByKey.set(`CQ:${c.id}`, {
      id: c.id,
      entityType: "CQ" as const,
      question: c.context || c.questionA,
      context: c.context,
      questionA: c.questionA,
      questionB: c.questionB,
      questionC: c.questionC,
      questionD: c.questionD,
      cqAnswer: c.answer,
      type: "CQ",
      isMath: false,
      reference: c.reference,
      isActive: c.isActive,
      chapter: c.chapter,
      subject: c.subject,
      attachments: c.attachments,
      pendingReports: reportsByEntityId.get(c.id) ?? [],
    })
  }

  for (const cs of css) {
    itemByKey.set(`CS:${cs.id}`, {
      id: cs.id,
      entityType: "CS" as const,
      question: cs.questionA,
      questionA: cs.questionA,
      questionB: cs.questionB,
      type: "CS",
      isMath: false,
      reference: cs.reference,
      isActive: cs.isActive,
      chapter: cs.chapter,
      subject: cs.subject,
      attachments: cs.attachments,
      pendingReports: reportsByEntityId.get(cs.id) ?? [],
    })
  }

  for (const sa of shortAnswers) {
    itemByKey.set(`SHORT_ANSWER:${sa.id}`, {
      id: sa.id,
      entityType: "SHORT_ANSWER" as const,
      question: sa.question,
      options: sa.options,
      answer: sa.answer,
      type: "SHORT_ANSWER",
      isMath: sa.isMath,
      reference: sa.reference,
      isActive: sa.isActive,
      chapter: sa.chapter,
      subject: sa.subject,
      attachments: sa.attachments,
      pendingReports: reportsByEntityId.get(sa.id) ?? [],
    })
  }

  const items = pagedHeaders
    .map((h) => itemByKey.get(`${h.entityType}:${h.id}`))
    .filter(Boolean)

  return {
    items,
    counts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function resolveReport(
  db: PrismaClient,
  input: ResolveReportInput,
  userId?: string,
) {
  const updated = await db.questionReport.update({
    where: { id: input.reportId },
    data: {
      status: "RESOLVED",
      resolvedNote: input.resolvedNote,
      resolvedById: userId ?? null,
      resolvedAt: new Date(),
    },
  })

  return updated
}

const ALLOWED_ATTACHMENT_FIELDS = new Set(["content", "caption", "bottomContent"])
const ALLOWED_CQ_ANSWER_FIELDS = new Set([
  "answerA",
  "answerB",
  "answerC",
  "answerD",
  "explanation",
])
const ALLOWED_MAIN_FIELDS: Record<string, Set<string>> = {
  MCQ: new Set(["question", "answer", "explanation", "options", "statements"]),
  CQ: new Set(["context", "questionA", "questionB", "questionC", "questionD"]),
  CS: new Set(["questionA", "questionB"]),
  SHORT_ANSWER: new Set(["question", "answer", "options"]),
}

export async function applySpellingSuggestion(
  db: PrismaClient,
  input: ApplySpellingSuggestionInput,
  userId?: string,
) {
  const report = await db.questionReport.findUnique({
    where: { id: input.reportId },
  })

  if (!report) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Report not found",
    })
  }

  const payload = report.suggestedData as unknown as SpellingSuggestionPayload | null
  const allFixes = Array.isArray(payload?.fixes) ? payload.fixes : []

  const selectedIndices =
    input.selectedFixIndices !== undefined
      ? new Set(input.selectedFixIndices)
      : new Set(allFixes.map((_, idx) => idx))

  const fixesToApply = allFixes
    .map((fix, idx) => ({
      fix,
      idx,
      nextValue: input.editedOverrides?.[String(idx)] ?? fix.suggested,
    }))
    .filter(({ idx }) => selectedIndices.has(idx))

  await db.$transaction(async (tx) => {
    const mainScalarUpdates: Record<string, string> = {}
    const arrayUpdates: Array<{ field: string; index: number; value: string }> = []
    const cqAnswerUpdates: Record<string, string> = {}
    const attachmentUpdates = new Map<string, Record<string, string>>()

    for (const { fix, nextValue } of fixesToApply) {
      if (fix.target === "ATTACHMENT") {
        if (fix.attachmentId && ALLOWED_ATTACHMENT_FIELDS.has(fix.field)) {
          const existing = attachmentUpdates.get(fix.attachmentId) ?? {}
          existing[fix.field] = nextValue
          attachmentUpdates.set(fix.attachmentId, existing)
        }
        continue
      }

      if (fix.target === "CQ_ANSWER") {
        if (ALLOWED_CQ_ANSWER_FIELDS.has(fix.field)) {
          cqAnswerUpdates[fix.field] = nextValue
        }
        continue
      }

      const allowedSet = ALLOWED_MAIN_FIELDS[report.entityType]
      if (!allowedSet || !allowedSet.has(fix.field)) continue

      if (
        (fix.field === "options" || fix.field === "statements") &&
        typeof fix.arrayIndex === "number"
      ) {
        arrayUpdates.push({
          field: fix.field,
          index: fix.arrayIndex,
          value: nextValue,
        })
      } else {
        mainScalarUpdates[fix.field] = nextValue
      }
    }

    for (const [attId, data] of attachmentUpdates.entries()) {
      await tx.questionAttachment.update({
        where: { id: attId },
        data,
      })
    }

    if (report.entityType === "CQ" && Object.keys(cqAnswerUpdates).length > 0) {
      await tx.cqAnswer.updateMany({
        where: { cqId: report.entityId },
        data: cqAnswerUpdates,
      })
    }

    if (Object.keys(mainScalarUpdates).length > 0 || arrayUpdates.length > 0) {
      if (report.entityType === "MCQ") {
        const current = await tx.mcq.findUnique({
          where: { id: report.entityId },
          select: { options: true, statements: true, answer: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextOptions = [...current.options]
          const nextStatements = [...current.statements]
          let touchedOptions = false
          let touchedStatements = false

          for (const upd of arrayUpdates) {
            if (upd.field === "options" && upd.index >= 0 && upd.index < nextOptions.length) {
              const previousOpt = nextOptions[upd.index]
              nextOptions[upd.index] = upd.value
              touchedOptions = true
              if (nextData.answer === undefined && previousOpt === current.answer) {
                nextData.answer = upd.value
              }
            } else if (
              upd.field === "statements" &&
              upd.index >= 0 &&
              upd.index < nextStatements.length
            ) {
              nextStatements[upd.index] = upd.value
              touchedStatements = true
            }
          }

          if (touchedOptions) nextData.options = nextOptions
          if (touchedStatements) nextData.statements = nextStatements

          await tx.mcq.update({
            where: { id: report.entityId },
            data: nextData,
          })
        }
      } else if (report.entityType === "CQ") {
        await tx.cq.update({
          where: { id: report.entityId },
          data: mainScalarUpdates,
        })
      } else if (report.entityType === "CS") {
        await tx.cS.update({
          where: { id: report.entityId },
          data: mainScalarUpdates,
        })
      } else if (report.entityType === "SHORT_ANSWER") {
        const current = await tx.shortAnswer.findUnique({
          where: { id: report.entityId },
          select: { options: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextOptions = [...current.options]
          let touchedOptions = false

          for (const upd of arrayUpdates) {
            if (upd.field === "options" && upd.index >= 0 && upd.index < nextOptions.length) {
              nextOptions[upd.index] = upd.value
              touchedOptions = true
            }
          }

          if (touchedOptions) nextData.options = nextOptions

          await tx.shortAnswer.update({
            where: { id: report.entityId },
            data: nextData,
          })
        }
      }
    }

    await tx.questionReport.update({
      where: { id: report.id },
      data: {
        status: "RESOLVED",
        resolvedNote:
          input.resolvedNote?.trim() ||
          (fixesToApply.length > 0
            ? `বানান/কনটেন্ট সাজেশন প্রয়োগ করা হয়েছে (${fixesToApply.length}টি পরিবর্তন)`
            : "রিভিউ শেষে সমাধান করা হয়েছে"),
        resolvedById: userId ?? null,
        resolvedAt: new Date(),
      },
    })
  })

  return {
    success: true,
    appliedCount: fixesToApply.length,
  }
}
