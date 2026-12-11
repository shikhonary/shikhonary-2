import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { notFound, badRequest } from "../../../utils/errors"
import { buildQuestionPaperTitle } from "@workspace/utils"
import type {
  UpsertQuestionPaperSectionInput,
  DeleteQuestionPaperSectionInput,
  UpsertQuestionPaperSubSectionInput,
  DeleteQuestionPaperSubSectionInput,
  UpsertQuestionPaperSubjectInput,
  DeleteQuestionPaperSubjectInput,
  ReorderSectionSlotsInput,
} from "../question-paper.schema"
import { logHistory } from "./helpers/history-logger"

export async function upsertQuestionPaperSection(
  tenantDb: TenantPrismaClient,
  input: UpsertQuestionPaperSectionInput,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")

  if (paper.status === "Published") {
    throw badRequest("একবার প্রকাশিত প্রশ্নপত্রের বিষয় বা কাঠামো পরিবর্তন করা সম্ভব নয়।")
  }

  let section
  let isNew = true

  if (input.id) {
    const existing = await tenantDb.questionPaperSection.findFirst({
      where: { id: input.id, questionPaperId: input.questionPaperId },
    })
    if (!existing) throw notFound("QuestionPaperSection")
    isNew = false

    section = await tenantDb.questionPaperSection.update({
      where: { id: input.id },
      data: {
        title: input.title,
        titleBn: input.titleBn,
        instructions: input.instructions,
        orderIndex: input.orderIndex,
      },
    })
  } else {
    section = await tenantDb.questionPaperSection.create({
      data: {
        questionPaperId: input.questionPaperId,
        title: input.title,
        titleBn: input.titleBn,
        instructions: input.instructions,
        orderIndex: input.orderIndex,
      },
    })
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: isNew ? "SECTION_ADDED" : "SECTION_UPDATED",
    actorId,
    changes: { sectionId: section.id, title: section.title },
  })

  return section
}

export async function deleteQuestionPaperSection(
  tenantDb: TenantPrismaClient,
  input: DeleteQuestionPaperSectionInput,
  actorId?: string
) {
  throw badRequest("Deleting question paper sections is not allowed.")
}

export async function upsertQuestionPaperSubSection(
  tenantDb: TenantPrismaClient,
  input: UpsertQuestionPaperSubSectionInput,
) {
  let sub
  if (input.id) {
    const existing = await tenantDb.questionPaperSubSection.findUnique({
      where: { id: input.id },
    })
    if (!existing) throw notFound("QuestionPaperSubSection")

  const paper = await tenantDb.questionPaper.findFirst({
    where: { sections: { some: { subSections: { some: { id: input.id } } } } },
    select: { status: true },
  })
  if (paper?.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রের সাব-সেকশন ডিলিট করা যাবে না।")
  }

    sub = await tenantDb.questionPaperSubSection.update({
      where: { id: input.id },
      data: {
        title: input.title !== undefined ? input.title : existing.title,
        titleBn: input.titleBn !== undefined ? input.titleBn : existing.titleBn,
        instructions: input.instructions !== undefined ? input.instructions : existing.instructions,
        questionsToAttempt: input.questionsToAttempt !== undefined ? input.questionsToAttempt : existing.questionsToAttempt,
        orderIndex: input.orderIndex !== undefined ? input.orderIndex : existing.orderIndex,
      },
    })
  } else {
    sub = await tenantDb.questionPaperSubSection.create({
      data: {
        sectionId: input.sectionId!,
        title: input.title || "Sub-section",
        titleBn: input.titleBn,
        instructions: input.instructions,
        questionsToAttempt: input.questionsToAttempt ?? 0,
        orderIndex: input.orderIndex ?? 0,
      },
    })
  }

  return sub
}

export async function deleteQuestionPaperSubSection(
  tenantDb: TenantPrismaClient,
  input: DeleteQuestionPaperSubSectionInput,
) {
  const existing = await tenantDb.questionPaperSubSection.findUnique({
    where: { id: input.id },
    include: {
      distributions: true,
      questions: { select: { id: true } },
    },
  })
  if (!existing) throw notFound("QuestionPaperSubSection")

  const paper = await tenantDb.questionPaper.findFirst({
    where: { sections: { some: { subSections: { some: { id: input.id } } } } },
    select: { status: true },
  })
  if (paper?.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রের সাব-সেকশন ডিলিট করা যাবে না।")
  }

  if (existing.questions && existing.questions.length > 0) {
    throw badRequest("Cannot delete a sub-section that contains questions.")
  }

  const sectionId = existing.sectionId
  await tenantDb.questionPaperSubSection.delete({
    where: { id: input.id },
  })

  // Recalculate section's questionsToAttempt if any
  const remainingSubs = await tenantDb.questionPaperSubSection.findMany({
    where: { sectionId },
    select: { questionsToAttempt: true },
  })
  const attemptSum = remainingSubs.reduce((sum, s) => sum + (s.questionsToAttempt || 0), 0)
  if (attemptSum > 0) {
    await tenantDb.questionPaperSection.update({
      where: { id: sectionId },
      data: { questionsToAttempt: attemptSum },
    }).catch(() => {})
  }

  return { success: true }
}

export async function upsertQuestionPaperSubject(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: UpsertQuestionPaperSubjectInput,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")

  let subject
  let isNew = true

  if (input.id) {
    const existing = await tenantDb.questionPaperSubject.findFirst({
      where: { id: input.id, questionPaperId: input.questionPaperId },
    })
    if (!existing) throw notFound("QuestionPaperSubject")
    isNew = false

    subject = await tenantDb.questionPaperSubject.update({
      where: { id: input.id },
      data: {
        subjectId: input.subjectId,
        subjectName: input.subjectName,
        orderIndex: input.orderIndex ?? 0,
        subjectTotal: input.subjectTotal,
      },
    })
  } else {
    subject = await tenantDb.questionPaperSubject.create({
      data: {
        questionPaperId: input.questionPaperId,
        subjectId: input.subjectId,
        subjectName: input.subjectName,
        orderIndex: input.orderIndex ?? 0,
        subjectTotal: input.subjectTotal,
      },
    })

    const definedTypeIds = input.questionTypeIds && input.questionTypeIds.length > 0
      ? new Set(input.questionTypeIds)
      : null

    const mainSections = await db.subjectQuestionSection.findMany({
      where: { subjectId: input.subjectId },
      include: {
        subSections: {
          include: {
            subjectQuestionTypes: true,
          },
          orderBy: { position: "asc" },
        },
        subjectQuestionTypes: true,
      },
      orderBy: { position: "asc" },
    })

    for (const mSec of mainSections) {
      let shouldCreateSection = true
      let validSubSectionsToCreate = mSec.subSections

      if (definedTypeIds) {
        const secTypeIds = mSec.subjectQuestionTypes.map((sqt) => sqt.questionTypeId)
        const hasDirectMatch = secTypeIds.some((id) => definedTypeIds.has(id))

        validSubSectionsToCreate = mSec.subSections.filter((mSub) => {
          const subTypeIds = mSub.subjectQuestionTypes.map((sqt) => sqt.questionTypeId)
          if (subTypeIds.length > 0) {
            return subTypeIds.some((id) => definedTypeIds.has(id))
          }
          return hasDirectMatch
        })

        const hasSubMatch = validSubSectionsToCreate.length > 0
        const totalLinkedTypes = secTypeIds.length + mSec.subSections.reduce((sum, s) => sum + s.subjectQuestionTypes.length, 0)

        if (totalLinkedTypes > 0 && !hasDirectMatch && !hasSubMatch) {
          shouldCreateSection = false
        }
      }

      if (!shouldCreateSection) {
        continue
      }

      let pSection = await tenantDb.questionPaperSection.findFirst({
        where: {
          questionPaperId: input.questionPaperId,
          title: mSec.nameEn || mSec.nameBn || "",
          titleBn: mSec.nameBn,
        },
      })
      if (!pSection) {
        pSection = await tenantDb.questionPaperSection.create({
          data: {
            questionPaperId: input.questionPaperId,
            title: mSec.nameEn || mSec.nameBn || "",
            titleBn: mSec.nameBn,
            orderIndex: mSec.position,
            instructions: mSec.instructions ?? null,
            questionsToAttempt: null,
          },
        })
      } else if (!pSection.instructions && mSec.instructions) {
        pSection = await tenantDb.questionPaperSection.update({
          where: { id: pSection.id },
          data: {
            instructions: mSec.instructions ?? pSection.instructions,
          },
        })
      }

      const typeCounts = new Map<string, number>()
      if (input.questionTypeIds) {
        for (const tid of input.questionTypeIds) {
          typeCounts.set(tid, (typeCounts.get(tid) || 0) + 1)
        }
      }

      for (const mSub of validSubSectionsToCreate) {
        const subTypeIds = mSub.subjectQuestionTypes.map((sqt) => sqt.questionTypeId)
        let requiredInstances = 1
        if (input.questionTypeIds && subTypeIds.length > 0) {
          const matchingCounts = subTypeIds.map((tid) => typeCounts.get(tid) || 0)
          const maxCount = Math.max(...matchingCounts)
          if (maxCount > 0) requiredInstances = maxCount
        }

        const existingSubs = await tenantDb.questionPaperSubSection.findMany({
          where: {
            sectionId: pSection.id,
            title: mSub.nameEn || mSub.nameBn || "",
            titleBn: mSub.nameBn,
          },
          orderBy: { orderIndex: "asc" },
        })

        const needed = Math.max(1, requiredInstances) - existingSubs.length
        for (let i = 0; i < needed; i++) {
          await tenantDb.questionPaperSubSection.create({
            data: {
              sectionId: pSection.id,
              title: mSub.nameEn || mSub.nameBn || "Sub-section",
              titleBn: mSub.nameBn,
              orderIndex: mSub.position + existingSubs.length + i,
              instructions: mSub.instructions ?? null,
              questionsToAttempt: 0,
            },
          })
        }
      }
    }
  }

  const subjects = await tenantDb.questionPaperSubject.findMany({
    where: { questionPaperId: input.questionPaperId },
    select: { subjectName: true, subjectTotal: true },
  })
  const paperTotal = subjects.reduce((sum, s) => sum + s.subjectTotal, 0)
  const updatedTitle = buildQuestionPaperTitle({
    className: paper.className,
    examName: paper.examName,
    subjects,
  })
  await tenantDb.questionPaper.update({
    where: { id: input.questionPaperId },
    data: {
      total: paperTotal,
      title: updatedTitle,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: isNew ? "SUBJECT_ADDED" : "SUBJECT_UPDATED",
    actorId,
    changes: { subjectId: subject.id, name: subject.subjectName },
  })

  return subject
}

export async function deleteQuestionPaperSubject(
  tenantDb: TenantPrismaClient,
  input: DeleteQuestionPaperSubjectInput,
  actorId?: string
) {
  const existing = await tenantDb.questionPaperSubject.findFirst({
    where: { id: input.id, questionPaperId: input.questionPaperId },
    include: {
      questionPaper: {
        select: { status: true },
      },
    },
  })
  if (!existing) throw notFound("QuestionPaperSubject")

  if (existing.questionPaper?.status === "Published") {
    throw badRequest("একবার প্রকাশিত প্রশ্নপত্রের বিষয় মুছে ফেলা সম্ভব নয়।")
  }

  // Delete all questions belonging to any distribution under this subject
  const dists = await tenantDb.questionPaperSubjectMarkDistribution.findMany({
    where: { paperSubjectId: input.id },
    select: { id: true },
  })
  const distIds = dists.map((d) => d.id)
  if (distIds.length > 0) {
    await tenantDb.questionPaperQuestion.deleteMany({
      where: { distributionId: { in: distIds } },
    })
  }

  await tenantDb.questionPaperSubject.delete({
    where: { id: input.id },
  })

  const subjects = await tenantDb.questionPaperSubject.findMany({
    where: { questionPaperId: input.questionPaperId },
    select: { subjectName: true, subjectTotal: true },
  })
  const paperTotal = subjects.reduce((sum, s) => sum + s.subjectTotal, 0)
  const currentPaper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
    select: { className: true, examName: true },
  })
  const updatedTitle = currentPaper
    ? buildQuestionPaperTitle({
        className: currentPaper.className,
        examName: currentPaper.examName,
        subjects,
      })
    : undefined
  await tenantDb.questionPaper.update({
    where: { id: input.questionPaperId },
    data: {
      total: paperTotal,
      ...(updatedTitle ? { title: updatedTitle } : {}),
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "SUBJECT_REMOVED",
    actorId,
    changes: { subjectId: input.id, name: existing.subjectName },
  })

  return { success: true }
}

export async function reorderSectionSlots(
  tenantDb: TenantPrismaClient,
  input: ReorderSectionSlotsInput,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
    select: { id: true, deletedAt: true, status: true },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রের প্রশ্নের অবস্থান পরিবর্তন করা যাবে না।")
  }

  const section = await tenantDb.questionPaperSection.findFirst({
    where: { id: input.sectionId, questionPaperId: input.questionPaperId },
    select: { id: true },
  })
  if (!section) throw notFound("QuestionPaperSection")

  const ids = Array.from(new Set(input.orders.map((o) => o.id)))
  if (ids.length !== input.orders.length) {
    throw badRequest("ডুপ্লিকেট আইডি পাওয়া গেছে।")
  }

  if (input.targetType === "SUB_SECTION") {
    const subSections = await tenantDb.questionPaperSubSection.findMany({
      where: { id: { in: ids }, sectionId: input.sectionId },
      select: { id: true },
    })
    if (subSections.length !== ids.length) {
      throw badRequest("সবগুলো উপ-বিভাগ অবশ্যই একই সেকশনের হতে হবে।")
    }

    await tenantDb.$transaction(
      input.orders.map((o) =>
        tenantDb.questionPaperSubSection.update({
          where: { id: o.id },
          data: { orderIndex: o.orderIndex },
        })
      )
    )
  } else {
    const distributions = await tenantDb.questionPaperSubjectMarkDistribution.findMany({
      where: {
        id: { in: ids },
        paperSubject: { questionPaperId: input.questionPaperId },
      },
      include: {
        subSections: { include: { subSection: { select: { sectionId: true } } } },
        questions: { select: { sectionId: true }, take: 5 },
      },
    })
    const allInSameSection =
      distributions.length === ids.length &&
      distributions.every(
        (d) =>
          d.sectionId === input.sectionId ||
          d.subSections.some((rel) => rel.subSection.sectionId === input.sectionId) ||
          (d.sectionId === null && d.questions.some((q) => q.sectionId === input.sectionId))
      )
    if (!allInSameSection) {
      throw badRequest("সবগুলো প্রশ্ন ধরন অবশ্যই একই সেকশনের হতে হবে।")
    }

    await tenantDb.$transaction(
      input.orders.map((o) =>
        tenantDb.questionPaperSubjectMarkDistribution.update({
          where: { id: o.id },
          data: { orderIndex: o.orderIndex },
        })
      )
    )
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "SECTION_SLOTS_REORDERED",
    actorId,
    changes: {
      sectionId: input.sectionId,
      targetType: input.targetType,
      count: input.orders.length,
    },
  })

  return { success: true }
}
