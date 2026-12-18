import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { notFound, badRequest } from "../../../utils/errors"
import { buildQuestionPaperTitle, canTenantRemoveFooterBranding } from "@workspace/utils"
import type {
  ListQuestionPapersInput,
  GetQuestionPaperInput,
  CreateQuestionPaperInput,
  CreateQuestionPaperFullInput,
  UpdateQuestionPaperInput,
  DeleteQuestionPaperInput,
  DuplicateQuestionPaperInput,
  SaveAsTemplateInput,
  CreateFromTemplateInput,
  ListTemplatesInput,
  GenerateAnswerPaperInput,
  UpdateQuestionPaperSettingsInput,
  PatchQuestionPaperSettingsInput,
  GetQuestionPaperCostBreakdownInput,
} from "../question-paper.schema"
import { logHistory } from "./helpers/history-logger"
import { syncMarkDistribution } from "./helpers/totals-calculator"
import { freezeQuestionSnapshots } from "./helpers/snapshot-freezer"
import { syncQuestionPaperAnswerKey } from "../../omr/omr-paper-key.helper"
import {
  hasActivePaidSubscription,
  sanitizeQuestionForTenant,
} from "../../../utils/anti-scrape"

export async function listQuestionPapers(
  tenantDb: TenantPrismaClient,
  input: ListQuestionPapersInput
) {
  const where: any = { deletedAt: null }

  if (input.classId && input.classId !== "All") {
    where.classId = input.classId
  }

  if (input.status) {
    where.status = input.status
  }

  if (input.isTemplate !== undefined) {
    where.isTemplate = input.isTemplate
  } else {
    where.isTemplate = false
  }

  if (input.search && input.search.trim() !== "") {
    where.OR = [
      { title: { contains: input.search.trim(), mode: "insensitive" } },
      { examName: { contains: input.search.trim(), mode: "insensitive" } },
    ]
  }

  let orderBy: any = { createdAt: "desc" }
  if (input.sort === "title_asc") {
    orderBy = { title: "asc" }
  } else if (input.sort === "title_desc") {
    orderBy = { title: "desc" }
  } else if (input.sort === "newest") {
    orderBy = { createdAt: "desc" }
  } else if (input.sort === "oldest") {
    orderBy = { createdAt: "asc" }
  }

  const page = input.page ?? 1
  const limit = input.limit ?? 10
  const skip = input.cursor ? 1 : (page - 1) * limit

  const [papers, totalItems] = await Promise.all([
    tenantDb.questionPaper.findMany({
      where,
      take: limit,
      skip,
      cursor: input.cursor ? { id: input.cursor } : undefined,
      orderBy,
    }),
    tenantDb.questionPaper.count({ where }),
  ])

  const nextCursor =
    papers.length === limit
      ? papers[papers.length - 1]?.id
      : undefined

  return { papers, totalItems, nextCursor }
}

export async function getQuestionPaperStats(tenantDb: TenantPrismaClient) {
  const [totalPapers, publishedPapers, templatePapers, aggregate] = await Promise.all([
    tenantDb.questionPaper.count({
      where: { deletedAt: null },
    }),
    tenantDb.questionPaper.count({
      where: { deletedAt: null, status: "Published" },
    }),
    tenantDb.questionPaper.count({
      where: { deletedAt: null, isTemplate: true },
    }),
    tenantDb.questionPaper.aggregate({
      where: { deletedAt: null },
      _avg: { total: true },
    }),
  ])

  return {
    totalPapers,
    publishedPapers,
    templatePapers,
    averageMarks: Math.round(aggregate._avg?.total ?? 0),
  }
}

export async function getPublicQuestionPaperSummaryById(
  tenantDb: TenantPrismaClient,
  input: GetQuestionPaperInput
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
    select: {
      id: true,
      title: true,
      examName: true,
      description: true,
      classId: true,
      className: true,
      status: true,
      total: true,
      timeInMinutes: true,
      isTemplate: true,
      createdAt: true,
      updatedAt: true,
      deletedAt: true,
      settings: true,
      subjects: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          subjectId: true,
          subjectName: true,
          subjectTotal: true,
          orderIndex: true,
        },
      },
      _count: {
        select: {
          questions: {
            where: { parentQuestionId: null },
          },
        },
      },
    },
  })

  if (!paper || paper.deletedAt) {
    throw notFound("QuestionPaper")
  }

  const rawSettings = (paper.settings as Record<string, any> | null) ?? {}

  return {
    id: paper.id,
    title: paper.title,
    examName: paper.examName,
    description: paper.description,
    classId: paper.classId,
    className: paper.className,
    status: paper.status,
    total: paper.total,
    timeInMinutes: paper.timeInMinutes,
    isTemplate: paper.isTemplate,
    createdAt: paper.createdAt,
    updatedAt: paper.updatedAt,
    isPublicLimited: true,
    questionCount: paper._count.questions,
    settings: {
      institutionName: rawSettings.institutionName ?? null,
      examName: rawSettings.examName ?? paper.examName,
      className: rawSettings.className ?? paper.className,
    },
    subjects: paper.subjects.map((sub) => ({
      ...sub,
      subject: null,
      distributions: [],
    })),
    academicClass: null,
    sections: [],
    questions: [],
    history: [],
  }
}

export async function getQuestionPaperById(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: GetQuestionPaperInput,
  actor?: { tenantId?: string | null; userId?: string | null }
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
    include: {
      questions: {
        where: { parentQuestionId: null },
        orderBy: { orderIndex: "asc" },
        include: {
          distribution: true,
          alternatives: {
            orderBy: { orOrder: "asc" },
            include: {
              distribution: true,
            },
          },
        },
      },
      subjects: {
        orderBy: { orderIndex: "asc" },
        include: {
          distributions: {
            orderBy: { orderIndex: "asc" },
            include: {
              subSections: {
                include: {
                  subSection: true,
                },
              },
            },
          },
        },
      },
      sections: {
        orderBy: { orderIndex: "asc" },
        include: {
          subSections: {
            orderBy: { orderIndex: "asc" },
            include: {
              distributions: {
                include: {
                  distribution: true,
                },
              },
            },
          },
        },
      },
      history: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  })

  if (!paper || paper.deletedAt) {
    throw notFound("QuestionPaper")
  }

  // Batch resolve cross-DB references from db in parallel for both primary questions and alternatives
  const allPaperQuestions = [
    ...paper.questions,
    ...paper.questions.flatMap((q: any) => q.alternatives || []),
  ]

  const mcqIds = allPaperQuestions.map((q) => q.mcqId).filter(Boolean) as string[]
  const cqIds = allPaperQuestions.map((q) => q.cqId).filter(Boolean) as string[]
  const csIds = allPaperQuestions.map((q: any) => q.csId).filter(Boolean) as string[]
  const shortAnswerIds = allPaperQuestions.map((q) => q.shortAnswerId).filter(Boolean) as string[]
  const pbqIds = allPaperQuestions.map((q: any) => q.pbqId).filter(Boolean) as string[]
  const paragraphIds = allPaperQuestions.map((q) => q.paragraphId).filter(Boolean) as string[]
  const thoughtExpansionIds = allPaperQuestions.map((q: any) => q.thoughtExpansionId).filter(Boolean) as string[]
  const letterIds = allPaperQuestions.map((q: any) => q.letterId).filter(Boolean) as string[]
  const applicationIds = allPaperQuestions.map((q: any) => q.applicationId).filter(Boolean) as string[]
  const summaryIds = allPaperQuestions.map((q: any) => q.summaryId).filter(Boolean) as string[]
  const essenceIds = allPaperQuestions.map((q: any) => q.essenceId).filter(Boolean) as string[]
  const poemEssenceIds = allPaperQuestions.map((q: any) => q.poemEssenceId).filter(Boolean) as string[]
  const proseEssenceIds = allPaperQuestions.map((q: any) => q.proseEssenceId).filter(Boolean) as string[]
  const poemIds = allPaperQuestions.map((q: any) => q.poemId).filter(Boolean) as string[]
  const newsReportIds = allPaperQuestions.map((q: any) => q.newsReportId).filter(Boolean) as string[]
  const essayIds = allPaperQuestions.map((q: any) => q.essayId).filter(Boolean) as string[]
  const partsOfSpeechIds = allPaperQuestions.map((q: any) => q.partsOfSpeechId).filter(Boolean) as string[]
  const rightFormOfVerbIds = allPaperQuestions.map((q: any) => q.rightFormOfVerbId).filter(Boolean) as string[]
  const changingSentenceIds = allPaperQuestions.map((q: any) => q.changingSentenceId).filter(Boolean) as string[]
  const tagQuestionIds = allPaperQuestions.map((q: any) => q.tagQuestionId).filter(Boolean) as string[]
  const suffixPrefixIds = allPaperQuestions.map((q: any) => q.suffixPrefixId).filter(Boolean) as string[]
  const appropriatePrepositionIds = allPaperQuestions.map((q: any) => q.appropriatePrepositionId).filter(Boolean) as string[]
  const connectorIds = allPaperQuestions.map((q: any) => q.connectorId).filter(Boolean) as string[]
  const emailIds = allPaperQuestions.map((q: any) => q.emailId).filter(Boolean) as string[]
  const fillInTheBlanksWithCluesIds = allPaperQuestions.map((q: any) => q.fillInTheBlanksWithCluesId).filter(Boolean) as string[]
  const fillInTheBlanksWithoutCluesIds = allPaperQuestions.map((q: any) => q.fillInTheBlanksWithoutCluesId).filter(Boolean) as string[]
  const substitutionTableIds = allPaperQuestions.map((q: any) => q.substitutionTableId).filter(Boolean) as string[]
  const punctuationIds = allPaperQuestions.map((q: any) => q.punctuationId).filter(Boolean) as string[]
  const shortCompositionIds = allPaperQuestions.map((q: any) => q.shortCompositionId).filter(Boolean) as string[]
  const descriptiveQuestionIds = allPaperQuestions.map((q: any) => q.descriptiveQuestionId).filter(Boolean) as string[]
  const shortQuestionIds = allPaperQuestions.map((q: any) => q.shortQuestionId).filter(Boolean) as string[]
  const makeQuestionIds = allPaperQuestions.map((q: any) => q.makeQuestionId).filter(Boolean) as string[]
  const wordMeaningIds = allPaperQuestions.map((q: any) => q.wordMeaningId).filter(Boolean) as string[]
  const numberInWordsIds = allPaperQuestions.map((q: any) => q.numberInWordsId).filter(Boolean) as string[]
  const makeSentencesIds = allPaperQuestions.map((q: any) => q.makeSentencesId).filter(Boolean) as string[]
  const oppositeWordIds = allPaperQuestions.map((q: any) => q.oppositeWordId).filter(Boolean) as string[]
  const genderChangeIds = allPaperQuestions.map((q: any) => q.genderChangeId).filter(Boolean) as string[]
  const juktobornoIds = allPaperQuestions.map((q: any) => q.juktobornoId).filter(Boolean) as string[]
  const ekKothayProkashIds = allPaperQuestions.map((q: any) => q.ekKothayProkashId).filter(Boolean) as string[]
  const synonymIds = allPaperQuestions.map((q: any) => q.synonymId).filter(Boolean) as string[]
  const sadhuToCholitoIds = allPaperQuestions.map((q: any) => q.sadhuToCholitoId).filter(Boolean) as string[]
  const podNirnoyIds = allPaperQuestions.map((q: any) => q.podNirnoyId).filter(Boolean) as string[]
  const verbTenseIds = allPaperQuestions.map((q: any) => q.verbTenseId).filter(Boolean) as string[]
  const formFillupIds = allPaperQuestions.map((q: any) => q.formFillupId).filter(Boolean) as string[]
  const shuddhoAshuddhoIds = allPaperQuestions.map((q: any) => q.shuddhoAshuddhoId).filter(Boolean) as string[]
  const danBamMilkoronIds = allPaperQuestions.map((q: any) => q.danBamMilkoronId).filter(Boolean) as string[]
  const mathQuestionIds = allPaperQuestions.map((q: any) => q.mathQuestionId).filter(Boolean) as string[]
  const grammarQuestionIds = allPaperQuestions.map((q: any) => q.grammarQuestionId).filter(Boolean) as string[]
  const rearrangeIds = allPaperQuestions.map((q: any) => q.rearrangeId).filter(Boolean) as string[]
  const seenComprehensionIds = allPaperQuestions.map((q: any) => q.seenComprehensionId).filter(Boolean) as string[]
  const unseenComprehensionIds = allPaperQuestions.map((q: any) => q.unseenComprehensionId).filter(Boolean) as string[]
  const poemQuestionIds = allPaperQuestions.map((q: any) => q.poemQuestionId).filter(Boolean) as string[]
  const storyQuestionIds = allPaperQuestions.map((q: any) => q.storyQuestionId).filter(Boolean) as string[]
  const storyIds = allPaperQuestions.map((q: any) => q.storyId).filter(Boolean) as string[]
  const dialogueIds = allPaperQuestions.map((q: any) => q.dialogueId).filter(Boolean) as string[]

  const subjectIds = Array.from(new Set(paper.subjects.map((s) => s.subjectId).filter(Boolean)))
  const questionTypeIds = Array.from(
    new Set(paper.subjects.flatMap((s) => s.distributions.map((d) => d.questionTypeId)).filter(Boolean))
  )

  const [
    mcqs,
    cqs,
    cses,
    shortAnswers,
    pbqs,
    paragraphs,
    thoughtExpansions,
    letters,
    applications,
    summaries,
    essences,
    poemEssences,
    proseEssences,
    poems,
    newsReports,
    essays,
    partsOfSpeeches,
    rightFormOfVerbs,
    changingSentences,
    tagQuestions,
    suffixPrefixes,
    appropriatePrepositions,
    connectors,
    emails,
    fillInTheBlanksWithClueses,
    fillInTheBlanksWithoutClueses,
    substitutionTables,
    punctuations,
    shortCompositions,
    descriptiveQuestions,
    shortQuestions,
    makeQuestionsList,
    wordMeanings,
    numberInWordsList,
    makeSentencesList,
    oppositeWords,
    genderChanges,
    juktobornos,
    ekKothayProkashs,
    synonyms,
    sadhuToCholitos,
    podNirnoys,
    verbTenses,
    formFillups,
    shuddhoAshuddhos,
    danBamMilkorons,
    mathQuestions,
    grammarQuestions,
    rearranges,
    seenComprehensions,
    unseenComprehensions,
    poemQuestions,
    storyQuestions,
    stories,
    dialogues,
    academicClass,
    academicSubjects,
    questionTypes,
  ] = await Promise.all([
    mcqIds.length > 0
      ? db.mcq.findMany({
        where: { id: { in: mcqIds } },
        include: {
          attachments: true,
          chapter: true,
          questionType: true,
        },
      })
      : [],
    cqIds.length > 0
      ? db.cq.findMany({
        where: { id: { in: cqIds } },
        include: {
          attachments: true,
          answer: true,
          chapter: true,
          questionType: true,
        },
      })
      : [],
    csIds.length > 0
      ? (db as any).cS.findMany({
        where: { id: { in: csIds } },
        include: {
          chapter: true,
          questionType: true,
        },
      })
      : [],
    shortAnswerIds.length > 0
      ? db.shortAnswer.findMany({
        where: { id: { in: shortAnswerIds } },
        include: {
          attachments: true,
          chapter: true,
          questionType: true,
        },
      })
      : [],
    pbqIds.length > 0
      ? db.pBQ.findMany({
        where: { id: { in: pbqIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    paragraphIds.length > 0
      ? db.paragraph.findMany({
        where: { id: { in: paragraphIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    thoughtExpansionIds.length > 0
      ? (db as any).thoughtExpansion.findMany({
        where: { id: { in: thoughtExpansionIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    letterIds.length > 0
      ? (db as any).letter.findMany({
        where: { id: { in: letterIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    applicationIds.length > 0
      ? (db as any).application.findMany({
        where: { id: { in: applicationIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    summaryIds.length > 0
      ? (db as any).summary.findMany({
        where: { id: { in: summaryIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    essenceIds.length > 0
      ? (db as any).essence.findMany({
        where: { id: { in: essenceIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    poemEssenceIds.length > 0
      ? (db as any).poemEssence.findMany({
        where: { id: { in: poemEssenceIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    proseEssenceIds.length > 0
      ? (db as any).proseEssence.findMany({
        where: { id: { in: proseEssenceIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    poemIds.length > 0
      ? (db as any).poem.findMany({
        where: { id: { in: poemIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    newsReportIds.length > 0
      ? (db as any).newsReport.findMany({
        where: { id: { in: newsReportIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    essayIds.length > 0
      ? (db as any).essay.findMany({
        where: { id: { in: essayIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    partsOfSpeechIds.length > 0
      ? (db as any).partsOfSpeech.findMany({
        where: { id: { in: partsOfSpeechIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    rightFormOfVerbIds.length > 0
      ? (db as any).rightFormOfVerb.findMany({
        where: { id: { in: rightFormOfVerbIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    changingSentenceIds.length > 0
      ? (db as any).changingSentence.findMany({
        where: { id: { in: changingSentenceIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    tagQuestionIds.length > 0
      ? (db as any).tagQuestion.findMany({
        where: { id: { in: tagQuestionIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    suffixPrefixIds.length > 0
      ? (db as any).suffixPrefix.findMany({
        where: { id: { in: suffixPrefixIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    appropriatePrepositionIds.length > 0
      ? (db as any).appropriatePreposition.findMany({
        where: { id: { in: appropriatePrepositionIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    connectorIds.length > 0
      ? (db as any).connector.findMany({
        where: { id: { in: connectorIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    emailIds.length > 0
      ? (db as any).email.findMany({
        where: { id: { in: emailIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    fillInTheBlanksWithCluesIds.length > 0
      ? (db as any).fillInTheBlanksWithClues.findMany({
        where: { id: { in: fillInTheBlanksWithCluesIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    fillInTheBlanksWithoutCluesIds.length > 0
      ? (db as any).fillInTheBlanksWithoutClues.findMany({
        where: { id: { in: fillInTheBlanksWithoutCluesIds } },
        include: {
          academicChapter: true,
          questionType: true,
        },
      })
      : [],
    substitutionTableIds.length > 0
      ? db.substitutionTable.findMany({
        where: { id: { in: substitutionTableIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    punctuationIds.length > 0
      ? (db as any).punctuation.findMany({
        where: { id: { in: punctuationIds } },
        include: {
          academicChapter: true,
          questionType: true,
          subject: true,
        },
      })
      : [],
    shortCompositionIds.length > 0
      ? (db as any).shortComposition.findMany({
        where: { id: { in: shortCompositionIds } },
        include: {
          questionType: true,
          subject: true,
        },
      })
      : [],
    descriptiveQuestionIds.length > 0
      ? (db as any).descriptiveQuestion.findMany({
        where: { id: { in: descriptiveQuestionIds } },
        include: {
          questionType: true,
          subject: true,
          chapter: true,
        },
      })
      : [],
    shortQuestionIds.length > 0
      ? (db as any).shortQuestion.findMany({
        where: { id: { in: shortQuestionIds } },
        include: {
          questionType: true,
          subject: true,
          chapter: true,
        },
      })
      : [],
    makeQuestionIds.length > 0
      ? (db as any).makeQuestion.findMany({
        where: { id: { in: makeQuestionIds } },
        include: {
          questionType: true,
          subject: true,
          academicChapter: true,
        },
      })
      : [],
    wordMeaningIds.length > 0
      ? (db as any).wordMeaning.findMany({
        where: { id: { in: wordMeaningIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    numberInWordsIds.length > 0
      ? (db as any).numberInWords.findMany({
        where: { id: { in: numberInWordsIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    makeSentencesIds.length > 0
      ? (db as any).makeSentences.findMany({
        where: { id: { in: makeSentencesIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    oppositeWordIds.length > 0
      ? (db as any).oppositeWord.findMany({
        where: { id: { in: oppositeWordIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    genderChangeIds.length > 0
      ? (db as any).genderChange.findMany({
        where: { id: { in: genderChangeIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    juktobornoIds.length > 0
      ? (db as any).juktoborno.findMany({
        where: { id: { in: juktobornoIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    ekKothayProkashIds.length > 0
      ? (db as any).ekKothayProkash.findMany({
        where: { id: { in: ekKothayProkashIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    synonymIds.length > 0
      ? (db as any).synonym.findMany({
        where: { id: { in: synonymIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    sadhuToCholitoIds.length > 0
      ? (db as any).sadhuToCholito.findMany({
        where: { id: { in: sadhuToCholitoIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    podNirnoyIds.length > 0
      ? (db as any).podNirnoy.findMany({
        where: { id: { in: podNirnoyIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    verbTenseIds.length > 0
      ? (db as any).verbTense.findMany({
        where: { id: { in: verbTenseIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    formFillupIds.length > 0
      ? (db as any).formFillup.findMany({
        where: { id: { in: formFillupIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    shuddhoAshuddhoIds.length > 0
      ? (db as any).shuddhoAshuddho.findMany({
        where: { id: { in: shuddhoAshuddhoIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    danBamMilkoronIds.length > 0
      ? (db as any).danBamMilkoron.findMany({
        where: { id: { in: danBamMilkoronIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    mathQuestionIds.length > 0
      ? (db as any).mathQuestion.findMany({
        where: { id: { in: mathQuestionIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    grammarQuestionIds.length > 0
      ? (db as any).grammarQuestion.findMany({
        where: { id: { in: grammarQuestionIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    rearrangeIds.length > 0
      ? (db as any).rearrange.findMany({
        where: { id: { in: rearrangeIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    seenComprehensionIds.length > 0
      ? (db as any).seenComprehension.findMany({
        where: { id: { in: seenComprehensionIds } },
        include: {
          questions: {
            orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
          },
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    unseenComprehensionIds.length > 0
      ? (db as any).unseenComprehension.findMany({
        where: { id: { in: unseenComprehensionIds } },
        include: {
          questions: {
            orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }],
          },
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    poemQuestionIds.length > 0
      ? (db as any).poemQuestion.findMany({
        where: { id: { in: poemQuestionIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    storyQuestionIds.length > 0
      ? (db as any).storyQuestion.findMany({
        where: { id: { in: storyQuestionIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    storyIds.length > 0
      ? (db as any).story.findMany({
        where: { id: { in: storyIds } },
        include: {
          questionType: true,
          academicChapter: true,
        },
      })
      : [],
    dialogueIds.length > 0
      ? (db as any).dialogue.findMany({
        where: { id: { in: dialogueIds } },
        include: {
          questionType: true,
        },
      })
      : [],
    paper.classId ? db.academicClass.findUnique({ where: { id: paper.classId } }) : null,
    subjectIds.length > 0 ? db.academicSubject.findMany({ where: { id: { in: subjectIds } } }) : [],
    questionTypeIds.length > 0 ? db.questionType.findMany({ where: { id: { in: questionTypeIds } } }) : [],
  ])

  const mcqMap = new Map(mcqs.map((m) => [m.id, m]))
  const cqMap = new Map(cqs.map((c) => [c.id, c]))
  const csMap = new Map(cses.map((c: any) => [c.id, c]))
  const shortMap = new Map(shortAnswers.map((s) => [s.id, s]))
  const pbqMap = new Map(pbqs.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const paragraphMap = new Map(paragraphs.map((p) => [p.id, { ...p, chapter: p.academicChapter }]))
  const thoughtExpansionMap = new Map(thoughtExpansions.map((t: any) => [t.id, t]))
  const letterMap = new Map(letters.map((l: any) => [l.id, l]))
  const applicationMap = new Map(applications.map((a: any) => [a.id, a]))
  const summaryMap = new Map(summaries.map((s: any) => [s.id, s]))
  const essenceMap = new Map(essences.map((e: any) => [e.id, e]))
  const poemEssenceMap = new Map((poemEssences as any[]).map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const proseEssenceMap = new Map((proseEssences as any[]).map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const poemMap = new Map(poems.map((p: any) => [p.id, p]))
  const newsReportMap = new Map(newsReports.map((n: any) => [n.id, n]))
  const essayMap = new Map(essays.map((e: any) => [e.id, e]))
  const partsOfSpeechMap = new Map(partsOfSpeeches.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const rightFormOfVerbMap = new Map(rightFormOfVerbs.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const changingSentenceMap = new Map(changingSentences.map((p: any) => [p.id, p]))
  const tagQuestionMap = new Map(tagQuestions.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const suffixPrefixMap = new Map(suffixPrefixes.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const appropriatePrepositionMap = new Map(appropriatePrepositions.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const connectorMap = new Map(connectors.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const emailMap = new Map(emails.map((e: any) => [e.id, e]))
  const fillInTheBlanksWithCluesMap = new Map(fillInTheBlanksWithClueses.map((f: any) => [f.id, { ...f, chapter: f.academicChapter }]))
  const fillInTheBlanksWithoutCluesMap = new Map(fillInTheBlanksWithoutClueses.map((f: any) => [f.id, { ...f, chapter: f.academicChapter }]))
  const substitutionTableMap = new Map(substitutionTables.map((s: any) => [s.id, s]))
  const punctuationMap = new Map(punctuations.map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const shortCompositionMap = new Map(shortCompositions.map((s: any) => [s.id, s]))
  const descriptiveQuestionMap = new Map((descriptiveQuestions as any[]).map((d: any) => [d.id, d]))
  const shortQuestionMap = new Map((shortQuestions as any[]).map((s: any) => [s.id, s]))
  const makeQuestionMap = new Map((makeQuestionsList as any[]).map((m: any) => [m.id, m]))
  const wordMeaningMap = new Map((wordMeanings as any[]).map((w: any) => [w.id, w]))
  const numberInWordsMap = new Map((numberInWordsList as any[]).map((n: any) => [n.id, n]))
  const makeSentencesMap = new Map((makeSentencesList as any[]).map((m: any) => [m.id, m]))
  const oppositeWordMap = new Map((oppositeWords as any[]).map((o: any) => [o.id, o]))
  const genderChangeMap = new Map((genderChanges as any[]).map((g: any) => [g.id, g]))
  const juktobornoMap = new Map((juktobornos as any[]).map((j: any) => [j.id, { ...j, chapter: j.academicChapter }]))
  const ekKothayProkashMap = new Map((ekKothayProkashs as any[]).map((e: any) => [e.id, { ...e, chapter: e.academicChapter }]))
  const synonymMap = new Map((synonyms as any[]).map((s: any) => [s.id, s]))
  const sadhuToCholitoMap = new Map((sadhuToCholitos as any[]).map((s: any) => [s.id, s]))
  const podNirnoyMap = new Map((podNirnoys as any[]).map((p: any) => [p.id, { ...p, chapter: p.academicChapter }]))
  const verbTenseMap = new Map((verbTenses as any[]).map((v: any) => [v.id, { ...v, chapter: v.academicChapter }]))
  const formFillupMap = new Map((formFillups as any[]).map((f: any) => [f.id, { ...f, chapter: f.academicChapter }]))
  const shuddhoAshuddhoMap = new Map((shuddhoAshuddhos as any[]).map((s: any) => [s.id, { ...s, chapter: s.academicChapter }]))
  const danBamMilkoronMap = new Map((danBamMilkorons as any[]).map((d: any) => [d.id, { ...d, chapter: d.academicChapter }]))
  const mathQuestionMap = new Map((mathQuestions as any[]).map((m: any) => [m.id, { ...m, chapter: m.academicChapter }]))
  const grammarQuestionMap = new Map((grammarQuestions as any[]).map((g: any) => [g.id, { ...g, chapter: g.academicChapter }]))
  const rearrangeMap = new Map((rearranges as any[]).map((r: any) => [r.id, { ...r, chapter: r.academicChapter }]))
  const seenComprehensionMap = new Map((seenComprehensions as any[]).map((sc: any) => [sc.id, { ...sc, chapter: sc.academicChapter }]))
  const unseenComprehensionMap = new Map((unseenComprehensions as any[]).map((uc: any) => [uc.id, { ...uc, chapter: uc.academicChapter }]))
  const poemQuestionMap = new Map((poemQuestions as any[]).map((pq: any) => [pq.id, { ...pq, chapter: pq.academicChapter }]))
  const storyQuestionMap = new Map((storyQuestions as any[]).map((sq: any) => [sq.id, { ...sq, chapter: sq.academicChapter }]))
  const storyMap = new Map((stories as any[]).map((st: any) => [st.id, { ...st, chapter: st.academicChapter }]))
  const dialogueMap = new Map((dialogues as any[]).map((dl: any) => [dl.id, dl]))
  const subjectMap = new Map(academicSubjects.map((s) => [s.id, s]))
  const qTypeMap = new Map(questionTypes.map((t) => [t.id, t]))

  // Enrich subjects & distributions with main DB data
  const enrichedSubjects = paper.subjects.map((sub) => ({
    ...sub,
    subject: subjectMap.get(sub.subjectId) || null,
    distributions: sub.distributions.map((dist) => ({
      ...dist,
      questionType: qTypeMap.get(dist.questionTypeId) || null,
    })),
  }))

  const distMap = new Map(
    enrichedSubjects.flatMap((s) => s.distributions.map((d: any) => [d.id, d]))
  )

  const hasPaidSubscription = actor?.tenantId
    ? await hasActivePaidSubscription(db, actor.tenantId)
    : false
  const sanitizeEntity = <T extends Record<string, any> | null>(entity: T): T =>
    entity
      ? sanitizeQuestionForTenant(entity, {
          hasPaidSubscription,
          tenantId: actor?.tenantId,
          userId: actor?.userId,
        })
      : entity

  const enrichSingleQuestion = (q: any): any => {
    let resolvedMcq = q.mcqId ? mcqMap.get(q.mcqId) || null : null
    let resolvedCq = q.cqId ? cqMap.get(q.cqId) || null : null
    let resolvedCs = q.csId ? csMap.get(q.csId) || null : null
    let resolvedShort = q.shortAnswerId ? shortMap.get(q.shortAnswerId) || null : null
    let resolvedPbq = q.pbqId ? pbqMap.get(q.pbqId) || null : null
    let resolvedParagraph = q.paragraphId ? paragraphMap.get(q.paragraphId) || null : null
    let resolvedThoughtExpansion = q.thoughtExpansionId ? thoughtExpansionMap.get(q.thoughtExpansionId) || null : null
    let resolvedLetter = q.letterId ? letterMap.get(q.letterId) || null : null
    let resolvedApplication = q.applicationId ? applicationMap.get(q.applicationId) || null : null
    let resolvedSummary = q.summaryId ? summaryMap.get(q.summaryId) || null : null
    let resolvedEssence = q.essenceId ? essenceMap.get(q.essenceId) || null : null
    let resolvedPoemEssence = q.poemEssenceId ? poemEssenceMap.get(q.poemEssenceId) || null : null
    let resolvedProseEssence = q.proseEssenceId ? proseEssenceMap.get(q.proseEssenceId) || null : null
    let resolvedPoem = q.poemId ? poemMap.get(q.poemId) || null : null
    let resolvedNewsReport = q.newsReportId ? newsReportMap.get(q.newsReportId) || null : null
    let resolvedEssay = q.essayId ? essayMap.get(q.essayId) || null : null
    let resolvedPartsOfSpeech = q.partsOfSpeechId ? partsOfSpeechMap.get(q.partsOfSpeechId) || null : null
    let resolvedRightFormOfVerb = q.rightFormOfVerbId ? rightFormOfVerbMap.get(q.rightFormOfVerbId) || null : null
    let resolvedChangingSentence = q.changingSentenceId ? changingSentenceMap.get(q.changingSentenceId) || null : null
    let resolvedTagQuestion = q.tagQuestionId ? tagQuestionMap.get(q.tagQuestionId) || null : null
    let resolvedSuffixPrefix = q.suffixPrefixId ? suffixPrefixMap.get(q.suffixPrefixId) || null : null
    let resolvedAppropriatePreposition = q.appropriatePrepositionId ? appropriatePrepositionMap.get(q.appropriatePrepositionId) || null : null
    let resolvedConnector = q.connectorId ? connectorMap.get(q.connectorId) || null : null
    let resolvedEmail = q.emailId ? emailMap.get(q.emailId) || null : null
    let resolvedFillInTheBlanksWithClues = q.fillInTheBlanksWithCluesId ? fillInTheBlanksWithCluesMap.get(q.fillInTheBlanksWithCluesId) || null : null
    let resolvedFillInTheBlanksWithoutClues = q.fillInTheBlanksWithoutCluesId ? fillInTheBlanksWithoutCluesMap.get(q.fillInTheBlanksWithoutCluesId) || null : null
    let resolvedSubstitutionTable = q.substitutionTableId ? substitutionTableMap.get(q.substitutionTableId) || null : null
    let resolvedPunctuation = q.punctuationId ? punctuationMap.get(q.punctuationId) || null : null
    let resolvedShortComposition = q.shortCompositionId ? shortCompositionMap.get(q.shortCompositionId) || null : null
    let resolvedDescriptiveQuestion = q.descriptiveQuestionId ? descriptiveQuestionMap.get(q.descriptiveQuestionId) || null : null
    let resolvedShortQuestion = q.shortQuestionId ? shortQuestionMap.get(q.shortQuestionId) || null : null
    let resolvedMakeQuestion = q.makeQuestionId ? makeQuestionMap.get(q.makeQuestionId) || null : null
    let resolvedWordMeaning = q.wordMeaningId ? wordMeaningMap.get(q.wordMeaningId) || null : null
    let resolvedNumberInWords = q.numberInWordsId ? numberInWordsMap.get(q.numberInWordsId) || null : null
    let resolvedMakeSentences = q.makeSentencesId ? makeSentencesMap.get(q.makeSentencesId) || null : null
    let resolvedOppositeWord = q.oppositeWordId ? oppositeWordMap.get(q.oppositeWordId) || null : null
    let resolvedGenderChange = q.genderChangeId ? genderChangeMap.get(q.genderChangeId) || null : null
    let resolvedJuktoborno = q.juktobornoId ? juktobornoMap.get(q.juktobornoId) || null : null
    let resolvedEkKothayProkash = q.ekKothayProkashId ? ekKothayProkashMap.get(q.ekKothayProkashId) || null : null
    let resolvedSynonym = q.synonymId ? synonymMap.get(q.synonymId) || null : null
    let resolvedSadhuToCholito = q.sadhuToCholitoId ? sadhuToCholitoMap.get(q.sadhuToCholitoId) || null : null
    let resolvedPodNirnoy = q.podNirnoyId ? podNirnoyMap.get(q.podNirnoyId) || null : null
    let resolvedVerbTense = q.verbTenseId ? verbTenseMap.get(q.verbTenseId) || null : null
    let resolvedFormFillup = q.formFillupId ? formFillupMap.get(q.formFillupId) || null : null
    let resolvedShuddhoAshuddho = q.shuddhoAshuddhoId ? shuddhoAshuddhoMap.get(q.shuddhoAshuddhoId) || null : null
    let resolvedDanBamMilkoron = q.danBamMilkoronId ? danBamMilkoronMap.get(q.danBamMilkoronId) || null : null
    let resolvedMathQuestion = q.mathQuestionId ? mathQuestionMap.get(q.mathQuestionId) || null : null
    let resolvedGrammarQuestion = q.grammarQuestionId ? grammarQuestionMap.get(q.grammarQuestionId) || null : null
    let resolvedRearrange = q.rearrangeId ? rearrangeMap.get(q.rearrangeId) || null : null
    let resolvedSeenComprehension = q.seenComprehensionId ? seenComprehensionMap.get(q.seenComprehensionId) || null : null
    let resolvedUnseenComprehension = q.unseenComprehensionId ? unseenComprehensionMap.get(q.unseenComprehensionId) || null : null
    let resolvedPoemQuestion = q.poemQuestionId ? poemQuestionMap.get(q.poemQuestionId) || null : null
    let resolvedStoryQuestion = q.storyQuestionId ? storyQuestionMap.get(q.storyQuestionId) || null : null
    let resolvedStory = q.storyId ? storyMap.get(q.storyId) || null : null
    let resolvedDialogue = q.dialogueId ? dialogueMap.get(q.dialogueId) || null : null

    // If published snapshot exists and live wasn't found (or is published), fallback to snapshot
    if (!resolvedMcq && q.mcqId && q.contentSnapshot) {
      resolvedMcq = q.contentSnapshot as any
    }
    if (!resolvedCq && q.cqId && q.contentSnapshot) {
      resolvedCq = q.contentSnapshot as any
    }
    if (!resolvedCs && q.csId && q.contentSnapshot) {
      resolvedCs = q.contentSnapshot as any
    }
    if (!resolvedShort && q.shortAnswerId && q.contentSnapshot) {
      resolvedShort = q.contentSnapshot as any
    }
    if (!resolvedPbq && q.pbqId && q.contentSnapshot) {
      resolvedPbq = q.contentSnapshot as any
    }
    if (!resolvedParagraph && q.paragraphId && q.contentSnapshot) {
      resolvedParagraph = q.contentSnapshot as any
    }
    if (!resolvedThoughtExpansion && q.thoughtExpansionId && q.contentSnapshot) {
      resolvedThoughtExpansion = q.contentSnapshot as any
    }
    if (!resolvedLetter && q.letterId && q.contentSnapshot) {
      resolvedLetter = q.contentSnapshot as any
    }
    if (!resolvedApplication && q.applicationId && q.contentSnapshot) {
      resolvedApplication = q.contentSnapshot as any
    }
    if (!resolvedSummary && q.summaryId && q.contentSnapshot) {
      resolvedSummary = q.contentSnapshot as any
    }
    if (!resolvedEssence && q.essenceId && q.contentSnapshot) {
      resolvedEssence = q.contentSnapshot as any
    }
    if (!resolvedPoemEssence && q.poemEssenceId && q.contentSnapshot) {
      resolvedPoemEssence = q.contentSnapshot as any
    }
    if (!resolvedProseEssence && q.proseEssenceId && q.contentSnapshot) {
      resolvedProseEssence = q.contentSnapshot as any
    }
    if (!resolvedPoem && q.poemId && q.contentSnapshot) {
      resolvedPoem = q.contentSnapshot as any
    }
    if (!resolvedNewsReport && q.newsReportId && q.contentSnapshot) {
      resolvedNewsReport = q.contentSnapshot as any
    }
    if (!resolvedEssay && q.essayId && q.contentSnapshot) {
      resolvedEssay = q.contentSnapshot as any
    }
    if (!resolvedPartsOfSpeech && q.partsOfSpeechId && q.contentSnapshot) {
      resolvedPartsOfSpeech = q.contentSnapshot as any
    }
    if (!resolvedRightFormOfVerb && q.rightFormOfVerbId && q.contentSnapshot) {
      resolvedRightFormOfVerb = q.contentSnapshot as any
    }
    if (!resolvedChangingSentence && q.changingSentenceId && q.contentSnapshot) {
      resolvedChangingSentence = q.contentSnapshot as any
    }
    if (!resolvedTagQuestion && q.tagQuestionId && q.contentSnapshot) {
      resolvedTagQuestion = q.contentSnapshot as any
    }
    if (!resolvedSuffixPrefix && q.suffixPrefixId && q.contentSnapshot) {
      resolvedSuffixPrefix = q.contentSnapshot as any
    }
    if (!resolvedAppropriatePreposition && q.appropriatePrepositionId && q.contentSnapshot) {
      resolvedAppropriatePreposition = q.contentSnapshot as any
    }
    if (!resolvedConnector && q.connectorId && q.contentSnapshot) {
      resolvedConnector = q.contentSnapshot as any
    }
    if (!resolvedEmail && q.emailId && q.contentSnapshot) {
      resolvedEmail = q.contentSnapshot as any
    }
    if (!resolvedFillInTheBlanksWithClues && q.fillInTheBlanksWithCluesId && q.contentSnapshot) {
      resolvedFillInTheBlanksWithClues = q.contentSnapshot as any
    }
    if (!resolvedFillInTheBlanksWithoutClues && q.fillInTheBlanksWithoutCluesId && q.contentSnapshot) {
      resolvedFillInTheBlanksWithoutClues = q.contentSnapshot as any
    }
    if (!resolvedSubstitutionTable && q.substitutionTableId && q.contentSnapshot) {
      resolvedSubstitutionTable = q.contentSnapshot as any
    }
    if (!resolvedPunctuation && q.punctuationId && q.contentSnapshot) {
      resolvedPunctuation = q.contentSnapshot as any
    }
    if (!resolvedShortComposition && q.shortCompositionId && q.contentSnapshot) {
      resolvedShortComposition = q.contentSnapshot as any
    }
    if (!resolvedDescriptiveQuestion && q.descriptiveQuestionId && q.contentSnapshot) {
      resolvedDescriptiveQuestion = q.contentSnapshot as any
    }
    if (!resolvedShortQuestion && q.shortQuestionId && q.contentSnapshot) {
      resolvedShortQuestion = q.contentSnapshot as any
    }
    if (!resolvedMakeQuestion && q.makeQuestionId && q.contentSnapshot) {
      resolvedMakeQuestion = q.contentSnapshot as any
    }
    if (!resolvedWordMeaning && q.wordMeaningId && q.contentSnapshot) {
      resolvedWordMeaning = q.contentSnapshot as any
    }
    if (!resolvedNumberInWords && q.numberInWordsId && q.contentSnapshot) {
      resolvedNumberInWords = q.contentSnapshot as any
    }
    if (!resolvedMakeSentences && q.makeSentencesId && q.contentSnapshot) {
      resolvedMakeSentences = q.contentSnapshot as any
    }
    if (!resolvedOppositeWord && q.oppositeWordId && q.contentSnapshot) {
      resolvedOppositeWord = q.contentSnapshot as any
    }
    if (!resolvedGenderChange && q.genderChangeId && q.contentSnapshot) {
      resolvedGenderChange = q.contentSnapshot as any
    }
    if (!resolvedJuktoborno && q.juktobornoId && q.contentSnapshot) {
      resolvedJuktoborno = q.contentSnapshot as any
    }
    if (!resolvedEkKothayProkash && q.ekKothayProkashId && q.contentSnapshot) {
      resolvedEkKothayProkash = q.contentSnapshot as any
    }
    if (!resolvedSynonym && q.synonymId && q.contentSnapshot) {
      resolvedSynonym = q.contentSnapshot as any
    }
    if (!resolvedSadhuToCholito && q.sadhuToCholitoId && q.contentSnapshot) {
      resolvedSadhuToCholito = q.contentSnapshot as any
    }
    if (!resolvedPodNirnoy && q.podNirnoyId && q.contentSnapshot) {
      resolvedPodNirnoy = q.contentSnapshot as any
    }
    if (!resolvedVerbTense && q.verbTenseId && q.contentSnapshot) {
      resolvedVerbTense = q.contentSnapshot as any
    }
    if (!resolvedFormFillup && q.formFillupId && q.contentSnapshot) {
      resolvedFormFillup = q.contentSnapshot as any
    }
    if (!resolvedShuddhoAshuddho && q.shuddhoAshuddhoId && q.contentSnapshot) {
      resolvedShuddhoAshuddho = q.contentSnapshot as any
    }
    if (!resolvedDanBamMilkoron && q.danBamMilkoronId && q.contentSnapshot) {
      resolvedDanBamMilkoron = q.contentSnapshot as any
    }
    if (!resolvedMathQuestion && q.mathQuestionId && q.contentSnapshot) {
      resolvedMathQuestion = q.contentSnapshot as any
    }
    if (!resolvedGrammarQuestion && q.grammarQuestionId && q.contentSnapshot) {
      resolvedGrammarQuestion = q.contentSnapshot as any
    }
    if (!resolvedRearrange && q.rearrangeId && q.contentSnapshot) {
      resolvedRearrange = q.contentSnapshot as any
    }
    if (!resolvedSeenComprehension && q.seenComprehensionId && q.contentSnapshot) {
      resolvedSeenComprehension = q.contentSnapshot as any
    }
    if (!resolvedUnseenComprehension && q.unseenComprehensionId && q.contentSnapshot) {
      resolvedUnseenComprehension = q.contentSnapshot as any
    }
    if (!resolvedPoemQuestion && q.poemQuestionId && q.contentSnapshot) {
      resolvedPoemQuestion = q.contentSnapshot as any
    }
    if (!resolvedStoryQuestion && q.storyQuestionId && q.contentSnapshot) {
      resolvedStoryQuestion = q.contentSnapshot as any
    }
    if (!resolvedStory && q.storyId && q.contentSnapshot) {
      resolvedStory = q.contentSnapshot as any
    }
    if (!resolvedDialogue && q.dialogueId && q.contentSnapshot) {
      resolvedDialogue = q.contentSnapshot as any
    }

    if (resolvedSeenComprehension && q.selectedSubQuestionIds && Array.isArray(q.selectedSubQuestionIds) && q.selectedSubQuestionIds.length > 0) {
      const selectedSet = new Set(q.selectedSubQuestionIds)
      const allSubQuestions = resolvedSeenComprehension.questions || []
      const filtered = allSubQuestions.filter((sq: any) => selectedSet.has(sq.id))
      resolvedSeenComprehension = {
        ...resolvedSeenComprehension,
        allQuestions: allSubQuestions,
        questions: filtered,
      }
    }

    if (resolvedUnseenComprehension && q.selectedSubQuestionIds && Array.isArray(q.selectedSubQuestionIds) && q.selectedSubQuestionIds.length > 0) {
      const selectedSet = new Set(q.selectedSubQuestionIds)
      const allSubQuestions = resolvedUnseenComprehension.questions || []
      const filtered = allSubQuestions.filter((sq: any) => selectedSet.has(sq.id))
      resolvedUnseenComprehension = {
        ...resolvedUnseenComprehension,
        allQuestions: allSubQuestions,
        questions: filtered,
      }
    }

    let resolvedDist = q.distributionId ? distMap.get(q.distributionId) || q.distribution || null : q.distribution || null

    const actualQuestionTypeId =
      (resolvedPoemQuestion as any)?.questionTypeId ||
      (resolvedStoryQuestion as any)?.questionTypeId ||
      (resolvedStory as any)?.questionTypeId ||
      (resolvedDialogue as any)?.questionTypeId ||
      (resolvedUnseenComprehension as any)?.questionTypeId ||
      (resolvedSeenComprehension as any)?.questionTypeId ||
      (resolvedMathQuestion as any)?.questionTypeId ||
      (resolvedGrammarQuestion as any)?.questionTypeId ||
      (resolvedRearrange as any)?.questionTypeId ||
      (resolvedDanBamMilkoron as any)?.questionTypeId ||
      (resolvedShuddhoAshuddho as any)?.questionTypeId ||
      (resolvedFormFillup as any)?.questionTypeId ||
      (resolvedVerbTense as any)?.questionTypeId ||
      (resolvedPodNirnoy as any)?.questionTypeId ||
      (resolvedSadhuToCholito as any)?.questionTypeId ||
      (resolvedSynonym as any)?.questionTypeId ||
      (resolvedEkKothayProkash as any)?.questionTypeId ||
      (resolvedJuktoborno as any)?.questionTypeId ||
      (resolvedOppositeWord as any)?.questionTypeId ||
      (resolvedGenderChange as any)?.questionTypeId ||
      (resolvedMakeSentences as any)?.questionTypeId ||
      (resolvedMakeQuestion as any)?.questionTypeId ||
      (resolvedWordMeaning as any)?.questionTypeId ||
      (resolvedShortQuestion as any)?.questionTypeId ||
      (resolvedShortComposition as any)?.questionTypeId ||
      (resolvedPunctuation as any)?.questionTypeId ||
      (resolvedSubstitutionTable as any)?.questionTypeId ||
      (resolvedFillInTheBlanksWithClues as any)?.questionTypeId ||
      (resolvedFillInTheBlanksWithoutClues as any)?.questionTypeId ||
      (resolvedChangingSentence as any)?.questionTypeId ||
      (resolvedTagQuestion as any)?.questionTypeId ||
      (resolvedSuffixPrefix as any)?.questionTypeId ||
      (resolvedAppropriatePreposition as any)?.questionTypeId ||
      (resolvedConnector as any)?.questionTypeId ||
      (resolvedEmail as any)?.questionTypeId ||
      (resolvedRightFormOfVerb as any)?.questionTypeId ||
      (resolvedPartsOfSpeech as any)?.questionTypeId ||
      (resolvedEssay as any)?.questionTypeId ||
      (resolvedNewsReport as any)?.questionTypeId ||
      (resolvedPoem as any)?.questionTypeId ||
      (resolvedPoemEssence as any)?.questionTypeId ||
      (resolvedProseEssence as any)?.questionTypeId ||
      (resolvedEssence as any)?.questionTypeId ||
      (resolvedSummary as any)?.questionTypeId ||
      (resolvedParagraph as any)?.questionTypeId ||
      (resolvedLetter as any)?.questionTypeId ||
      (resolvedApplication as any)?.questionTypeId ||
      (resolvedThoughtExpansion as any)?.questionTypeId ||
      (resolvedPbq as any)?.questionTypeId ||
      (resolvedCq as any)?.questionTypeId ||
      (resolvedShort as any)?.questionTypeId

    if (actualQuestionTypeId && resolvedDist && resolvedDist.questionTypeId !== actualQuestionTypeId) {
      for (const dist of distMap.values()) {
        const matchesExact = dist.questionTypeId === actualQuestionTypeId
        const matchesCategory =
          (resolvedPoemQuestion && (dist.questionTypeName?.toLowerCase().includes("poem question") || dist.questionTypeName?.toLowerCase().includes("from poems") || dist.questionTypeName?.toLowerCase().includes("from the poems") || dist.questionTypeName?.includes("কবিতার প্রশ্ন") || dist.questionTypeName?.includes("কবিতা প্রশ্ন"))) ||
          (resolvedStoryQuestion && (dist.questionTypeName?.toLowerCase().includes("story question") || dist.questionTypeName?.toLowerCase().includes("from stories") || dist.questionTypeName?.toLowerCase().includes("from the stories") || dist.questionTypeName?.includes("গল্পের প্রশ্ন") || dist.questionTypeName?.includes("গল্প প্রশ্ন"))) ||
          (resolvedStory && !dist.questionTypeName?.toLowerCase().includes("story question") && !dist.questionTypeName?.includes("গল্পের প্রশ্ন") && (dist.questionTypeName?.toLowerCase().includes("story") || dist.questionTypeName?.includes("গল্প"))) ||
          (resolvedDialogue && (dist.questionTypeName?.toLowerCase().includes("dialogue") || dist.questionTypeName?.toLowerCase().includes("dialog") || dist.questionTypeName?.includes("সংলাপ") || dist.questionTypeName?.includes("ডায়ালগ") || dist.questionTypeName?.includes("ডায়ালগ"))) ||
          (resolvedUnseenComprehension && (dist.questionTypeName?.toLowerCase().includes("unseen") || dist.questionTypeName?.includes("অপঠিত") || dist.questionTypeName?.includes("আনসিন") || dist.questionTypeName?.includes("আনসীন"))) ||
          (resolvedSeenComprehension && !dist.questionTypeName?.toLowerCase().includes("unseen") && (dist.questionTypeName?.toLowerCase().includes("seen") || dist.questionTypeName?.toLowerCase().includes("comprehension") || dist.questionTypeName?.includes("পঠিত অনুচ্ছেদ"))) ||
          (resolvedGrammarQuestion && (dist.questionTypeName?.includes("ব্যাকরণ") || dist.questionTypeName?.toLowerCase().includes("grammar"))) ||
          (resolvedRearrange && (dist.questionTypeName?.includes("পুনর্বিন্যাস") || dist.questionTypeName?.toLowerCase().includes("rearrange"))) ||
          (resolvedDanBamMilkoron && (dist.questionTypeName?.includes("মিলকরণ") || dist.questionTypeName?.includes("বাম-ডান") || dist.questionTypeName?.includes("ডান-বাম") || dist.questionTypeName?.toLowerCase().includes("dan bam") || dist.questionTypeName?.toLowerCase().includes("dan_bam") || dist.questionTypeName?.toLowerCase().includes("matching"))) ||
          (resolvedShuddhoAshuddho && (dist.questionTypeName?.includes("শুদ্ধ-অশুদ্ধ") || dist.questionTypeName?.includes("শুদ্ধ") || dist.questionTypeName?.toLowerCase().includes("shuddho") || dist.questionTypeName?.toLowerCase().includes("shuddho_ashuddho"))) ||
          (resolvedFormFillup && (dist.questionTypeName?.includes("ফরম পূরণ") || dist.questionTypeName?.includes("ফরমপুরণ") || dist.questionTypeName?.toLowerCase().includes("form fillup") || dist.questionTypeName?.toLowerCase().includes("form_fillup") || dist.questionTypeName?.toLowerCase().includes("form filling") || dist.questionTypeName?.toLowerCase().includes("form_filling"))) ||
          (resolvedVerbTense && (dist.questionTypeName?.includes("ক্রিয়াপদ") || dist.questionTypeName?.includes("ক্রিয়াপদ") || dist.questionTypeName?.includes("ক্রিয়ার কাল") || dist.questionTypeName?.includes("ক্রিয়ার কাল") || dist.questionTypeName?.toLowerCase().includes("verb tense") || dist.questionTypeName?.toLowerCase().includes("verb_tense"))) ||
          (resolvedPodNirnoy && (dist.questionTypeName?.includes("পদ নির্ণয়") || dist.questionTypeName?.includes("পদ নির্ণয়") || dist.questionTypeName?.toLowerCase().includes("pod nirnoy") || dist.questionTypeName?.toLowerCase().includes("pod_nirnoy"))) ||
          (resolvedSadhuToCholito && (dist.questionTypeName?.includes("সাধু") || dist.questionTypeName?.includes("চলিত") || dist.questionTypeName?.toLowerCase().includes("sadhu"))) ||
          (resolvedSynonym && (dist.questionTypeName?.includes("সমার্থক") || dist.questionTypeName?.includes("প্রতিশব্দ") || dist.questionTypeName?.toLowerCase().includes("synonym"))) ||
          (resolvedEkKothayProkash && (dist.questionTypeName?.includes("এক কথায়") || dist.questionTypeName?.includes("এক কথায়") || dist.questionTypeName?.toLowerCase().includes("ek kothay") || dist.questionTypeName?.toLowerCase().includes("ek kothai"))) ||
          (resolvedJuktoborno && (dist.questionTypeName?.includes("যুক্তবর্ণ") || dist.questionTypeName?.toLowerCase().includes("juktoborno"))) ||
          (resolvedOppositeWord && (dist.questionTypeName?.includes("বিপরীত") || dist.questionTypeName?.toLowerCase().includes("opposite word") || dist.questionTypeName?.toLowerCase().includes("opposite_word"))) ||
          (resolvedGenderChange && (dist.questionTypeName?.includes("লিঙ্গ") || dist.questionTypeName?.toLowerCase().includes("gender change") || dist.questionTypeName?.toLowerCase().includes("gender_change"))) ||
          (resolvedMakeSentences && (dist.questionTypeName?.includes("বাক্য তৈরি") || dist.questionTypeName?.toLowerCase().includes("make sentence") || dist.questionTypeName?.toLowerCase().includes("make_sentence"))) ||
          (resolvedMakeQuestion && (dist.questionTypeName?.includes("প্রশ্ন তৈরি") || dist.questionTypeName?.toLowerCase().includes("make question") || dist.questionTypeName?.toLowerCase().includes("make_question") || dist.questionTypeName?.toLowerCase().includes("wh question") || dist.questionTypeName?.toLowerCase().includes("wh_question"))) ||
          (resolvedWordMeaning && (dist.questionTypeName?.includes("শব্দার্থ") || dist.questionTypeName?.toLowerCase().includes("word meaning") || dist.questionTypeName?.toLowerCase().includes("word_meaning"))) ||
          (resolvedShortQuestion && (dist.questionTypeName?.toLowerCase().includes("short question") || dist.questionTypeName?.includes("সংক্ষিপ্ত প্রশ্ন") || dist.questionTypeName?.toLowerCase().includes("short"))) ||
          (resolvedShortComposition && (dist.questionTypeName?.toLowerCase().includes("composition") || dist.questionTypeName?.toLowerCase().includes("short composition") || dist.questionTypeName?.includes("কম্পোজিশন") || dist.questionTypeName?.includes("শর্ট কম্পোজিশন"))) ||
          (resolvedPunctuation && (dist.questionTypeName?.toLowerCase().includes("punctuation") || dist.questionTypeName?.toLowerCase().includes("capitalization") || dist.questionTypeName?.toLowerCase().includes("capital letter") || dist.questionTypeName?.includes("বিরাম চিহ্ন") || dist.questionTypeName?.includes("যতিচিহ্ন"))) ||
          (resolvedSubstitutionTable && (dist.questionTypeName?.toLowerCase().includes("substitution table") || dist.questionTypeName?.includes("সাবস্টিটিউশন টেবিল"))) ||
          (resolvedFillInTheBlanksWithClues && (dist.questionTypeName?.toLowerCase().includes("fill in the blanks") || dist.questionTypeName?.toLowerCase().includes("with clues") || dist.questionTypeName?.includes("ক্লুসহ"))) ||
          (resolvedFillInTheBlanksWithoutClues && (dist.questionTypeName?.toLowerCase().includes("without clues") || dist.questionTypeName?.toLowerCase().includes("without clue") || dist.questionTypeName?.includes("ক্লু ছাড়া") || dist.questionTypeName?.includes("ক্লু ছাড়া"))) ||
          (resolvedChangingSentence && (dist.questionTypeName?.toLowerCase().includes("changing sentence") || dist.questionTypeName?.toLowerCase().includes("changing sentences") || dist.questionTypeName?.toLowerCase().includes("change the sentence") || dist.questionTypeName?.toLowerCase().includes("directed in bracket") || dist.questionTypeName?.includes("বাক্য রূপান্তর") || dist.questionTypeName?.includes("বাক্য পরিবর্তন"))) ||
          (resolvedTagQuestion && (dist.questionTypeName?.toLowerCase().includes("tag question") || dist.questionTypeName?.includes("ট্যাগ কোয়েশ্চন") || dist.questionTypeName?.includes("ট্যাগ কোয়েশ্চন"))) ||
          (resolvedSuffixPrefix && (dist.questionTypeName?.toLowerCase().includes("suffix") || dist.questionTypeName?.toLowerCase().includes("prefix") || dist.questionTypeName?.includes("সাফিক্স") || dist.questionTypeName?.includes("প্রিফিক্স"))) ||
          (resolvedAppropriatePreposition && (dist.questionTypeName?.toLowerCase().includes("preposition") || dist.questionTypeName?.includes("প্রিপজিশন"))) ||
          (resolvedConnector && (dist.questionTypeName?.toLowerCase().includes("connector") || dist.questionTypeName?.includes("কানেক্টর") || dist.questionTypeName?.includes("বাক্য সংযোজক"))) ||
          (resolvedEmail && (dist.questionTypeName?.toLowerCase().includes("email") || dist.questionTypeName?.toLowerCase().includes("e-mail") || dist.questionTypeName?.includes("ইমেইল") || dist.questionTypeName?.includes("ই-মেইল"))) ||
          (resolvedRightFormOfVerb && (dist.questionTypeName?.toLowerCase().includes("right form") || dist.questionTypeName?.toLowerCase().includes("verbs in brackets") || dist.questionTypeName?.includes("ভার্ব") || dist.questionTypeName?.toLowerCase().includes("verb"))) ||
          (resolvedPartsOfSpeech && (dist.questionTypeName?.toLowerCase().includes("parts of speech") || dist.questionTypeName?.toLowerCase().includes("part of speech"))) ||
          (resolvedEssay && (dist.questionTypeName?.includes("রচনা") || dist.questionTypeName?.toLowerCase().includes("essay"))) ||
          (resolvedNewsReport && (dist.questionTypeName?.includes("প্রতিবেদন") || dist.questionTypeName?.toLowerCase().includes("report"))) ||
          (resolvedPoemEssence && (dist.questionTypeName?.includes("কবিতার মূলভাব") || dist.questionTypeName?.toLowerCase().includes("poem essence") || dist.questionTypeName?.toLowerCase().includes("poem_essence"))) ||
          (resolvedProseEssence && (dist.questionTypeName?.includes("গদ্য") || dist.questionTypeName?.toLowerCase().includes("prose essence") || dist.questionTypeName?.toLowerCase().includes("prose_essence"))) ||
          (resolvedEssence && (dist.questionTypeName?.includes("সারমর্ম") || dist.questionTypeName?.toLowerCase().includes("essence"))) ||
          (resolvedPoem && (dist.questionTypeName?.includes("কবিতা") || dist.questionTypeName?.toLowerCase().includes("poem"))) ||
          (resolvedSummary && (dist.questionTypeName?.includes("সারাংশ") || dist.questionTypeName?.toLowerCase().includes("summary"))) ||
          (resolvedParagraph && (dist.questionTypeName?.includes("অনুচ্ছেদ") || dist.questionTypeName?.toLowerCase().includes("paragraph"))) ||
          (resolvedLetter && (dist.questionTypeName?.includes("চিঠি") || dist.questionTypeName?.includes("পত্র") || dist.questionTypeName?.toLowerCase().includes("letter"))) ||
          (resolvedApplication && (dist.questionTypeName?.includes("আবেদন") || dist.questionTypeName?.includes("দরখাস্ত") || dist.questionTypeName?.toLowerCase().includes("application"))) ||
          (resolvedThoughtExpansion && (dist.questionTypeName?.includes("ভাব-সম্প্রসারণ") || dist.questionTypeName?.toLowerCase().includes("thought expansion") || dist.questionTypeName?.toLowerCase().includes("amplification"))) ||
          (resolvedPbq && (dist.questionTypeName?.includes("অনুচ্ছেদভিত্তিক") || dist.questionTypeName?.toLowerCase().includes("pbq") || dist.questionTypeName?.toLowerCase().includes("passage"))) ||
          (resolvedShort && (dist.questionTypeName?.includes("সংক্ষিপ্ত") || dist.questionTypeName?.toLowerCase().includes("short"))) ||
          (resolvedCq && (dist.questionTypeName?.includes("সৃজনশীল") || dist.questionTypeName?.toLowerCase().includes("cq")))

        if (matchesExact || matchesCategory) {
          resolvedDist = dist
          break
        }
      }
    }

    return {
      ...q,
      distribution: resolvedDist,
      distributionId: resolvedDist?.id || q.distributionId,
      mcq: sanitizeEntity(resolvedMcq),
      cq: sanitizeEntity(resolvedCq),
      cs: sanitizeEntity(resolvedCs),
      shortAnswer: sanitizeEntity(resolvedShort),
      pbq: sanitizeEntity(resolvedPbq),
      paragraph: sanitizeEntity(resolvedParagraph),
      thoughtExpansion: sanitizeEntity(resolvedThoughtExpansion),
      letter: sanitizeEntity(resolvedLetter),
      application: sanitizeEntity(resolvedApplication),
      summary: sanitizeEntity(resolvedSummary),
      essence: sanitizeEntity(resolvedEssence),
      poemEssence: sanitizeEntity(resolvedPoemEssence),
      proseEssence: sanitizeEntity(resolvedProseEssence),
      poem: sanitizeEntity(resolvedPoem),
      newsReport: sanitizeEntity(resolvedNewsReport),
      essay: sanitizeEntity(resolvedEssay),
      partsOfSpeech: sanitizeEntity(resolvedPartsOfSpeech),
      rightFormOfVerb: sanitizeEntity(resolvedRightFormOfVerb),
      changingSentence: sanitizeEntity(resolvedChangingSentence),
      tagQuestion: sanitizeEntity(resolvedTagQuestion),
      suffixPrefix: sanitizeEntity(resolvedSuffixPrefix),
      appropriatePreposition: sanitizeEntity(resolvedAppropriatePreposition),
      connector: sanitizeEntity(resolvedConnector),
      email: sanitizeEntity(resolvedEmail),
      fillInTheBlanksWithClues: sanitizeEntity(resolvedFillInTheBlanksWithClues),
      fillInTheBlanksWithoutClues: sanitizeEntity(resolvedFillInTheBlanksWithoutClues),
      substitutionTable: sanitizeEntity(resolvedSubstitutionTable),
      punctuation: sanitizeEntity(resolvedPunctuation),
      shortComposition: sanitizeEntity(resolvedShortComposition),
      descriptiveQuestion: sanitizeEntity(resolvedDescriptiveQuestion),
      shortQuestion: sanitizeEntity(resolvedShortQuestion),
      makeQuestion: sanitizeEntity(resolvedMakeQuestion),
      wordMeaning: sanitizeEntity(resolvedWordMeaning),
      numberInWords: sanitizeEntity(resolvedNumberInWords),
      makeSentences: sanitizeEntity(resolvedMakeSentences),
      oppositeWord: sanitizeEntity(resolvedOppositeWord),
      genderChange: sanitizeEntity(resolvedGenderChange),
      juktoborno: sanitizeEntity(resolvedJuktoborno),
      ekKothayProkash: sanitizeEntity(resolvedEkKothayProkash),
      synonym: sanitizeEntity(resolvedSynonym),
      sadhuToCholito: sanitizeEntity(resolvedSadhuToCholito),
      podNirnoy: sanitizeEntity(resolvedPodNirnoy),
      verbTense: sanitizeEntity(resolvedVerbTense),
      formFillup: sanitizeEntity(resolvedFormFillup),
      shuddhoAshuddho: sanitizeEntity(resolvedShuddhoAshuddho),
      danBamMilkoron: sanitizeEntity(resolvedDanBamMilkoron),
      mathQuestion: sanitizeEntity(resolvedMathQuestion),
      grammarQuestion: sanitizeEntity(resolvedGrammarQuestion),
      rearrange: sanitizeEntity(resolvedRearrange),
      seenComprehension: sanitizeEntity(resolvedSeenComprehension),
      unseenComprehension: sanitizeEntity(resolvedUnseenComprehension),
      poemQuestion: sanitizeEntity(resolvedPoemQuestion),
      storyQuestion: sanitizeEntity(resolvedStoryQuestion),
      story: sanitizeEntity(resolvedStory),
      dialogue: sanitizeEntity(resolvedDialogue),
      selectedSubQuestionIds: q.selectedSubQuestionIds ?? [],
      alternatives: (q.alternatives || []).map(enrichSingleQuestion),
    }
  }

  // Enrich questions with resolved entity
  const enrichedQuestions = paper.questions.map(enrichSingleQuestion)

  return {
    ...paper,
    academicClass,
    subjects: enrichedSubjects,
    questions: enrichedQuestions,
  }
}

export async function createQuestionPaper(
  tenantDb: TenantPrismaClient,
  input: CreateQuestionPaperInput,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.create({
    data: {
      title: input.title,
      examName: input.examName,
      description: input.description,
      classId: input.classId,
      className: input.className,
      settings: input.settings,
      instructions: input.instructions,
      isTemplate: input.isTemplate,
      timeInMinutes: input.timeInMinutes,
      status: "Draft",
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: paper.id,
    action: "CREATED",
    actorId,
    changes: { after: paper },
  })

  return paper
}

export async function createQuestionPaperFull(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: CreateQuestionPaperFullInput,
  actorId?: string
) {
  const resolvedTitle = input.title?.trim()
    ? (input.subjects.length === 1 && input.subjects[0]?.subjectName && !input.title.includes(input.subjects[0].subjectName)
        ? buildQuestionPaperTitle({
            className: input.className,
            examName: input.examName,
            subjects: input.subjects,
          })
        : input.title)
    : buildQuestionPaperTitle({
        className: input.className,
        examName: input.examName,
        subjects: input.subjects,
      });

  // 1. Create the paper
  const paper = await tenantDb.questionPaper.create({
    data: {
      title: resolvedTitle,
      examName: input.examName,
      description: input.description,
      classId: input.classId,
      className: input.className,
      settings: input.settings,
      instructions: input.instructions,
      isTemplate: input.isTemplate,
      timeInMinutes: input.timeInMinutes,
      status: "Draft",
      createdBy: actorId,
    },
  })

  if (input.subjects.length === 0) {
    await logHistory(tenantDb, {
      questionPaperId: paper.id,
      action: "CREATED",
      actorId,
      changes: { after: paper },
    })
    return paper
  }

  // 2. Batch-fetch all subject question structures from main DB upfront
  const allSubjectIds = input.subjects.map((s) => s.subjectId)
  const allQuestionTypeIds = Array.from(
    new Set(input.subjects.flatMap((s) => s.distributions.map((d) => d.questionTypeId)))
  )

  const [mainSectionsAll, questionTypesAll] = await Promise.all([
    db.subjectQuestionSection.findMany({
      where: { subjectId: { in: allSubjectIds } },
      include: {
        subSections: {
          include: { subjectQuestionTypes: true },
          orderBy: { position: "asc" },
        },
        subjectQuestionTypes: true,
      },
      orderBy: { position: "asc" },
    }),
    allQuestionTypeIds.length > 0
      ? db.questionType.findMany({ where: { id: { in: allQuestionTypeIds } } })
      : [],
  ])

  const qTypeMap = new Map(questionTypesAll.map((t) => [t.id, t]))
  const mainSectionsBySubject = new Map<string, typeof mainSectionsAll>()
  for (const sec of mainSectionsAll) {
    const arr = mainSectionsBySubject.get(sec.subjectId) || []
    arr.push(sec)
    mainSectionsBySubject.set(sec.subjectId, arr)
  }

  let paperTotal = 0

  // 3. Process each subject + distributions + auto-create sections
  for (let i = 0; i < input.subjects.length; i++) {
    const subjectInput = input.subjects[i]!

    const createdSubject = await tenantDb.questionPaperSubject.create({
      data: {
        questionPaperId: paper.id,
        subjectId: subjectInput.subjectId,
        subjectName: subjectInput.subjectName,
        orderIndex: subjectInput.orderIndex ?? i,
        subjectTotal: 0,
      },
    })

    // Auto-create sections from main DB structure
    const mainSections = mainSectionsBySubject.get(subjectInput.subjectId) || []
    const definedTypeIds = subjectInput.questionTypeIds && subjectInput.questionTypeIds.length > 0
      ? new Set(subjectInput.questionTypeIds)
      : null

    const sectionMap = new Map<string, any>() // mSec.id -> pSection
    const subSectionMap = new Map<string, any>() // mSub.id -> pSub
    const createdSubSections: Array<{
      pSub: any
      mSub: any
      pSection: any
    }> = []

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

      if (!shouldCreateSection) continue

      const pSection = await tenantDb.questionPaperSection.create({
        data: {
          questionPaperId: paper.id,
          title: mSec.nameEn || mSec.nameBn || "",
          titleBn: mSec.nameBn,
          orderIndex: mSec.position,
          instructions: mSec.instructions ?? null,
          questionsToAttempt: null,
        },
      })
      sectionMap.set(mSec.id, pSection)

      // Create each sub-section and retain direct mapping
      for (const mSub of validSubSectionsToCreate) {
        const pSub = await tenantDb.questionPaperSubSection.create({
          data: {
            sectionId: pSection.id,
            title: mSub.nameEn || mSub.nameBn || "Sub-section",
            titleBn: mSub.nameBn,
            orderIndex: mSub.position,
            instructions: mSub.instructions ?? null,
            questionsToAttempt: 0,
          },
        })
        subSectionMap.set(mSub.id, pSub)
        createdSubSections.push({ pSub, mSub, pSection })
      }
    }

    // Determine distributions to process (if empty, auto-populate from subject's configured question types)
    let distributionsToProcess = subjectInput.distributions
    if (distributionsToProcess.length === 0) {
      const dbSubjectQuestionTypes = await db.subjectQuestionType.findMany({
        where: { subjectId: subjectInput.subjectId },
        orderBy: { position: "asc" },
        include: { questionType: true },
      })

      const seenQTypes = new Set<string>()
      const autoDists: any[] = []
      for (const sqt of dbSubjectQuestionTypes) {
        if (!sqt.questionTypeId || seenQTypes.has(sqt.questionTypeId)) continue
        seenQTypes.add(sqt.questionTypeId)
        const allMatching = dbSubjectQuestionTypes.filter((x) => x.questionTypeId === sqt.questionTypeId)
        const totalQSum = allMatching.reduce((sum, x) => sum + (x.totalQuestions || 0), 0)
        const totalReqSum = allMatching.reduce((sum, x) => sum + (x.requiredCount || 0), 0)
        autoDists.push({
          questionTypeId: sqt.questionTypeId,
          questionTypeName: sqt.questionType?.nameBn || sqt.questionType?.nameEn || "",
          questionTypeNameBn: sqt.questionType?.nameBn || null,
          questionTypeLabel: sqt.customLabel || sqt.questionType?.label || null,
          marksPerQuestion: sqt.mark || sqt.questionType?.mark || 1,
          markDistribution: sqt.markDistribution ?? undefined,
          renderMethod: sqt.renderMethod ?? 1,
          selectionMode: sqt.selectionMode ?? null,
          showSectionInstruction: sqt.showSectionInstruction ?? true,
          questionCount: totalQSum > 0 ? totalQSum : (sqt.totalQuestions || 0),
          questionsToAttempt: totalReqSum > 0 ? totalReqSum : (sqt.requiredCount && sqt.requiredCount > 0 ? sqt.requiredCount : null),
          orderIndex: sqt.position,
        })
      }
      distributionsToProcess = autoDists
    }

    // Create distributions for this subject
    let subjectTotal = 0

    for (const distInput of distributionsToProcess) {
      const matchingSqTypes = await db.subjectQuestionType.findMany({
        where: {
          subjectId: subjectInput.subjectId,
          questionTypeId: distInput.questionTypeId,
        },
        include: { section: true, subSection: true },
        orderBy: { position: "asc" },
      })
      const primarySqType = matchingSqTypes[0]

      const qType = qTypeMap.get(distInput.questionTypeId)
      const isEnglishSubject = /english|ইংরেজি/i.test(subjectInput.subjectName || "")

      const isInputNameEng = distInput.questionTypeName && !/[\u0980-\u09FF]/.test(distInput.questionTypeName)
      const isInputLabelEng = distInput.questionTypeLabel && !/[\u0980-\u09FF]/.test(distInput.questionTypeLabel)
      const isCustomLabelEng = primarySqType?.customLabel && !/[\u0980-\u09FF]/.test(primarySqType.customLabel)

      const questionTypeName = isEnglishSubject
        ? ((isInputNameEng ? distInput.questionTypeName : null) || qType?.nameEn || qType?.nameBn || "")
        : (qType?.nameBn || distInput.questionTypeNameBn || qType?.nameEn || distInput.questionTypeName || "")

      const questionTypeNameBn = qType?.nameBn || distInput.questionTypeNameBn || null

      const questionTypeLabel = isEnglishSubject
        ? ((isInputLabelEng ? distInput.questionTypeLabel : null) ||
           (isCustomLabelEng ? primarySqType?.customLabel : null) ||
           qType?.nameEn ||
           qType?.label ||
           null)
        : ((distInput.questionTypeLabel && /[\u0980-\u09FF]/.test(distInput.questionTypeLabel) ? distInput.questionTypeLabel : null) ||
           primarySqType?.customLabel ||
           (qType?.label && /[\u0980-\u09FF]/.test(qType.label) ? qType.label : null) ||
           qType?.nameBn ||
           distInput.questionTypeLabel ||
           qType?.label ||
           qType?.nameEn ||
           null)

      const markDistribution = syncMarkDistribution(
        distInput.marksPerQuestion,
        distInput.markDistribution,
        primarySqType?.markDistribution
      )

      const attemptCount = distInput.questionsToAttempt ?? distInput.questionCount
      const totalMarks = distInput.marksPerQuestion * attemptCount

      let sectionId: string | null = null
      for (const sq of matchingSqTypes) {
        if (sq.sectionId && sectionMap.has(sq.sectionId)) {
          sectionId = sectionMap.get(sq.sectionId).id
          break
        }
      }
      if (!sectionId) {
        for (const sq of matchingSqTypes) {
          if (sq.subSectionId && subSectionMap.has(sq.subSectionId)) {
            sectionId = subSectionMap.get(sq.subSectionId).sectionId
            break
          }
        }
      }
      if (!sectionId && primarySqType?.section) {
        const pSec = await tenantDb.questionPaperSection.findFirst({
          where: {
            questionPaperId: paper.id,
            title: primarySqType.section.nameEn || primarySqType.section.nameBn || "",
            titleBn: primarySqType.section.nameBn,
          },
        })
        if (pSec) sectionId = pSec.id
      }

      const dist = await tenantDb.questionPaperSubjectMarkDistribution.create({
        data: {
          paperSubjectId: createdSubject.id,
          questionTypeId: distInput.questionTypeId,
          questionTypeName,
          questionTypeNameBn,
          questionTypeLabel,
          marksPerQuestion: distInput.marksPerQuestion,
          markDistribution: markDistribution as any,
          renderMethod: primarySqType?.renderMethod ?? distInput.renderMethod ?? 1,
          selectionMode: primarySqType?.selectionMode ?? distInput.selectionMode ?? null,
          showSectionInstruction: primarySqType?.showSectionInstruction ?? distInput.showSectionInstruction ?? true,
          questionCount: distInput.questionCount,
          totalMarks,
          questionsToAttempt: distInput.questionsToAttempt ?? distInput.questionCount,
          orderIndex: distInput.orderIndex,
          sectionId,
        },
      })

      // Link to all relevant sub-sections based on subject question structure
      const targetSubSectionIds = new Set<string>()

      // 1. Direct match by subSectionId from matchingSqTypes
      for (const sq of matchingSqTypes) {
        if (sq.subSectionId && subSectionMap.has(sq.subSectionId)) {
          targetSubSectionIds.add(subSectionMap.get(sq.subSectionId).id)
        }
      }

      // 2. Match from createdSubSections where mSub includes this questionTypeId
      for (const entry of createdSubSections) {
        const subTypeIds = entry.mSub.subjectQuestionTypes?.map((sqt: any) => sqt.questionTypeId) || []
        if (subTypeIds.includes(distInput.questionTypeId)) {
          targetSubSectionIds.add(entry.pSub.id)
        }
      }

      // 3. Fallback: match by title / titleBn in candidateSubs if sectionId exists
      if (targetSubSectionIds.size === 0 && sectionId) {
        for (const sq of matchingSqTypes) {
          if (sq.subSection) {
            const candidateSubs = await tenantDb.questionPaperSubSection.findMany({
              where: {
                sectionId,
                title: sq.subSection.nameEn || sq.subSection.nameBn || "",
                titleBn: sq.subSection.nameBn,
              },
            })
            for (const cSub of candidateSubs) {
              targetSubSectionIds.add(cSub.id)
            }
          }
        }
      }

      // Create QuestionPaperSubSectionDistribution for EVERY matching sub-section
      for (const subId of targetSubSectionIds) {
        await tenantDb.questionPaperSubSectionDistribution.upsert({
          where: {
            subSectionId_distributionId: {
              subSectionId: subId,
              distributionId: dist.id,
            },
          },
          create: {
            subSectionId: subId,
            distributionId: dist.id,
          },
          update: {},
        }).catch(() => { })
      }

      subjectTotal += totalMarks
    }

    await tenantDb.questionPaperSubject.update({
      where: { id: createdSubject.id },
      data: { subjectTotal },
    })

    paperTotal += subjectTotal
  }

  await tenantDb.questionPaper.update({
    where: { id: paper.id },
    data: { total: paperTotal },
  })

  await logHistory(tenantDb, {
    questionPaperId: paper.id,
    action: "CREATED",
    actorId,
    changes: {
      after: paper,
      subjectsCount: input.subjects.length,
      distributionsCount: input.subjects.reduce((sum, s) => sum + s.distributions.length, 0),
    },
  })

  return paper
}

export async function updateQuestionPaper(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: UpdateQuestionPaperInput,
  actorId?: string
) {
  const { id, ...data } = input
  const existing = await tenantDb.questionPaper.findUnique({
    where: { id },
  })

  if (!existing || existing.deletedAt) {
    throw notFound("QuestionPaper")
  }

  if (existing.status === "Published") {
    if (data.status && data.status !== "Published") {
      throw badRequest("একবার প্রকাশিত প্রশ্নপত্রের স্ট্যাটাস পরিবর্তন বা ড্রাফট করা সম্ভব নয়।")
    }
    if (data.classId !== undefined && data.classId !== existing.classId) {
      throw badRequest("একবার প্রকাশিত প্রশ্নপত্রের শ্রেণি পরিবর্তন করা সম্ভব নয়।")
    }
    if (data.examName !== undefined && data.examName !== existing.examName) {
      throw badRequest("একবার প্রকাশিত প্রশ্নপত্রের পরীক্ষার নাম পরিবর্তন করা সম্ভব নয়।")
    }
  }

  const updateData: any = {}
  if (data.title !== undefined) updateData.title = data.title
  if (data.examName !== undefined) updateData.examName = data.examName
  if (data.description !== undefined) updateData.description = data.description
  if (data.classId !== undefined) updateData.classId = data.classId
  if (data.className !== undefined) updateData.className = data.className
  if (data.settings !== undefined) updateData.settings = data.settings
  if (data.instructions !== undefined) updateData.instructions = data.instructions
  if (data.isTemplate !== undefined) updateData.isTemplate = data.isTemplate
  if (data.isActive !== undefined) updateData.isActive = data.isActive
  if (data.status !== undefined) updateData.status = data.status
  if (data.timeInMinutes !== undefined) updateData.timeInMinutes = data.timeInMinutes

  const updated = await tenantDb.questionPaper.update({
    where: { id },
    data: updateData,
  })

  let action = "SETTINGS_UPDATED"
  if (data.status === "Published" && existing.status !== "Published") {
    action = "PUBLISHED"
    await freezeQuestionSnapshots(db, tenantDb, id)
    await syncQuestionPaperAnswerKey(db, tenantDb, { questionPaperId: id })
  } else if (updated.status === "Published") {
    await syncQuestionPaperAnswerKey(db, tenantDb, { questionPaperId: id })
  } else if (data.status === "Draft" && existing.status === "Published") {
    action = "UNPUBLISHED"
  } else if (data.isTemplate && !existing.isTemplate) {
    action = "TEMPLATE_CREATED"
  }

  await logHistory(tenantDb, {
    questionPaperId: id,
    action,
    actorId,
    changes: { before: existing, after: updated },
  })

  return updated
}

export async function deleteQuestionPaper(
  tenantDb: TenantPrismaClient,
  input: DeleteQuestionPaperInput,
  actorId?: string
) {
  const existing = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
  })

  if (!existing || existing.deletedAt) {
    throw notFound("QuestionPaper")
  }

  const updated = await tenantDb.questionPaper.update({
    where: { id: input.id },
    data: {
      deletedAt: new Date(),
      isActive: false,
      deletedBy: actorId,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.id,
    action: "DELETED",
    actorId,
    changes: { deletedAt: updated.deletedAt },
  })

  return { success: true }
}

const QUESTION_BANK_FK_FIELDS = [
  "mcqId",
  "cqId",
  "csId",
  "pbqId",
  "shortAnswerId",
  "paragraphId",
  "thoughtExpansionId",
  "letterId",
  "applicationId",
  "emailId",
  "summaryId",
  "essenceId",
  "poemEssenceId",
  "proseEssenceId",
  "sadhuToCholitoId",
  "poemId",
  "essayId",
  "newsReportId",
  "partsOfSpeechId",
  "podNirnoyId",
  "rightFormOfVerbId",
  "changingSentenceId",
  "tagQuestionId",
  "suffixPrefixId",
  "appropriatePrepositionId",
  "connectorId",
  "fillInTheBlanksWithCluesId",
  "fillInTheBlanksWithoutCluesId",
  "substitutionTableId",
  "punctuationId",
  "shortCompositionId",
  "descriptiveQuestionId",
  "shortQuestionId",
  "makeQuestionId",
  "wordMeaningId",
  "numberInWordsId",
  "juktobornoId",
  "ekKothayProkashId",
  "makeSentencesId",
  "oppositeWordId",
  "genderChangeId",
  "synonymId",
  "verbTenseId",
  "formFillupId",
  "shuddhoAshuddhoId",
  "danBamMilkoronId",
  "mathQuestionId",
  "grammarQuestionId",
  "rearrangeId",
  "seenComprehensionId",
  "unseenComprehensionId",
  "poemQuestionId",
  "storyQuestionId",
  "storyId",
  "dialogueId",
] as const

function pickQuestionForeignKeys(q: Record<string, any>): Record<string, any> {
  const fkData: Record<string, any> = {}
  for (const key of QUESTION_BANK_FK_FIELDS) {
    fkData[key] = q[key] ?? null
  }
  return fkData
}

function remapSettingsIds(
  rawSettings: Record<string, any>,
  idMap: Map<string, string>
): Record<string, any> {
  const sortedEntries = Array.from(idMap.entries()).sort(
    (a, b) => b[0].length - a[0].length
  )

  const remapKey = (key: string): string => {
    let currentKey = key
    for (const [oldId, newId] of sortedEntries) {
      if (currentKey.includes(oldId)) {
        currentKey = currentKey.replaceAll(oldId, newId)
      }
    }
    return currentKey
  }

  const remapRecordKeys = (obj: any) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj
    const next: Record<string, any> = {}
    for (const [k, v] of Object.entries(obj)) {
      next[remapKey(k)] = v
    }
    return next
  }

  const remapIdArray = (arr: any) =>
    Array.isArray(arr) ? arr.map((id) => idMap.get(id) || id) : arr

  const result = { ...rawSettings }
  if (result.blockBreaks) result.blockBreaks = remapRecordKeys(result.blockBreaks)
  if (result.mcqOptionLayouts) result.mcqOptionLayouts = remapRecordKeys(result.mcqOptionLayouts)
  if (result.mcqStatementLayouts) result.mcqStatementLayouts = remapRecordKeys(result.mcqStatementLayouts)
  if (result.itemStyles) result.itemStyles = remapRecordKeys(result.itemStyles)
  if (result.itemTexts) result.itemTexts = remapRecordKeys(result.itemTexts)
  if (result.dismissedSectionIds) {
    result.dismissedSectionIds = remapIdArray(result.dismissedSectionIds)
  }
  if (result.dismissedSubSectionIds) {
    result.dismissedSubSectionIds = remapIdArray(result.dismissedSubSectionIds)
  }
  if (result.hiddenSectionTitleIds) {
    result.hiddenSectionTitleIds = remapIdArray(result.hiddenSectionTitleIds)
  }
  if (result.hiddenSectionInstructionIds) {
    result.hiddenSectionInstructionIds = remapIdArray(result.hiddenSectionInstructionIds)
  }
  if (Array.isArray(result.blocks)) {
    result.blocks = result.blocks.map((b: any) => {
      if (!b || typeof b !== "object") return b
      const nextB = { ...b, id: remapKey(b.id) }
      if (nextB.data && typeof nextB.data === "object") {
        nextB.data = { ...nextB.data }
        if (nextB.data.id && idMap.has(nextB.data.id)) {
          nextB.data.id = idMap.get(nextB.data.id)
        }
        if (nextB.data.item && typeof nextB.data.item === "object") {
          nextB.data.item = {
            ...nextB.data.item,
            id: idMap.get(nextB.data.item.id) || nextB.data.item.id,
            distributionId: idMap.get(nextB.data.item.distributionId) || nextB.data.item.distributionId,
          }
        }
      }
      return nextB
    })
  }
  return result
}

async function cloneQuestionPaper(
  tenantDb: TenantPrismaClient,
  sourceId: string,
  options: {
    buildTitle: (sourceTitle: string) => string
    examName?: string
    description?: string | null
    settingsOverrides?: Record<string, any>
    historyChanges: Record<string, any>
    isTemplate?: boolean
    status?: string
    includeQuestions?: boolean
    stripSubject?: boolean
    targetSubjectId?: string | null
    targetSubjectName?: string | null
  },
  actorId?: string
) {
  const source = await tenantDb.questionPaper.findUnique({
    where: { id: sourceId },
    include: {
      subjects: {
        orderBy: { orderIndex: "asc" },
        include: {
          distributions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      sections: {
        orderBy: { orderIndex: "asc" },
        include: {
          subSections: {
            orderBy: { orderIndex: "asc" },
            include: {
              distributions: true,
            },
          },
        },
      },
      questions: {
        where: { parentQuestionId: null },
        orderBy: { orderIndex: "asc" },
        include: {
          alternatives: {
            orderBy: { orOrder: "asc" },
          },
        },
      },
    },
  })

  if (!source || source.deletedAt) {
    throw notFound("QuestionPaper")
  }

  const shouldIncludeQuestions = options.includeQuestions ?? true

  const baseSettings: Record<string, any> = {
    ...((source.settings as Record<string, any>) || {}),
    ...(options.settingsOverrides || {}),
  }

  if (!shouldIncludeQuestions) {
    delete baseSettings.items
    delete baseSettings.itemStyles
    delete baseSettings.itemPositions
  }

  if (options.targetSubjectName) {
    baseSettings.subjectName = options.targetSubjectName
  } else if (options.stripSubject) {
    delete baseSettings.subjectName
  }

  const cloned = await tenantDb.questionPaper.create({
    data: {
      title: options.buildTitle(source.title),
      examName: options.examName ?? source.examName,
      description: options.description !== undefined ? options.description : source.description,
      classId: source.classId,
      className: source.className,
      settings: baseSettings,
      instructions: source.instructions ?? [],
      isTemplate: options.isTemplate ?? false,
      status: options.status ?? (options.isTemplate ? "Draft" : source.status),
      publishedAt: source.status === "Published" ? (source.publishedAt ?? new Date()) : null,
      publishedBy: source.status === "Published" ? (source.publishedBy ?? actorId) : null,
      total: source.total,
      timeInMinutes: source.timeInMinutes,
      createdBy: actorId,
    },
  })

  const remappedIds = new Map<string, string>()
  const sectionIdMap = new Map<string, string>()
  const subSectionIdMap = new Map<string, string>()
  const subjectIdMap = new Map<string, string>()

  for (const section of source.sections) {
    const newSection = await tenantDb.questionPaperSection.create({
      data: {
        questionPaperId: cloned.id,
        title: section.title,
        titleBn: section.titleBn,
        instructions: section.instructions,
        questionsToAttempt: section.questionsToAttempt,
        orderIndex: section.orderIndex,
      },
    })
    sectionIdMap.set(section.id, newSection.id)
    remappedIds.set(section.id, newSection.id)

    for (const sub of section.subSections) {
      const newSub = await tenantDb.questionPaperSubSection.create({
        data: {
          sectionId: newSection.id,
          title: sub.title,
          titleBn: sub.titleBn,
          instructions: sub.instructions,
          questionsToAttempt: sub.questionsToAttempt,
          orderIndex: sub.orderIndex,
        },
      })
      subSectionIdMap.set(sub.id, newSub.id)
      remappedIds.set(sub.id, newSub.id)
    }
  }

  const distIdMap = new Map<string, string>()
  for (const subject of source.subjects) {
    let effectiveSubjectId = subject.subjectId
    let effectiveSubjectName = subject.subjectName

    if (options.targetSubjectId) {
      effectiveSubjectId = options.targetSubjectId
      effectiveSubjectName = options.targetSubjectName || subject.subjectName
    } else if (options.stripSubject) {
      effectiveSubjectId = "generic"
      effectiveSubjectName = "সাধারণ / বিষয় ছাড়া"
    }

    const newSubject = await tenantDb.questionPaperSubject.create({
      data: {
        questionPaperId: cloned.id,
        subjectId: effectiveSubjectId,
        subjectName: effectiveSubjectName,
        subjectTotal: subject.subjectTotal,
        orderIndex: subject.orderIndex,
      },
    })
    subjectIdMap.set(subject.id, newSubject.id)
    remappedIds.set(subject.id, newSubject.id)

    for (const dist of subject.distributions) {
      const newDist = await tenantDb.questionPaperSubjectMarkDistribution.create({
        data: {
          paperSubjectId: newSubject.id,
          sectionId: dist.sectionId ? (sectionIdMap.get(dist.sectionId) ?? null) : null,
          questionTypeId: dist.questionTypeId,
          questionTypeName: dist.questionTypeName,
          questionTypeNameBn: (dist as any).questionTypeNameBn ?? null,
          questionTypeLabel: (dist as any).questionTypeLabel ?? null,
          marksPerQuestion: dist.marksPerQuestion,
          markDistribution: (dist.markDistribution as any) ?? undefined,
          renderMethod: dist.renderMethod ?? 1,
          selectionMode: (dist as any).selectionMode ?? null,
          showSectionInstruction: (dist as any).showSectionInstruction ?? true,
          questionCount: dist.questionCount,
          totalMarks: dist.totalMarks,
          questionsToAttempt: dist.questionsToAttempt,
          orderIndex: dist.orderIndex,
        },
      })
      distIdMap.set(dist.id, newDist.id)
      remappedIds.set(dist.id, newDist.id)
    }
  }

  for (const section of source.sections) {
    for (const sub of section.subSections) {
      const newSubId = subSectionIdMap.get(sub.id)
      if (!newSubId) continue
      for (const link of sub.distributions) {
        const newDistId = distIdMap.get(link.distributionId)
        if (!newDistId) continue
        await tenantDb.questionPaperSubSectionDistribution.create({
          data: {
            subSectionId: newSubId,
            distributionId: newDistId,
          },
        })
      }
    }
  }

  if (shouldIncludeQuestions) {
  for (const question of source.questions) {
    const newDistId = distIdMap.get(question.distributionId)
    if (!newDistId) continue

    const newSectionId = question.sectionId ? (sectionIdMap.get(question.sectionId) ?? null) : null
    const newSubSectionId = question.subSectionId ? (subSectionIdMap.get(question.subSectionId) ?? null) : null

    const createdPrimary = await tenantDb.questionPaperQuestion.create({
      data: {
        questionPaperId: cloned.id,
        ...pickQuestionForeignKeys(question),
        selectedSubQuestionIds: question.selectedSubQuestionIds || [],
        distributionId: newDistId,
        sectionId: newSectionId,
        subSectionId: newSubSectionId,
        orderIndex: question.orderIndex,
        assignedMarks: question.assignedMarks,
        overrides: question.overrides ?? {},
        contentSnapshot: question.contentSnapshot as any,
      },
    })
    remappedIds.set(question.id, createdPrimary.id)

    if (question.alternatives && question.alternatives.length > 0) {
      for (const alt of question.alternatives) {
        const altDistId = distIdMap.get(alt.distributionId) || newDistId
        const altSectionId = alt.sectionId ? (sectionIdMap.get(alt.sectionId) ?? newSectionId) : newSectionId
        const altSubSectionId = alt.subSectionId ? (subSectionIdMap.get(alt.subSectionId) ?? newSubSectionId) : newSubSectionId

        const createdAlt = await tenantDb.questionPaperQuestion.create({
          data: {
            questionPaperId: cloned.id,
            parentQuestionId: createdPrimary.id,
            ...pickQuestionForeignKeys(alt),
            selectedSubQuestionIds: alt.selectedSubQuestionIds || [],
            distributionId: altDistId,
            sectionId: altSectionId,
            subSectionId: altSubSectionId,
            orderIndex: alt.orderIndex,
            assignedMarks: alt.assignedMarks,
            orLabel: alt.orLabel || "অথবা",
            orOrder: alt.orOrder,
            overrides: alt.overrides ?? {},
            contentSnapshot: alt.contentSnapshot as any,
          },
        })
        remappedIds.set(alt.id, createdAlt.id)
      }
    }
  }
  }

  const remappedSettings = remapSettingsIds(baseSettings, remappedIds)
  if (options.targetSubjectName) {
    remappedSettings.subjectName = options.targetSubjectName
  } else if (options.stripSubject) {
    delete remappedSettings.subjectName
  }
  if (!shouldIncludeQuestions) {
    delete remappedSettings.items
    delete remappedSettings.itemStyles
    delete remappedSettings.itemPositions
  }
  const finalPaper = await tenantDb.questionPaper.update({
    where: { id: cloned.id },
    data: { settings: remappedSettings },
  })

  await logHistory(tenantDb, {
    questionPaperId: cloned.id,
    action: "CREATED",
    actorId,
    changes: options.historyChanges,
  })

  return finalPaper
}

export async function duplicateQuestionPaper(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: DuplicateQuestionPaperInput,
  actorId?: string
) {
  return cloneQuestionPaper(
    tenantDb,
    input.id,
    {
      buildTitle: (title) => `${title} (Copy)`,
      historyChanges: { duplicateOf: input.id },
    },
    actorId
  )
}

export async function generateAnswerQuestionPaper(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: GenerateAnswerPaperInput,
  actorId?: string
) {
  return cloneQuestionPaper(
    tenantDb,
    input.id,
    {
      buildTitle: (title) =>
        title.endsWith("(উত্তরপত্র)") ? title : `${title} (উত্তরপত্র)`,
      settingsOverrides: { isAnswerMode: true },
      historyChanges: { answerPaperOf: input.id },
    },
    actorId
  )
}

export async function getQuestionPaperHistory(
  tenantDb: TenantPrismaClient,
  input: GetQuestionPaperInput
) {
  return tenantDb.questionPaperHistory.findMany({
    where: { questionPaperId: input.id },
    orderBy: { createdAt: "desc" },
  })
}

async function canTenantHideFooterBranding(
  db: PrismaClient,
  tenantId?: string | null
): Promise<boolean> {
  if (!tenantId) return false
  const subscription = await db.subscription.findUnique({
    where: { tenantId },
    select: {
      status: true,
      plan: {
        select: {
          name: true,
          features: true,
        },
      },
    },
  })
  return canTenantRemoveFooterBranding(subscription)
}

export async function updateQuestionPaperSettings(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: UpdateQuestionPaperSettingsInput,
  tenantId?: string | null,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")

  const nextSettings: Record<string, any> = { ...((input.settings as Record<string, any>) || {}) }
  if (nextSettings.showAppBranding === false) {
    const allowed = await canTenantHideFooterBranding(db, tenantId)
    if (!allowed) {
      nextSettings.showAppBranding = true
    }
  }

  const updated = await tenantDb.questionPaper.update({
    where: { id: input.id },
    data: {
      settings: nextSettings,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.id,
    action: "SETTINGS_UPDATED",
    actorId,
    changes: { settings: nextSettings },
  })

  return updated
}

export async function patchQuestionPaperSettings(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: PatchQuestionPaperSettingsInput,
  tenantId?: string | null,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")

  const currentSettings = ((paper.settings as any) || {}) as Record<string, any>

  // Handle mutual exclusivity rules identical to use-builder-store
  const patchData: Record<string, any> = { ...input.patch }
  if (patchData.duplicateSinglePage) {
    patchData.bookFoldLayout = false
    patchData.twoPagesPerSheet = false
  } else if (patchData.bookFoldLayout) {
    patchData.duplicateSinglePage = false
    patchData.twoPagesPerSheet = false
  }

  // Deep merge nested objects
  const mergedSettings: Record<string, any> = {
    ...currentSettings,
    ...patchData,
  }

  if (mergedSettings.showAppBranding === false) {
    const allowed = await canTenantHideFooterBranding(db, tenantId)
    if (!allowed) {
      mergedSettings.showAppBranding = true
      if (patchData.showAppBranding === false) {
        patchData.showAppBranding = true
      }
    }
  }

  if (patchData.margins) {
    mergedSettings.margins = {
      ...(currentSettings.margins || { top: 20, bottom: 20, left: 20, right: 20 }),
      ...patchData.margins,
    }
  }

  if (patchData.omrSettings) {
    mergedSettings.omrSettings = {
      ...(currentSettings.omrSettings || { columns: 4, includeRollNumber: true, includeSetCode: false }),
      ...patchData.omrSettings,
    }
  }

  const updated = await tenantDb.questionPaper.update({
    where: { id: input.id },
    data: {
      settings: mergedSettings,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.id,
    action: "SETTINGS_UPDATED",
    actorId,
    changes: { patch: patchData, settings: mergedSettings },
  })

  return {
    paper: updated,
    patch: patchData,
  }
}


export async function saveAsTemplate(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: SaveAsTemplateInput,
  actorId?: string
) {
  return cloneQuestionPaper(
    tenantDb,
    input.paperId,
    {
      buildTitle: () => input.templateTitle.trim(),
      description: input.description?.trim() || null,
      historyChanges: { templateOf: input.paperId },
      isTemplate: true,
      status: "Draft",
      includeQuestions: false,
      stripSubject: input.stripSubject,
    },
    actorId
  )
}

export async function createFromTemplate(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: CreateFromTemplateInput,
  actorId?: string
) {
  const source = await tenantDb.questionPaper.findUnique({
    where: { id: input.templateId },
    select: { title: true, examName: true },
  })

  return cloneQuestionPaper(
    tenantDb,
    input.templateId,
    {
      buildTitle: (templateTitle) => input.title?.trim() || `${templateTitle} (কপি)`,
      examName: input.examName?.trim() || source?.examName || "পরীক্ষা",
      historyChanges: { createdFromTemplate: input.templateId },
      isTemplate: false,
      status: "Draft",
      includeQuestions: false,
      targetSubjectId: input.targetSubjectId,
      targetSubjectName: input.targetSubjectName,
    },
    actorId
  )
}

export async function listTemplates(
  tenantDb: TenantPrismaClient,
  input: ListTemplatesInput
) {
  const where: any = {
    deletedAt: null,
    isTemplate: true,
  }

  if (input.classId && input.classId !== "All") {
    where.classId = input.classId
  }

  if (input.search && input.search.trim() !== "") {
    where.OR = [
      { title: { contains: input.search.trim(), mode: "insensitive" } },
      { description: { contains: input.search.trim(), mode: "insensitive" } },
    ]
  }

  const templates = await tenantDb.questionPaper.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      subjects: {
        orderBy: { orderIndex: "asc" },
        include: {
          distributions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      sections: {
        orderBy: { orderIndex: "asc" },
        include: {
          subSections: true,
        },
      },
      _count: {
        select: {
          questions: true,
        },
      },
    },
  })

  return { templates }
}
export async function getQuestionPaperCostBreakdown(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: GetQuestionPaperCostBreakdownInput,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.id },
    include: {
      subjects: {
        orderBy: { orderIndex: "asc" },
        include: {
          distributions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      questions: {
        where: { parentQuestionId: null },
        select: {
          id: true,
          distributionId: true,
        },
      },
    },
  })

  if (!paper || paper.deletedAt) {
    throw notFound("QuestionPaper")
  }

  // 1. Get Tenant Wallet Balance
  let creditBalance = 0
  if (tenantId) {
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      select: { creditBalance: true },
    })
    creditBalance = tenant?.creditBalance ?? 0
  }

  // 2. Resolve question type credit costs
  const dists = paper.subjects.flatMap((s) =>
    s.distributions.map((d) => ({
      ...d,
      subjectName: s.subjectName,
    }))
  )

  const uniqueTypeIds = Array.from(
    new Set(dists.map((d) => d.questionTypeId).filter(Boolean))
  )
  const qTypes = await db.questionType.findMany({
    where: { id: { in: uniqueTypeIds } },
    select: { id: true, nameEn: true, nameBn: true, creditCost: true },
  })

  const typeCostMap = new Map<string, number>()
  const typeNameMap = new Map<string, { nameEn: string; nameBn: string }>()
  for (const qt of qTypes) {
    typeCostMap.set(qt.id, (qt as any).creditCost ?? 1)
    typeNameMap.set(qt.id, { nameEn: qt.nameEn, nameBn: qt.nameBn })
  }

  // 3. Distribution breakdown calculation
  let totalEstimatedCredits = 0
  let netCreditsSpent = 0
  let totalTargetQuestions = 0

  const distributionBreakdown = dists.map((d) => {
    const unitCreditCost = typeCostMap.get(d.questionTypeId) ?? 1
    const targetCount = d.questionCount || 0
    const addedCount = paper.questions.filter((q) => q.distributionId === d.id).length
    const estimatedCredits = targetCount * unitCreditCost
    const spentCredits = addedCount * unitCreditCost
    const isFilled = targetCount > 0 ? addedCount >= targetCount : true

    totalEstimatedCredits += estimatedCredits
    netCreditsSpent += spentCredits
    totalTargetQuestions += targetCount

    const typeNames = typeNameMap.get(d.questionTypeId)

    return {
      distributionId: d.id,
      subjectName: d.subjectName,
      questionTypeId: d.questionTypeId,
      questionTypeName: typeNames?.nameEn || d.questionTypeName,
      questionTypeNameBn: typeNames?.nameBn || d.questionTypeNameBn || d.questionTypeName,
      questionTypeLabel: d.questionTypeLabel ?? undefined,
      unitCreditCost,
      targetCount,
      addedCount,
      estimatedCredits,
      spentCredits,
      isFilled,
    }
  })

  const remainingCreditsNeeded = Math.max(0, totalEstimatedCredits - netCreditsSpent)
  const hasSufficientBalance = creditBalance >= remainingCreditsNeeded

  // 4. Fetch Question Paper Credit Transactions from Ledger
  let paperTransactions: Array<{
    id: string
    type: string
    amount: number
    balance: number
    description: string
    createdAt: Date
  }> = []

  let totalChargedCredits = 0
  let totalRefundedCredits = 0

  if (tenantId) {
    const allTenantTransactions = await db.creditTransaction.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 100,
    })

    const filtered = allTenantTransactions.filter((tx) => {
      const meta = (tx.metadata ?? {}) as any
      if (meta?.questionPaperId === input.id) return true
      if (typeof tx.description === "string" && tx.description.includes(input.id)) return true
      return false
    })

    paperTransactions = filtered.map((tx) => ({
      id: tx.id,
      type: tx.type,
      amount: tx.amount,
      balance: tx.balance,
      description: tx.description,
      createdAt: tx.createdAt,
    }))

    for (const tx of paperTransactions) {
      if (tx.type === "USAGE") totalChargedCredits += Math.abs(tx.amount)
      if (tx.type === "REFUND") totalRefundedCredits += tx.amount
    }
  }

  if (paperTransactions.length === 0) {
    totalChargedCredits = netCreditsSpent
    totalRefundedCredits = 0
  }

  return {
    paper: {
      id: paper.id,
      title: paper.title,
      examName: paper.examName,
      className: paper.className,
      status: paper.status,
      totalMarks: paper.total,
      timeInMinutes: paper.timeInMinutes,
    },
    wallet: {
      creditBalance,
      hasSufficientBalance,
    },
    summary: {
      totalEstimatedCredits,
      totalChargedCredits,
      totalRefundedCredits,
      netCreditsSpent,
      remainingCreditsNeeded,
      totalTargetQuestions,
      totalAddedQuestions: paper.questions.length,
    },
    distributionBreakdown,
    transactions: paperTransactions,
  }
}
