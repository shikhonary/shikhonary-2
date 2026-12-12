import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { notFound, badRequest } from "../../../utils/errors"
import type {
  AddAlternativeQuestionInput,
  RemoveAlternativeQuestionInput,
  SwapAlternativeQuestionInput,
  UpdateAlternativeQuestionInput,
} from "../question-paper.schema"
import { logHistory } from "./helpers/history-logger"
import { chargeTenantCredits, refundTenantCredits, getQuestionTypeCreditCost } from "./helpers/credit-charge"

export async function addAlternativeQuestion(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: AddAlternativeQuestionInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে বিকল্প প্রশ্ন যোগ করা যাবে না।")
  }

  // 1. Fetch the primary question
  const primaryQuestion = await tenantDb.questionPaperQuestion.findUnique({
    where: { id: input.parentQuestionId },
    include: { distribution: true },
  })
  if (!primaryQuestion) throw notFound("Primary Question")
  if (primaryQuestion.parentQuestionId) {
    throw new Error("Cannot add an alternative to another alternative question.")
  }

  // 2. Strict mark validation: Alternative must share exact same mark
  const primaryMark = primaryQuestion.assignedMarks ?? primaryQuestion.distribution?.marksPerQuestion ?? 0

  // 3. Resolve the alternative question in main DB
  const typeFieldMap: Record<string, string> = {
    MCQ: "mcqId",
    CQ: "cqId",
    CS: "csId",
    PBQ: "pbqId",
    SA: "shortAnswerId",
    PARAGRAPH: "paragraphId",
    THOUGHT_EXPANSION: "thoughtExpansionId",
    LETTER: "letterId",
    APPLICATION: "applicationId",
    SUMMARY: "summaryId",
    ESSENCE: "essenceId",
    POEM_ESSENCE: "poemEssenceId",
    PROSE_ESSENCE: "proseEssenceId",
    POEM: "poemId",
    NEWS_REPORT: "newsReportId",
    ESSAY: "essayId",
    PARTS_OF_SPEECH: "partsOfSpeechId",
    RIGHT_FORM_OF_VERBS: "rightFormOfVerbId",
    CHANGING_SENTENCES: "changingSentenceId",
    TAG_QUESTION: "tagQuestionId",
    SUFFIX_PREFIX: "suffixPrefixId",
    APPROPRIATE_PREPOSITION: "appropriatePrepositionId",
    CONNECTOR: "connectorId",
    EMAIL: "emailId",
    FILL_IN_THE_BLANKS_WITH_CLUES: "fillInTheBlanksWithCluesId",
    FILL_IN_THE_BLANKS_WITHOUT_CLUES: "fillInTheBlanksWithoutCluesId",
    SUBSTITUTION_TABLE: "substitutionTableId",
    PUNCTUATION: "punctuationId",
    SHORT_COMPOSITION: "shortCompositionId",
    DESCRIPTIVE_QUESTION: "descriptiveQuestionId",
    SHORT_QUESTION: "shortQuestionId",
    MAKE_QUESTION: "makeQuestionId",
    WORD_MEANING: "wordMeaningId",
    NUMBER_IN_WORDS: "numberInWordsId",
    MAKE_SENTENCES: "makeSentencesId",
    OPPOSITE_WORD: "oppositeWordId",
    GENDER_CHANGE: "genderChangeId",
    JUKTOBORNO: "juktobornoId",
    EK_KOTHAY_PROKASH: "ekKothayProkashId",
    SYNONYM: "synonymId",
    SADHU_TO_CHOLITO: "sadhuToCholitoId",
    POD_NIRNOY: "podNirnoyId",
    VERB_TENSE: "verbTenseId",
    FORM_FILLUP: "formFillupId",
    FORM_FILLING: "formFillupId",
    SHUDDHO_ASHUDDHO: "shuddhoAshuddhoId",
    DAN_BAM_MILKORON: "danBamMilkoronId",
    MATH_QUESTION: "mathQuestionId",
    GRAMMAR_QUESTION: "grammarQuestionId",
    REARRANGE: "rearrangeId",
    SEEN_COMPREHENSION_1: "seenComprehensionId",
    SEEN_COMPREHENSION_2: "seenComprehensionId",
    UNSEEN_COMPREHENSION: "unseenComprehensionId",
    POEM_QUESTION: "poemQuestionId",
    STORY_QUESTION: "storyQuestionId",
    STORY: "storyId",
    DIALOGUE: "dialogueId",
  }

  const fkField = typeFieldMap[input.questionType]
  if (!fkField) throw new Error(`Unsupported question type: ${input.questionType}`)

  let altContent: any = null

  if (input.questionType === "MCQ") {
    altContent = await db.mcq.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "CQ") {
    altContent = await db.cq.findUnique({ where: { id: input.questionId } })
    if (altContent?.totalMarks && primaryMark > 0 && altContent.totalMarks !== primaryMark) {
      throw new Error(`বিকল্প প্রশ্নের মান (${altContent.totalMarks}) মূল প্রশ্নের মানের (${primaryMark}) সমান হতে হবে।`)
    }
  } else if (input.questionType === "CS") {
    altContent = await (db as any).cS.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "PBQ") {
    altContent = await db.pBQ.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SA") {
    altContent = await db.shortAnswer.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "PARAGRAPH") {
    altContent = await db.paragraph.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "THOUGHT_EXPANSION") {
    altContent = await (db as any).thoughtExpansion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "LETTER") {
    altContent = await (db as any).letter.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "APPLICATION") {
    altContent = await (db as any).application.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SUMMARY") {
    altContent = await (db as any).summary.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "ESSENCE") {
    altContent = await (db as any).essence.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "POEM_ESSENCE") {
    altContent = await (db as any).poemEssence.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "PROSE_ESSENCE") {
    altContent = await (db as any).proseEssence.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "POEM") {
    altContent = await (db as any).poem.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "NEWS_REPORT") {
    altContent = await (db as any).newsReport.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "ESSAY") {
    altContent = await (db as any).essay.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "PARTS_OF_SPEECH") {
    altContent = await db.partsOfSpeech.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "RIGHT_FORM_OF_VERBS") {
    altContent = await (db as any).rightFormOfVerb.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "CHANGING_SENTENCES") {
    altContent = await (db as any).changingSentence.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "TAG_QUESTION") {
    altContent = await (db as any).tagQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SUFFIX_PREFIX") {
    altContent = await (db as any).suffixPrefix.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "APPROPRIATE_PREPOSITION") {
    altContent = await (db as any).appropriatePreposition.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "CONNECTOR") {
    altContent = await (db as any).connector.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "EMAIL") {
    altContent = await (db as any).email.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "FILL_IN_THE_BLANKS_WITH_CLUES") {
    altContent = await db.fillInTheBlanksWithClues.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "FILL_IN_THE_BLANKS_WITHOUT_CLUES") {
    altContent = await db.fillInTheBlanksWithoutClues.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SUBSTITUTION_TABLE") {
    altContent = await db.substitutionTable.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "PUNCTUATION") {
    altContent = await (db as any).punctuation.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SHORT_COMPOSITION") {
    altContent = await (db as any).shortComposition.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "DESCRIPTIVE_QUESTION") {
    altContent = await (db as any).descriptiveQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SHORT_QUESTION") {
    altContent = await (db as any).shortQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "MAKE_QUESTION") {
    altContent = await (db as any).makeQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "WORD_MEANING") {
    altContent = await (db as any).wordMeaning.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "NUMBER_IN_WORDS") {
    altContent = await (db as any).numberInWords.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "MAKE_SENTENCES") {
    altContent = await (db as any).makeSentences.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "OPPOSITE_WORD") {
    altContent = await (db as any).oppositeWord.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "JUKTOBORNO") {
    altContent = await (db as any).juktoborno.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "EK_KOTHAY_PROKASH") {
    altContent = await (db as any).ekKothayProkash.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SYNONYM") {
    altContent = await (db as any).synonym.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SADHU_TO_CHOLITO") {
    altContent = await (db as any).sadhuToCholito.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "POD_NIRNOY") {
    altContent = await (db as any).podNirnoy.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "VERB_TENSE") {
    altContent = await (db as any).verbTense.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "FORM_FILLUP" || input.questionType === "FORM_FILLING") {
    altContent = await (db as any).formFillup.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SHUDDHO_ASHUDDHO") {
    altContent = await (db as any).shuddhoAshuddho.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "DAN_BAM_MILKORON") {
    altContent = await (db as any).danBamMilkoron.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "MATH_QUESTION") {
    altContent = await (db as any).mathQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "GRAMMAR_QUESTION") {
    altContent = await (db as any).grammarQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "REARRANGE") {
    altContent = await (db as any).rearrange.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "SEEN_COMPREHENSION_1" || input.questionType === "SEEN_COMPREHENSION_2") {
    altContent = await (db as any).seenComprehension.findUnique({
      where: { id: input.questionId },
      include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
    })
  } else if (input.questionType === "UNSEEN_COMPREHENSION") {
    altContent = await (db as any).unseenComprehension.findUnique({
      where: { id: input.questionId },
      include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
    })
  } else if (input.questionType === "POEM_QUESTION") {
    altContent = await (db as any).poemQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "STORY_QUESTION") {
    altContent = await (db as any).storyQuestion.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "STORY") {
    altContent = await (db as any).story.findUnique({ where: { id: input.questionId } })
  } else if (input.questionType === "DIALOGUE") {
    altContent = await (db as any).dialogue.findUnique({ where: { id: input.questionId } })
  }
  if (!altContent) throw notFound(input.questionType)

  // 4. Verify question is not already added to this paper
  const existingInPaper = await tenantDb.questionPaperQuestion.findFirst({
    where: {
      questionPaperId: input.questionPaperId,
      [fkField]: input.questionId,
    },
  })
  if (existingInPaper) {
    throw new Error("এই প্রশ্নটি ইতিমধ্যে এই প্রশ্নপত্রে যোগ করা আছে। অনুগ্রহ করে অন্য কোনো প্রশ্ন নির্বাচন করুন।")
  }

  // 5. Find highest orOrder
  const existingAlternatives = await tenantDb.questionPaperQuestion.findMany({
    where: { parentQuestionId: input.parentQuestionId },
    orderBy: { orOrder: "desc" },
    take: 1,
    select: { orOrder: true },
  })
  const nextOrOrder = (existingAlternatives[0]?.orOrder ?? 0) + 1

  const contentSnapshot = paper.status === "Published" ? JSON.parse(JSON.stringify(altContent)) : null

  // 6. Resolve matching distribution for alternative question type in this paper
  let targetDistributionId = input.distributionId

  if (altContent.questionTypeId) {
    let isMatching = false
    if (targetDistributionId) {
      const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
        where: { id: targetDistributionId },
        select: { questionTypeId: true },
      })
      if (dist && dist.questionTypeId === altContent.questionTypeId) {
        isMatching = true
      }
    }

    if (!isMatching) {
      const matchingDist = await tenantDb.questionPaperSubjectMarkDistribution.findFirst({
        where: {
          questionTypeId: altContent.questionTypeId,
          paperSubject: { questionPaperId: input.questionPaperId },
        },
        select: { id: true },
      })
      if (matchingDist) {
        targetDistributionId = matchingDist.id
      }
    }
  }

  if (!targetDistributionId) {
    targetDistributionId = primaryQuestion.distributionId
  }

  const altQuestionTypeId = altContent?.questionTypeId ?? null
  const creditCost = await getQuestionTypeCreditCost(db, altQuestionTypeId)

  if (tenantId && creditCost > 0) {
    await chargeTenantCredits(db, {
      tenantId,
      amount: creditCost,
      description: `Alternative question added to paper (${paper.title}): ${input.questionType}`,
      metadata: {
        questionPaperId: input.questionPaperId,
        questionId: input.questionId,
        parentQuestionId: input.parentQuestionId,
        questionType: input.questionType,
        creditCost,
      },
    })
  }

  // 7. Create the alternative row
  const alternativeQuestion = await tenantDb.questionPaperQuestion.create({
    data: {
      questionPaperId: input.questionPaperId,
      parentQuestionId: input.parentQuestionId,
      [fkField]: input.questionId,
      distributionId: targetDistributionId,
      sectionId: primaryQuestion.sectionId,
      subSectionId: primaryQuestion.subSectionId,
      orderIndex: primaryQuestion.orderIndex,
      assignedMarks: primaryMark, // Strictly same marks as primary
      orLabel: input.orLabel || "অথবা",
      orOrder: nextOrOrder,
      contentSnapshot,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_ADDED",
    actorId,
    changes: {
      parentQuestionId: input.parentQuestionId,
      alternativeQuestionId: alternativeQuestion.id,
      orLabel: input.orLabel,
      creditCost,
    },
  })

  return alternativeQuestion
}

export async function removeAlternativeQuestion(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: RemoveAlternativeQuestionInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্র থেকে বিকল্প প্রশ্ন ডিলিট করা যাবে না।")
  }

  const altQuestion = await tenantDb.questionPaperQuestion.findFirst({
    where: {
      id: input.alternativeQuestionId,
      questionPaperId: input.questionPaperId,
      parentQuestionId: { not: null },
    },
  })
  if (!altQuestion) throw notFound("Alternative Question")

  let refundAmount = 0
  if (tenantId) {
    const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
      where: { id: altQuestion.distributionId },
      select: { questionTypeId: true },
    })
    refundAmount = await getQuestionTypeCreditCost(db, dist?.questionTypeId)
  }

  await tenantDb.questionPaperQuestion.delete({
    where: { id: altQuestion.id },
  })

  if (tenantId && refundAmount > 0) {
    const paper = await tenantDb.questionPaper.findUnique({
      where: { id: input.questionPaperId },
      select: { title: true },
    })
    await refundTenantCredits(db, {
      tenantId,
      amount: refundAmount,
      description: `Refund for removed alternative question from paper (${paper?.title || input.questionPaperId})`,
      metadata: {
        questionPaperId: input.questionPaperId,
        alternativeQuestionId: altQuestion.id,
        refundAmount,
      },
    })
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_REMOVED",
    actorId,
    changes: { alternativeQuestionId: altQuestion.id, refundAmount },
  })

  return { success: true }
}

export async function swapAlternativeQuestion(
  tenantDb: TenantPrismaClient,
  input: SwapAlternativeQuestionInput,
  actorId?: string
) {
  const primary = await tenantDb.questionPaperQuestion.findUnique({
    where: { id: input.parentQuestionId },
  })
  const alt = await tenantDb.questionPaperQuestion.findUnique({
    where: { id: input.alternativeQuestionId },
  })
  if (!primary || !alt) throw notFound("Question")

  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: primary.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে বিকল্প প্রশ্ন পরিবর্তন করা যাবে না।")
  }

  const fkFields = [
    "mcqId", "cqId", "csId", "pbqId", "shortAnswerId", "paragraphId", "thoughtExpansionId",
    "letterId", "applicationId", "emailId", "summaryId", "essenceId", "poemEssenceId", "proseEssenceId", "poemId", "essayId", "newsReportId", "partsOfSpeechId", "rightFormOfVerbId", "changingSentenceId", "tagQuestionId", "suffixPrefixId", "appropriatePrepositionId", "connectorId", "fillInTheBlanksWithCluesId", "fillInTheBlanksWithoutCluesId", "substitutionTableId", "punctuationId", "shortCompositionId",
    "descriptiveQuestionId", "shortQuestionId", "makeQuestionId", "wordMeaningId", "numberInWordsId", "makeSentencesId", "oppositeWordId", "genderChangeId", "juktobornoId", "ekKothayProkashId", "synonymId", "sadhuToCholitoId", "podNirnoyId", "verbTenseId", "formFillupId", "shuddhoAshuddhoId", "danBamMilkoronId", "mathQuestionId", "grammarQuestionId", "rearrangeId", "seenComprehensionId", "unseenComprehensionId", "poemQuestionId", "storyQuestionId", "storyId", "dialogueId"
  ] as const

  const questionFields = [
    ...fkFields,
    "contentSnapshot", "overrides", "assignedMarks"
  ] as const

  const primaryData: any = {}
  const altData: any = {}

  for (const f of questionFields) {
    primaryData[f] = (alt as any)[f]
    altData[f] = (primary as any)[f]
  }

  const nullFks: any = {}
  for (const f of fkFields) {
    nullFks[f] = null
  }

  await tenantDb.$transaction(async (tx) => {
    // 1. Temporarily clear foreign keys on alt to break unique constraint cycle
    await tx.questionPaperQuestion.update({
      where: { id: alt.id },
      data: nullFks,
    })

    // 2. Set primary's question data to alt's data
    await tx.questionPaperQuestion.update({
      where: { id: primary.id },
      data: primaryData,
    })

    // 3. Set alt's question data to primary's data
    await tx.questionPaperQuestion.update({
      where: { id: alt.id },
      data: altData,
    })
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_REORDERED",
    actorId,
    changes: { primaryId: primary.id, alternativeId: alt.id, swap: true },
  })

  return { success: true }
}

export async function updateAlternativeQuestion(
  tenantDb: TenantPrismaClient,
  input: UpdateAlternativeQuestionInput,
  actorId?: string
) {
  const altQuestion = await tenantDb.questionPaperQuestion.findFirst({
    where: {
      id: input.alternativeQuestionId,
      questionPaperId: input.questionPaperId,
    },
  })
  if (!altQuestion) throw notFound("Alternative Question")

  const updated = await tenantDb.questionPaperQuestion.update({
    where: { id: altQuestion.id },
    data: {
      orLabel: input.orLabel ?? altQuestion.orLabel,
    },
  })

  return updated
}
