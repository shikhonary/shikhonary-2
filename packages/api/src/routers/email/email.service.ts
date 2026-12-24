import { resolveReferenceFilter } from "../../utils/reference-filter"
import type { PrismaClient } from "@workspace/db/main"
import { TRPCError } from "@trpc/server"
import { categorizeReference, isIgnoredReference, sanitizeQuestionReferences, resolveSanitizedQuestionSource } from "@workspace/utils"
import type {
  CreateEmailInput,
  DeleteEmailInput,
  GetEmailInput,
  ListEmailsInput,
  UpdateEmailInput,
  BulkDeleteEmailsInput,
  ImportEmailsInput,
  EmailStatsInput,
  EmailBoardYearsInput,
  ToggleEmailActiveInput,
} from "./email.schema"

async function resolveEmailQuestionTypeId(db: any) {
  let qt = await db.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Email", mode: "insensitive" } },
        { nameEn: { equals: "E-mail", mode: "insensitive" } },
        { nameEn: { equals: "Email Writing", mode: "insensitive" } },
        { label: { equals: "Email", mode: "insensitive" } },
        { label: { equals: "E-mail", mode: "insensitive" } },
        { nameBn: { contains: "ইমেইল" } },
        { nameBn: { contains: "ই-মেইল" } },
      ],
    },
    select: { id: true },
  })

  if (!qt) {
    qt = await db.questionType.create({
      data: {
        nameEn: "Email",
        nameBn: "ই-মেইল (Email)",
        label: "Email",
        mark: 10,
        position: 30,
        descriptionEn: "Email Writing",
        descriptionBn: "ই-মেইল লিখন",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    })
  }

  return qt.id as string
}

export async function listEmails(db: PrismaClient, input: ListEmailsInput) {
  const {
    page,
    limit,
    query,
    subjectId,
    academicClassId,
    difficulty,
    sort,
    board,
    reference,
    isActive,
  } = input
  const resolvedPage = page ?? 1
  const resolvedLimit = limit ?? 20
  const skip = (resolvedPage - 1) * resolvedLimit

  const where: any = {}

  if (subjectId && subjectId !== "All") where.subjectId = subjectId
  if (difficulty && difficulty !== "All") where.difficulty = difficulty

  if (academicClassId && academicClassId !== "All") {
    where.subject = {
      classSubjects: {
        some: {
          classId: academicClassId,
        },
      },
    }
  }

  if (isActive !== undefined && isActive !== "All") {
    if (typeof isActive === "boolean") {
      where.isActive = isActive
    } else if (isActive === "true" || isActive === "ACTIVE") {
      where.isActive = true
    } else if (isActive === "false" || isActive === "INACTIVE") {
      where.isActive = false
    }
  }

  const selectedBoard = board || reference
  if (selectedBoard && selectedBoard !== "All") {
    if (selectedBoard === "SCHOOL_ALL") {
      const emailsWithRef = await db.email.findMany({
        where: {
          NOT: { reference: { equals: [] } },
          ...(where.subjectId ? { subjectId: where.subjectId } : {}),
          ...(where.subject ? { subject: where.subject } : {}),
        },
        select: { reference: true },
      })
      const schoolRefs = new Set<string>()
      for (const em of emailsWithRef) {
        for (const ref of em.reference || []) {
          if (!ref || isIgnoredReference(ref)) continue
          if (categorizeReference(ref) === "SCHOOL") {
            schoolRefs.add(ref)
          }
        }
      }
      if (schoolRefs.size > 0) {
        where.reference = { hasSome: Array.from(schoolRefs) }
      } else {
        where.id = "__NO_MATCHING_SCHOOL_EMAIL__"
      }
    } else {
      where.reference = await resolveReferenceFilter(db.email, selectedBoard, where)
    }
  }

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
    db.email.findMany({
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
            code: true,
            group: true,
            classSubjects: {
              include: {
                academicClass: true,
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
    db.email.count({ where }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / resolvedLimit) || 1,
    page: resolvedPage,
    limit: resolvedLimit,
  }
}

export async function getEmailById(db: PrismaClient, input: GetEmailInput) {
  const email = await db.email.findUnique({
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

  if (!email) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: `Email with ID ${input.id} not found`,
    })
  }

  return email
}

export async function createEmail(db: PrismaClient, input: CreateEmailInput) {
  const data = input
  const resolvedQuestionTypeId =
    data.questionTypeId || (await resolveEmailQuestionTypeId(db))

  return db.email.create({
    data: {
      title: data.title,
      reference: sanitizeQuestionReferences(data.reference),
      source: resolveSanitizedQuestionSource(data.reference, data.source),
      session: data.session,
      difficulty: data.difficulty,
      popularityCount: data.popularityCount ?? 0,
      subjectId: data.subjectId,
      questionTypeId: resolvedQuestionTypeId,
      isActive: data.isActive !== undefined ? data.isActive : true,
    },
    include: {
      subject: true,
      questionType: true,
    },
  })
}

export async function updateEmail(db: PrismaClient, input: UpdateEmailInput) {
  const { id, ...data } = input

  await getEmailById(db, { id })
  const resolvedQuestionTypeId =
    data.questionTypeId !== undefined
      ? data.questionTypeId || (await resolveEmailQuestionTypeId(db))
      : undefined

  return db.email.update({
    where: { id },
    data: {
      title: data.title,
      reference: data.reference !== undefined ? sanitizeQuestionReferences(data.reference) : undefined,
      source: resolveSanitizedQuestionSource(data.reference, data.source),
      session: data.session,
      difficulty: data.difficulty,
      popularityCount: data.popularityCount,
      subjectId: data.subjectId,
      ...(resolvedQuestionTypeId ? { questionTypeId: resolvedQuestionTypeId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    include: {
      subject: true,
      questionType: true,
    },
  })
}

export async function deleteEmail(db: PrismaClient, input: DeleteEmailInput) {
  await getEmailById(db, { id: input.id })

  return db.email.delete({
    where: { id: input.id },
  })
}

export async function bulkDeleteEmails(
  db: PrismaClient,
  input: BulkDeleteEmailsInput
) {
  const res = await db.email.deleteMany({
    where: {
      id: { in: input.ids },
    },
  })
  return { deletedCount: res.count }
}

export async function importEmails(db: PrismaClient, input: ImportEmailsInput) {
  const fallbackQuestionTypeId = await resolveEmailQuestionTypeId(db)

  const created = await db.$transaction(
    async (tx) => {
      const results = []
      for (const item of input.emails) {
        const createdEmail = await tx.email.create({
          data: {
            title: item.title,
            reference: sanitizeQuestionReferences(item.reference),
            source: resolveSanitizedQuestionSource(item.reference, item.source || input.source),
            session: item.session || input.session,
            difficulty: item.difficulty ?? input.difficulty ?? "MEDIUM",
            popularityCount: item.popularityCount ?? 0,
            subjectId: item.subjectId,
            questionTypeId: item.questionTypeId || fallbackQuestionTypeId,
            isActive: item.isActive !== undefined ? item.isActive : true,
          },
        })
        results.push(createdEmail)
      }
      return results
    },
    {
      timeout: 30000,
    }
  )

  return { importedCount: created.length }
}

export async function getEmailStats(
  db: PrismaClient,
  input: EmailStatsInput = {}
) {
  const where: any = {}
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.academicClassId && input.academicClassId !== "All") {
    where.subject = {
      classSubjects: {
        some: {
          classId: input.academicClassId,
        },
      },
    }
  }

  const [totalCount, activeCount, inactiveCount, easyCount, mediumCount, hardCount] =
    await Promise.all([
      db.email.count({ where }),
      db.email.count({ where: { ...where, isActive: true } }),
      db.email.count({ where: { ...where, isActive: false } }),
      db.email.count({ where: { ...where, difficulty: "EASY" } }),
      db.email.count({ where: { ...where, difficulty: "MEDIUM" } }),
      db.email.count({ where: { ...where, difficulty: "HARD" } }),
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
  input: EmailBoardYearsInput = {}
) {
  const where: any = {
    NOT: { reference: { equals: [] } },
  }
  if (input.subjectId && input.subjectId !== "All") where.subjectId = input.subjectId
  if (input.academicClassId && input.academicClassId !== "All") {
    where.subject = {
      classSubjects: {
        some: {
          classId: input.academicClassId,
        },
      },
    }
  }

  const questions = await db.email.findMany({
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

export async function toggleEmailActive(
  db: PrismaClient,
  input: ToggleEmailActiveInput
) {
  const { id, isActive } = input
  return db.email.update({
    where: { id },
    data: { isActive },
  })
}

export async function bulkToggleEmailActive(
  db: PrismaClient,
  input: { ids: string[]; isActive: boolean }
) {
  const res = await db.email.updateMany({
    where: {
      id: { in: input.ids },
    },
    data: {
      isActive: input.isActive,
    },
  })
  return { updatedCount: res.count, isActive: input.isActive }
}
