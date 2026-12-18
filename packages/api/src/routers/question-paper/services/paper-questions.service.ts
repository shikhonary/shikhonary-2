import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { notFound, badRequest } from "../../../utils/errors"
import { isSingleQuestionType } from "@workspace/utils"
import type {
  AddQuestionPaperQuestionInput,
  RemoveQuestionPaperQuestionInput,
  ReorderQuestionPaperQuestionsInput,
  BulkAssignQuestionsInput,
  BulkRemoveQuestionsInput,
  UpdateQuestionPaperQuestionInput,
  QuickCreateQuestionInput,
} from "../question-paper.schema"
import { logHistory } from "./helpers/history-logger"
import {
  chargeTenantCredits,
  refundTenantCredits,
  getQuestionTypeCreditCost,
  getQuestionTypesCreditCosts,
} from "./helpers/credit-charge"

export async function addQuestionPaperQuestion(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: AddQuestionPaperQuestionInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
  }

  const idsSet = [
    input.mcqId,
    input.cqId,
    input.shortAnswerId,
    input.csId,
    input.pbqId,
    input.paragraphId,
    input.thoughtExpansionId,
    input.letterId,
    input.applicationId,
    input.emailId,
    input.summaryId,
    input.essenceId,
    input.poemEssenceId,
    input.proseEssenceId,
    input.poemId,
    input.essayId,
    input.newsReportId,
    input.partsOfSpeechId,
    input.rightFormOfVerbId,
    input.changingSentenceId,
    input.tagQuestionId,
    input.suffixPrefixId,
    input.appropriatePrepositionId,
    input.connectorId,
    input.fillInTheBlanksWithCluesId,
    input.fillInTheBlanksWithoutCluesId,
    input.substitutionTableId,
    input.punctuationId,
    input.shortCompositionId,
    input.descriptiveQuestionId,
    input.shortQuestionId,
    input.makeQuestionId,
    input.wordMeaningId,
    input.numberInWordsId,
    input.makeSentencesId,
    input.oppositeWordId,
    input.genderChangeId,
    input.juktobornoId,
    input.ekKothayProkashId,
    input.synonymId,
    input.sadhuToCholitoId,
    input.podNirnoyId,
    input.verbTenseId,
    input.formFillupId,
    input.shuddhoAshuddhoId,
    input.danBamMilkoronId,
    input.mathQuestionId,
    input.grammarQuestionId,
    input.rearrangeId,
    input.seenComprehensionId,
    input.unseenComprehensionId,
    input.poemQuestionId,
    input.storyQuestionId,
    input.storyId,
    input.dialogueId,
  ].filter(Boolean)

  if (idsSet.length !== 1) {
    throw new Error("Exactly one question type ID must be specified")
  }

  let contentSnapshot: any = null
  let questionLabel = ""
  let resolvedQuestionTypeId: string | null = null

  if (input.mcqId) {
    const item = await db.mcq.findUnique({ where: { id: input.mcqId } })
    if (!item) throw notFound("Mcq")
    resolvedQuestionTypeId = item.questionTypeId ?? null
    questionLabel = "MCQ: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.cqId) {
    const item = await db.cq.findUnique({ where: { id: input.cqId } })
    if (!item) throw notFound("Cq")
    resolvedQuestionTypeId = item.questionTypeId ?? null
    questionLabel = "CQ: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.shortAnswerId) {
    const item = await db.shortAnswer.findUnique({ where: { id: input.shortAnswerId } })
    if (!item) throw notFound("ShortAnswer")
    resolvedQuestionTypeId = item.questionTypeId ?? null
    questionLabel = "ShortAnswer: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.csId) {
    const item = await (db as any).cS.findUnique({ where: { id: input.csId } })
    if (!item) throw notFound("CS")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "CS: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.pbqId) {
    const item = await db.pBQ.findUnique({ where: { id: input.pbqId } })
    if (!item) throw notFound("PBQ")
    resolvedQuestionTypeId = item.questionTypeId ?? null
    questionLabel = "PBQ: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.paragraphId) {
    const item = await db.paragraph.findUnique({ where: { id: input.paragraphId } })
    if (!item) throw notFound("Paragraph")
    resolvedQuestionTypeId = item.questionTypeId ?? null
    questionLabel = "Paragraph: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.thoughtExpansionId) {
    const item = await (db as any).thoughtExpansion.findUnique({ where: { id: input.thoughtExpansionId } })
    if (!item) throw notFound("ThoughtExpansion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ThoughtExpansion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.letterId) {
    const item = await (db as any).letter.findUnique({ where: { id: input.letterId } })
    if (!item) throw notFound("Letter")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Letter: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.applicationId) {
    const item = await (db as any).application.findUnique({ where: { id: input.applicationId } })
    if (!item) throw notFound("Application")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Application: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.summaryId) {
    const item = await (db as any).summary.findUnique({ where: { id: input.summaryId } })
    if (!item) throw notFound("Summary")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Summary: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.essenceId) {
    const item = await (db as any).essence.findUnique({ where: { id: input.essenceId } })
    if (!item) throw notFound("Essence")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Essence: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.poemEssenceId) {
    const item = await (db as any).poemEssence.findUnique({ where: { id: input.poemEssenceId } })
    if (!item) throw notFound("PoemEssence")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "PoemEssence: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.proseEssenceId) {
    const item = await (db as any).proseEssence.findUnique({ where: { id: input.proseEssenceId } })
    if (!item) throw notFound("ProseEssence")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ProseEssence: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.poemId) {
    const item = await (db as any).poem.findUnique({ where: { id: input.poemId } })
    if (!item) throw notFound("Poem")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Poem: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.essayId) {
    const item = await (db as any).essay.findUnique({ where: { id: input.essayId } })
    if (!item) throw notFound("Essay")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Essay: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.newsReportId) {
    const item = await (db as any).newsReport.findUnique({ where: { id: input.newsReportId } })
    if (!item) throw notFound("NewsReport")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "NewsReport: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.partsOfSpeechId) {
    const item = await db.partsOfSpeech.findUnique({ where: { id: input.partsOfSpeechId } })
    if (!item) throw notFound("PartsOfSpeech")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "PartsOfSpeech: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.rightFormOfVerbId) {
    const item = await (db as any).rightFormOfVerb.findUnique({ where: { id: input.rightFormOfVerbId } })
    if (!item) throw notFound("RightFormOfVerb")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "RightFormOfVerb: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.changingSentenceId) {
    const item = await (db as any).changingSentence.findUnique({ where: { id: input.changingSentenceId } })
    if (!item) throw notFound("ChangingSentence")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ChangingSentence: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.tagQuestionId) {
    const item = await (db as any).tagQuestion.findUnique({ where: { id: input.tagQuestionId } })
    if (!item) throw notFound("TagQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "TagQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.suffixPrefixId) {
    const item = await (db as any).suffixPrefix.findUnique({ where: { id: input.suffixPrefixId } })
    if (!item) throw notFound("SuffixPrefix")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "SuffixPrefix: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.appropriatePrepositionId) {
    const item = await (db as any).appropriatePreposition.findUnique({ where: { id: input.appropriatePrepositionId } })
    if (!item) throw notFound("AppropriatePreposition")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "AppropriatePreposition: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.connectorId) {
    const item = await (db as any).connector.findUnique({ where: { id: input.connectorId } })
    if (!item) throw notFound("Connector")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Connector: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.emailId) {
    const item = await (db as any).email.findUnique({ where: { id: input.emailId } })
    if (!item) throw notFound("Email")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Email: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.fillInTheBlanksWithCluesId) {
    const item = await db.fillInTheBlanksWithClues.findUnique({ where: { id: input.fillInTheBlanksWithCluesId } })
    if (!item) throw notFound("FillInTheBlanksWithClues")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "FillInTheBlanksWithClues: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.fillInTheBlanksWithoutCluesId) {
    const item = await db.fillInTheBlanksWithoutClues.findUnique({ where: { id: input.fillInTheBlanksWithoutCluesId } })
    if (!item) throw notFound("FillInTheBlanksWithoutClues")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "FillInTheBlanksWithoutClues: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.substitutionTableId) {
    const item = await db.substitutionTable.findUnique({ where: { id: input.substitutionTableId } })
    if (!item) throw notFound("SubstitutionTable")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "SubstitutionTable: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.punctuationId) {
    const item = await (db as any).punctuation.findUnique({ where: { id: input.punctuationId } })
    if (!item) throw notFound("Punctuation")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Punctuation: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.shortCompositionId) {
    const item = await (db as any).shortComposition.findUnique({ where: { id: input.shortCompositionId } })
    if (!item) throw notFound("ShortComposition")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ShortComposition: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.descriptiveQuestionId) {
    const item = await (db as any).descriptiveQuestion.findUnique({ where: { id: input.descriptiveQuestionId } })
    if (!item) throw notFound("DescriptiveQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "DescriptiveQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.shortQuestionId) {
    const item = await (db as any).shortQuestion.findUnique({ where: { id: input.shortQuestionId } })
    if (!item) throw notFound("ShortQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ShortQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.makeQuestionId) {
    const item = await (db as any).makeQuestion.findUnique({ where: { id: input.makeQuestionId } })
    if (!item) throw notFound("MakeQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "MakeQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.wordMeaningId) {
    const item = await (db as any).wordMeaning.findUnique({ where: { id: input.wordMeaningId } })
    if (!item) throw notFound("WordMeaning")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "WordMeaning: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.numberInWordsId) {
    const item = await (db as any).numberInWords.findUnique({ where: { id: input.numberInWordsId } })
    if (!item) throw notFound("NumberInWords")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "NumberInWords: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.juktobornoId) {
    const item = await (db as any).juktoborno.findUnique({ where: { id: input.juktobornoId } })
    if (!item) throw notFound("Juktoborno")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Juktoborno: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.ekKothayProkashId) {
    const item = await (db as any).ekKothayProkash.findUnique({ where: { id: input.ekKothayProkashId } })
    if (!item) throw notFound("EkKothayProkash")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "EkKothayProkash: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.makeSentencesId) {
    const item = await (db as any).makeSentences.findUnique({ where: { id: input.makeSentencesId } })
    if (!item) throw notFound("MakeSentences")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "MakeSentences: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.oppositeWordId) {
    const item = await (db as any).oppositeWord.findUnique({ where: { id: input.oppositeWordId } })
    if (!item) throw notFound("OppositeWord")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "OppositeWord: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.genderChangeId) {
    const item = await (db as any).genderChange.findUnique({ where: { id: input.genderChangeId } })
    if (!item) throw notFound("GenderChange")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "GenderChange: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.synonymId) {
    const item = await (db as any).synonym.findUnique({ where: { id: input.synonymId } })
    if (!item) throw notFound("Synonym")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Synonym: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.sadhuToCholitoId) {
    const item = await (db as any).sadhuToCholito.findUnique({ where: { id: input.sadhuToCholitoId } })
    if (!item) throw notFound("SadhuToCholito")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "SadhuToCholito: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.podNirnoyId) {
    const item = await (db as any).podNirnoy.findUnique({ where: { id: input.podNirnoyId } })
    if (!item) throw notFound("PodNirnoy")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "PodNirnoy: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.verbTenseId) {
    const item = await (db as any).verbTense.findUnique({ where: { id: input.verbTenseId } })
    if (!item) throw notFound("VerbTense")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "VerbTense: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.formFillupId) {
    const item = await (db as any).formFillup.findUnique({ where: { id: input.formFillupId } })
    if (!item) throw notFound("FormFillup")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "FormFillup: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.shuddhoAshuddhoId) {
    const item = await (db as any).shuddhoAshuddho.findUnique({ where: { id: input.shuddhoAshuddhoId } })
    if (!item) throw notFound("ShuddhoAshuddho")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "ShuddhoAshuddho: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.danBamMilkoronId) {
    const item = await (db as any).danBamMilkoron.findUnique({ where: { id: input.danBamMilkoronId } })
    if (!item) throw notFound("DanBamMilkoron")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "DanBamMilkoron: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.mathQuestionId) {
    const item = await (db as any).mathQuestion.findUnique({ where: { id: input.mathQuestionId } })
    if (!item) throw notFound("MathQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "MathQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.grammarQuestionId) {
    const item = await (db as any).grammarQuestion.findUnique({ where: { id: input.grammarQuestionId } })
    if (!item) throw notFound("GrammarQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "GrammarQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.rearrangeId) {
    const item = await (db as any).rearrange.findUnique({ where: { id: input.rearrangeId } })
    if (!item) throw notFound("Rearrange")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Rearrange: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.seenComprehensionId) {
    const item = await (db as any).seenComprehension.findUnique({
      where: { id: input.seenComprehensionId },
      include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
    })
    if (!item) throw notFound("SeenComprehension")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "SeenComprehension: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.unseenComprehensionId) {
    const item = await (db as any).unseenComprehension.findUnique({
      where: { id: input.unseenComprehensionId },
      include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
    })
    if (!item) throw notFound("UnseenComprehension")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "UnseenComprehension: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.poemQuestionId) {
    const item = await (db as any).poemQuestion.findUnique({ where: { id: input.poemQuestionId } })
    if (!item) throw notFound("PoemQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "PoemQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.storyQuestionId) {
    const item = await (db as any).storyQuestion.findUnique({ where: { id: input.storyQuestionId } })
    if (!item) throw notFound("StoryQuestion")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "StoryQuestion: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.storyId) {
    const item = await (db as any).story.findUnique({ where: { id: input.storyId } })
    if (!item) throw notFound("Story")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Story: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  } else if (input.dialogueId) {
    const item = await (db as any).dialogue.findUnique({ where: { id: input.dialogueId } })
    if (!item) throw notFound("Dialogue")
    resolvedQuestionTypeId = (item as any).questionTypeId ?? null
    questionLabel = "Dialogue: " + item.id
    if (paper.status === "Published") contentSnapshot = JSON.parse(JSON.stringify(item))
  }

  const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
    where: { id: input.distributionId },
  })

  // Determine credit cost and charge tenant if tenantId is provided
  const finalQuestionTypeId = resolvedQuestionTypeId ?? dist?.questionTypeId ?? null
  const creditCost = await getQuestionTypeCreditCost(db, finalQuestionTypeId)

  if (tenantId && creditCost > 0) {
    await chargeTenantCredits(db, {
      tenantId,
      amount: creditCost,
      description: `Question added to paper (${paper.title}): ${questionLabel}`,
      metadata: {
        questionPaperId: input.questionPaperId,
        questionLabel,
        questionTypeId: finalQuestionTypeId,
        creditCost,
      },
    })
  }

  const finalSectionId = input.sectionId ?? dist?.sectionId ?? null
  const finalSubSectionId = input.subSectionId ?? null

  const paperQuestion = await tenantDb.questionPaperQuestion.create({
    data: {
      questionPaperId: input.questionPaperId,
      mcqId: input.mcqId,
      cqId: input.cqId,
      shortAnswerId: input.shortAnswerId,
      csId: input.csId,
      pbqId: input.pbqId,
      paragraphId: input.paragraphId,
      thoughtExpansionId: input.thoughtExpansionId,
      letterId: input.letterId,
      applicationId: input.applicationId,
      emailId: input.emailId,
      summaryId: input.summaryId,
      essenceId: input.essenceId,
      poemEssenceId: input.poemEssenceId,
      proseEssenceId: input.proseEssenceId,
      poemId: input.poemId,
      essayId: input.essayId,
      newsReportId: input.newsReportId,
      partsOfSpeechId: input.partsOfSpeechId,
      rightFormOfVerbId: input.rightFormOfVerbId,
      changingSentenceId: input.changingSentenceId,
      tagQuestionId: input.tagQuestionId,
      suffixPrefixId: input.suffixPrefixId,
      appropriatePrepositionId: input.appropriatePrepositionId,
      connectorId: input.connectorId,
      fillInTheBlanksWithCluesId: input.fillInTheBlanksWithCluesId,
      fillInTheBlanksWithoutCluesId: input.fillInTheBlanksWithoutCluesId,
      substitutionTableId: input.substitutionTableId,
      punctuationId: input.punctuationId,
      shortCompositionId: input.shortCompositionId,
      descriptiveQuestionId: input.descriptiveQuestionId,
      shortQuestionId: input.shortQuestionId,
      makeQuestionId: input.makeQuestionId,
      wordMeaningId: input.wordMeaningId,
      numberInWordsId: input.numberInWordsId,
      juktobornoId: input.juktobornoId,
      ekKothayProkashId: input.ekKothayProkashId,
      makeSentencesId: input.makeSentencesId,
      oppositeWordId: input.oppositeWordId,
      genderChangeId: input.genderChangeId,
      synonymId: input.synonymId,
      sadhuToCholitoId: input.sadhuToCholitoId,
      podNirnoyId: input.podNirnoyId,
      verbTenseId: input.verbTenseId,
      formFillupId: input.formFillupId,
      shuddhoAshuddhoId: input.shuddhoAshuddhoId,
      danBamMilkoronId: input.danBamMilkoronId,
      mathQuestionId: input.mathQuestionId,
      grammarQuestionId: input.grammarQuestionId,
      rearrangeId: input.rearrangeId,
      seenComprehensionId: input.seenComprehensionId,
      unseenComprehensionId: input.unseenComprehensionId,
      poemQuestionId: input.poemQuestionId,
      storyQuestionId: input.storyQuestionId,
      storyId: input.storyId,
      dialogueId: input.dialogueId,
      selectedSubQuestionIds: input.selectedSubQuestionIds || [],
      distributionId: input.distributionId,
      sectionId: finalSectionId,
      subSectionId: finalSubSectionId,
      orderIndex: input.orderIndex,
      assignedMarks: input.assignedMarks,
      overrides: input.overrides ?? {},
      addedBy: actorId,
      contentSnapshot,
    },
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_ADDED",
    actorId,
    changes: { questionId: paperQuestion.id, label: questionLabel, distributionId: input.distributionId, creditCost },
  })

  return paperQuestion
}

export async function removeQuestionPaperQuestion(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: RemoveQuestionPaperQuestionInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
  }

  const typeFieldMap: Record<string, string> = {
    MCQ: "mcqId",
    CQ: "cqId",
    CS: "csId",
    SA: "shortAnswerId",
    PBQ: "pbqId",
    PARAGRAPH: "paragraphId",
    THOUGHT_EXPANSION: "thoughtExpansionId",
    LETTER: "letterId",
    APPLICATION: "applicationId",
    EMAIL: "emailId",
    SUMMARY: "summaryId",
    ESSENCE: "essenceId",
    POEM_ESSENCE: "poemEssenceId",
    PROSE_ESSENCE: "proseEssenceId",
    POEM: "poemId",
    ESSAY: "essayId",
    NEWS_REPORT: "newsReportId",
    PARTS_OF_SPEECH: "partsOfSpeechId",
    RIGHT_FORM_OF_VERBS: "rightFormOfVerbId",
    CHANGING_SENTENCES: "changingSentenceId",
    TAG_QUESTION: "tagQuestionId",
    SUFFIX_PREFIX: "suffixPrefixId",
    APPROPRIATE_PREPOSITION: "appropriatePrepositionId",
    CONNECTOR: "connectorId",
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
    JUKTOBORNO: "juktobornoId",
    EK_KOTHAY_PROKASH: "ekKothayProkashId",
    MAKE_SENTENCES: "makeSentencesId",
    OPPOSITE_WORD: "oppositeWordId",
    GENDER_CHANGE: "genderChangeId",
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
    SEEN_COMPREHENSION: "seenComprehensionId",
    UNSEEN_COMPREHENSION: "unseenComprehensionId",
    POEM_QUESTION: "poemQuestionId",
    STORY_QUESTION: "storyQuestionId",
    STORY: "storyId",
    DIALOGUE: "dialogueId",
  }

  const field = typeFieldMap[input.questionType]
  const where: any = {
    questionPaperId: input.questionPaperId,
    OR: [
      { id: input.questionId },
      ...(field ? [{ [field]: input.questionId }] : []),
    ],
  }

  const existing = await tenantDb.questionPaperQuestion.findFirst({ where })
  if (!existing) throw notFound("QuestionPaperQuestion")

  let refundAmount = 0
  if (tenantId) {
    const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
      where: { id: existing.distributionId },
      select: { questionTypeId: true },
    })
    refundAmount = await getQuestionTypeCreditCost(db, dist?.questionTypeId)
  }

  await tenantDb.questionPaperQuestion.delete({
    where: { id: existing.id },
  })

  if (tenantId && refundAmount > 0) {
    await refundTenantCredits(db, {
      tenantId,
      amount: refundAmount,
      description: `Refund for removed ${input.questionType} question from paper (${paper.title})`,
      metadata: {
        questionPaperId: input.questionPaperId,
        questionId: input.questionId,
        questionType: input.questionType,
        refundAmount,
      },
    })
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_REMOVED",
    actorId,
    changes: { questionId: existing.id, type: input.questionType, refundAmount },
  })

  return { success: true }
}

export async function reorderQuestionPaperQuestions(
  tenantDb: TenantPrismaClient,
  input: ReorderQuestionPaperQuestionsInput,
  actorId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
  }

  const updates = input.questionOrders.map((q) =>
    tenantDb.questionPaperQuestion.update({
      where: { id: q.id },
      data: { orderIndex: q.orderIndex },
    })
  )

  await tenantDb.$transaction(updates)

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_REORDERED",
    actorId,
    changes: { count: input.questionOrders.length },
  })

  return { success: true }
}

export async function bulkAssignQuestions(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: BulkAssignQuestionsInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
  }

  const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
    where: { id: input.distributionId },
  })
  if (!dist) throw notFound("QuestionPaperSubjectMarkDistribution")

  const finalSectionId = input.sectionId ?? dist.sectionId ?? null
  const finalSubSectionId = input.subSectionId ?? null

  const highest = await tenantDb.questionPaperQuestion.findFirst({
    where: { questionPaperId: input.questionPaperId },
    orderBy: { orderIndex: "desc" },
    select: { orderIndex: true },
  })
  let nextOrder = (highest?.orderIndex ?? -1) + 1

  const recordsToCreate: any[] = []

  if (input.mcqIds && input.mcqIds.length > 0) {
    for (const mcqId of input.mcqIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        mcqId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.cqIds && input.cqIds.length > 0) {
    for (const cqId of input.cqIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        cqId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.csIds && input.csIds.length > 0) {
    for (const csId of input.csIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        csId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.pbqIds && input.pbqIds.length > 0) {
    for (const pbqId of input.pbqIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        pbqId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.shortAnswerIds && input.shortAnswerIds.length > 0) {
    for (const shortAnswerId of input.shortAnswerIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        shortAnswerId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.paragraphIds && input.paragraphIds.length > 0) {
    for (const paragraphId of input.paragraphIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        paragraphId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.thoughtExpansionIds && input.thoughtExpansionIds.length > 0) {
    for (const thoughtExpansionId of input.thoughtExpansionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        thoughtExpansionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.letterIds && input.letterIds.length > 0) {
    for (const letterId of input.letterIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        letterId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.applicationIds && input.applicationIds.length > 0) {
    for (const applicationId of input.applicationIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        applicationId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.summaryIds && input.summaryIds.length > 0) {
    for (const summaryId of input.summaryIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        summaryId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.essenceIds && input.essenceIds.length > 0) {
    for (const essenceId of input.essenceIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        essenceId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.poemEssenceIds && input.poemEssenceIds.length > 0) {
    for (const poemEssenceId of input.poemEssenceIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        poemEssenceId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.proseEssenceIds && input.proseEssenceIds.length > 0) {
    for (const proseEssenceId of input.proseEssenceIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        proseEssenceId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.poemIds && input.poemIds.length > 0) {
    for (const poemId of input.poemIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        poemId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.essayIds && input.essayIds.length > 0) {
    for (const essayId of input.essayIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        essayId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.newsReportIds && input.newsReportIds.length > 0) {
    for (const newsReportId of input.newsReportIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        newsReportId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.partsOfSpeechIds && input.partsOfSpeechIds.length > 0) {
    for (const partsOfSpeechId of input.partsOfSpeechIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        partsOfSpeechId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.rightFormOfVerbIds && input.rightFormOfVerbIds.length > 0) {
    for (const rightFormOfVerbId of input.rightFormOfVerbIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        rightFormOfVerbId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.changingSentenceIds && input.changingSentenceIds.length > 0) {
    for (const changingSentenceId of input.changingSentenceIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        changingSentenceId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.tagQuestionIds && input.tagQuestionIds.length > 0) {
    for (const tagQuestionId of input.tagQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        tagQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.suffixPrefixIds && input.suffixPrefixIds.length > 0) {
    for (const suffixPrefixId of input.suffixPrefixIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        suffixPrefixId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.appropriatePrepositionIds && input.appropriatePrepositionIds.length > 0) {
    for (const appropriatePrepositionId of input.appropriatePrepositionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        appropriatePrepositionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.connectorIds && input.connectorIds.length > 0) {
    for (const connectorId of input.connectorIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        connectorId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.emailIds && input.emailIds.length > 0) {
    for (const emailId of input.emailIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        emailId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.fillInTheBlanksWithCluesIds && input.fillInTheBlanksWithCluesIds.length > 0) {
    for (const fillInTheBlanksWithCluesId of input.fillInTheBlanksWithCluesIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        fillInTheBlanksWithCluesId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.fillInTheBlanksWithoutCluesIds && input.fillInTheBlanksWithoutCluesIds.length > 0) {
    for (const fillInTheBlanksWithoutCluesId of input.fillInTheBlanksWithoutCluesIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        fillInTheBlanksWithoutCluesId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.substitutionTableIds && input.substitutionTableIds.length > 0) {
    for (const substitutionTableId of input.substitutionTableIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        substitutionTableId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.punctuationIds && input.punctuationIds.length > 0) {
    for (const punctuationId of input.punctuationIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        punctuationId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.shortCompositionIds && input.shortCompositionIds.length > 0) {
    for (const shortCompositionId of input.shortCompositionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        shortCompositionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.descriptiveQuestionIds && input.descriptiveQuestionIds.length > 0) {
    for (const descriptiveQuestionId of input.descriptiveQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        descriptiveQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.shortQuestionIds && input.shortQuestionIds.length > 0) {
    for (const shortQuestionId of input.shortQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        shortQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.makeQuestionIds && input.makeQuestionIds.length > 0) {
    for (const makeQuestionId of input.makeQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        makeQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.wordMeaningIds && input.wordMeaningIds.length > 0) {
    for (const wordMeaningId of input.wordMeaningIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        wordMeaningId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.numberInWordsIds && input.numberInWordsIds.length > 0) {
    for (const numberInWordsId of input.numberInWordsIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        numberInWordsId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.juktobornoIds && input.juktobornoIds.length > 0) {
    for (const juktobornoId of input.juktobornoIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        juktobornoId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.makeSentencesIds && input.makeSentencesIds.length > 0) {
    for (const makeSentencesId of input.makeSentencesIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        makeSentencesId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.oppositeWordIds && input.oppositeWordIds.length > 0) {
    for (const oppositeWordId of input.oppositeWordIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        oppositeWordId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.genderChangeIds && input.genderChangeIds.length > 0) {
    for (const genderChangeId of input.genderChangeIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        genderChangeId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.ekKothayProkashIds && input.ekKothayProkashIds.length > 0) {
    for (const ekKothayProkashId of input.ekKothayProkashIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        ekKothayProkashId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.synonymIds && input.synonymIds.length > 0) {
    for (const synonymId of input.synonymIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        synonymId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.sadhuToCholitoIds && input.sadhuToCholitoIds.length > 0) {
    for (const sadhuToCholitoId of input.sadhuToCholitoIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        sadhuToCholitoId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.podNirnoyIds && input.podNirnoyIds.length > 0) {
    for (const podNirnoyId of input.podNirnoyIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        podNirnoyId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.verbTenseIds && input.verbTenseIds.length > 0) {
    for (const verbTenseId of input.verbTenseIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        verbTenseId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.formFillupIds && input.formFillupIds.length > 0) {
    for (const formFillupId of input.formFillupIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        formFillupId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.shuddhoAshuddhoIds && input.shuddhoAshuddhoIds.length > 0) {
    for (const shuddhoAshuddhoId of input.shuddhoAshuddhoIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        shuddhoAshuddhoId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.danBamMilkoronIds && input.danBamMilkoronIds.length > 0) {
    for (const danBamMilkoronId of input.danBamMilkoronIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        danBamMilkoronId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.mathQuestionIds && input.mathQuestionIds.length > 0) {
    for (const mathQuestionId of input.mathQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        mathQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.grammarQuestionIds && input.grammarQuestionIds.length > 0) {
    for (const grammarQuestionId of input.grammarQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        grammarQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.rearrangeIds && input.rearrangeIds.length > 0) {
    for (const rearrangeId of input.rearrangeIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        rearrangeId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.seenComprehensionItems && input.seenComprehensionItems.length > 0) {
    for (const item of input.seenComprehensionItems) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        seenComprehensionId: item.id,
        selectedSubQuestionIds: item.selectedSubQuestionIds || [],
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  } else if (input.seenComprehensionIds && input.seenComprehensionIds.length > 0) {
    for (const seenComprehensionId of input.seenComprehensionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        seenComprehensionId,
        selectedSubQuestionIds: [],
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.unseenComprehensionItems && input.unseenComprehensionItems.length > 0) {
    for (const item of input.unseenComprehensionItems) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        unseenComprehensionId: item.id,
        selectedSubQuestionIds: item.selectedSubQuestionIds || [],
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  } else if (input.unseenComprehensionIds && input.unseenComprehensionIds.length > 0) {
    for (const unseenComprehensionId of input.unseenComprehensionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        unseenComprehensionId,
        selectedSubQuestionIds: [],
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.poemQuestionIds && input.poemQuestionIds.length > 0) {
    for (const poemQuestionId of input.poemQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        poemQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.storyQuestionIds && input.storyQuestionIds.length > 0) {
    for (const storyQuestionId of input.storyQuestionIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        storyQuestionId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.storyIds && input.storyIds.length > 0) {
    for (const storyId of input.storyIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        storyId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (input.dialogueIds && input.dialogueIds.length > 0) {
    for (const dialogueId of input.dialogueIds) {
      recordsToCreate.push({
        questionPaperId: input.questionPaperId,
        dialogueId,
        distributionId: input.distributionId,
        sectionId: finalSectionId,
        subSectionId: finalSubSectionId,
        orderIndex: nextOrder++,
      })
    }
  }

  if (recordsToCreate.length === 0) {
    return { success: true, count: 0 }
  }

  let creditCostPerItem = 0
  let totalCredits = 0

  if (tenantId) {
    creditCostPerItem = await getQuestionTypeCreditCost(db, dist.questionTypeId)
    totalCredits = recordsToCreate.length * creditCostPerItem

    if (totalCredits > 0) {
      await chargeTenantCredits(db, {
        tenantId,
        amount: totalCredits,
        description: `Bulk added ${recordsToCreate.length} question(s) to paper (${paper.title})`,
        metadata: {
          questionPaperId: input.questionPaperId,
          distributionId: input.distributionId,
          questionTypeId: dist.questionTypeId,
          count: recordsToCreate.length,
          creditCostPerItem,
          totalCredits,
        },
      })
    }
  }

  const createdQuestionIds: string[] = []

  for (const record of recordsToCreate) {
    if (paper.status === "Published") {
      if (record.mcqId) {
        record.contentSnapshot = (await db.mcq.findUnique({ where: { id: record.mcqId } })) as any
      } else if (record.cqId) {
        record.contentSnapshot = (await db.cq.findUnique({ where: { id: record.cqId } })) as any
      } else if (record.csId) {
        record.contentSnapshot = (await (db as any).cS.findUnique({ where: { id: record.csId } })) as any
      } else if (record.pbqId) {
        record.contentSnapshot = (await db.pBQ.findUnique({ where: { id: record.pbqId } })) as any
      } else if (record.shortAnswerId) {
        record.contentSnapshot = (await db.shortAnswer.findUnique({ where: { id: record.shortAnswerId } })) as any
      } else if (record.paragraphId) {
        record.contentSnapshot = (await db.paragraph.findUnique({ where: { id: record.paragraphId } })) as any
      } else if (record.thoughtExpansionId) {
        record.contentSnapshot = (await (db as any).thoughtExpansion.findUnique({ where: { id: record.thoughtExpansionId } })) as any
      } else if (record.letterId) {
        record.contentSnapshot = (await (db as any).letter.findUnique({ where: { id: record.letterId } })) as any
      } else if (record.applicationId) {
        record.contentSnapshot = (await (db as any).application.findUnique({ where: { id: record.applicationId } })) as any
      } else if (record.summaryId) {
        record.contentSnapshot = (await (db as any).summary.findUnique({ where: { id: record.summaryId } })) as any
      } else if (record.essenceId) {
        record.contentSnapshot = (await (db as any).essence.findUnique({ where: { id: record.essenceId } })) as any
      } else if (record.poemEssenceId) {
        record.contentSnapshot = (await (db as any).poemEssence.findUnique({ where: { id: record.poemEssenceId } })) as any
      } else if (record.proseEssenceId) {
        record.contentSnapshot = (await (db as any).proseEssence.findUnique({ where: { id: record.proseEssenceId } })) as any
      } else if (record.poemId) {
        record.contentSnapshot = (await (db as any).poem.findUnique({ where: { id: record.poemId } })) as any
      } else if (record.essayId) {
        record.contentSnapshot = (await (db as any).essay.findUnique({ where: { id: record.essayId } })) as any
      } else if (record.newsReportId) {
        record.contentSnapshot = (await (db as any).newsReport.findUnique({ where: { id: record.newsReportId } })) as any
      } else if (record.partsOfSpeechId) {
        record.contentSnapshot = (await (db as any).partsOfSpeech.findUnique({ where: { id: record.partsOfSpeechId } })) as any
      } else if (record.rightFormOfVerbId) {
        record.contentSnapshot = (await (db as any).rightFormOfVerb.findUnique({ where: { id: record.rightFormOfVerbId } })) as any
      } else if (record.changingSentenceId) {
        record.contentSnapshot = (await (db as any).changingSentence.findUnique({ where: { id: record.changingSentenceId } })) as any
      } else if (record.tagQuestionId) {
        record.contentSnapshot = (await (db as any).tagQuestion.findUnique({ where: { id: record.tagQuestionId } })) as any
      } else if (record.suffixPrefixId) {
        record.contentSnapshot = (await (db as any).suffixPrefix.findUnique({ where: { id: record.suffixPrefixId } })) as any
      } else if (record.appropriatePrepositionId) {
        record.contentSnapshot = (await (db as any).appropriatePreposition.findUnique({ where: { id: record.appropriatePrepositionId } })) as any
      } else if (record.connectorId) {
        record.contentSnapshot = (await (db as any).connector.findUnique({ where: { id: record.connectorId } })) as any
      } else if (record.emailId) {
        record.contentSnapshot = (await (db as any).email.findUnique({ where: { id: record.emailId } })) as any
      } else if (record.fillInTheBlanksWithCluesId) {
        record.contentSnapshot = (await (db as any).fillInTheBlanksWithClues.findUnique({ where: { id: record.fillInTheBlanksWithCluesId } })) as any
      } else if (record.fillInTheBlanksWithoutCluesId) {
        record.contentSnapshot = (await (db as any).fillInTheBlanksWithoutClues.findUnique({ where: { id: record.fillInTheBlanksWithoutCluesId } })) as any
      } else if (record.substitutionTableId) {
        record.contentSnapshot = (await (db as any).substitutionTable.findUnique({ where: { id: record.substitutionTableId } })) as any
      } else if (record.punctuationId) {
        record.contentSnapshot = (await (db as any).punctuation.findUnique({ where: { id: record.punctuationId } })) as any
      } else if (record.shortCompositionId) {
        record.contentSnapshot = (await (db as any).shortComposition.findUnique({ where: { id: record.shortCompositionId } })) as any
      } else if (record.descriptiveQuestionId) {
        record.contentSnapshot = (await (db as any).descriptiveQuestion.findUnique({ where: { id: record.descriptiveQuestionId } })) as any
      } else if (record.shortQuestionId) {
        record.contentSnapshot = (await db.shortQuestion.findUnique({ where: { id: record.shortQuestionId } })) as any
      } else if (record.makeQuestionId) {
        record.contentSnapshot = (await (db as any).makeQuestion.findUnique({ where: { id: record.makeQuestionId } })) as any
      } else if (record.wordMeaningId) {
        record.contentSnapshot = (await (db as any).wordMeaning.findUnique({ where: { id: record.wordMeaningId } })) as any
      } else if (record.numberInWordsId) {
        record.contentSnapshot = (await (db as any).numberInWords.findUnique({ where: { id: record.numberInWordsId } })) as any
      } else if (record.juktobornoId) {
        record.contentSnapshot = (await (db as any).juktoborno.findUnique({ where: { id: record.juktobornoId } })) as any
      } else if (record.ekKothayProkashId) {
        record.contentSnapshot = (await (db as any).ekKothayProkash.findUnique({ where: { id: record.ekKothayProkashId } })) as any
      } else if (record.makeSentencesId) {
        record.contentSnapshot = (await (db as any).makeSentences.findUnique({ where: { id: record.makeSentencesId } })) as any
      } else if (record.oppositeWordId) {
        record.contentSnapshot = (await (db as any).oppositeWord.findUnique({ where: { id: record.oppositeWordId } })) as any
      } else if (record.genderChangeId) {
        record.contentSnapshot = (await (db as any).genderChange.findUnique({ where: { id: record.genderChangeId } })) as any
      } else if (record.synonymId) {
        record.contentSnapshot = (await (db as any).synonym.findUnique({ where: { id: record.synonymId } })) as any
      } else if (record.sadhuToCholitoId) {
        record.contentSnapshot = (await (db as any).sadhuToCholito.findUnique({ where: { id: record.sadhuToCholitoId } })) as any
      } else if (record.podNirnoyId) {
        record.contentSnapshot = (await (db as any).podNirnoy.findUnique({ where: { id: record.podNirnoyId } })) as any
      } else if (record.verbTenseId) {
        record.contentSnapshot = (await (db as any).verbTense.findUnique({ where: { id: record.verbTenseId } })) as any
      } else if (record.formFillupId) {
        record.contentSnapshot = (await (db as any).formFillup.findUnique({ where: { id: record.formFillupId } })) as any
      } else if (record.shuddhoAshuddhoId) {
        record.contentSnapshot = (await (db as any).shuddhoAshuddho.findUnique({ where: { id: record.shuddhoAshuddhoId } })) as any
      } else if (record.danBamMilkoronId) {
        record.contentSnapshot = (await (db as any).danBamMilkoron.findUnique({ where: { id: record.danBamMilkoronId } })) as any
      } else if (record.mathQuestionId) {
        record.contentSnapshot = (await (db as any).mathQuestion.findUnique({ where: { id: record.mathQuestionId } })) as any
      } else if (record.grammarQuestionId) {
        record.contentSnapshot = (await (db as any).grammarQuestion.findUnique({ where: { id: record.grammarQuestionId } })) as any
      } else if (record.rearrangeId) {
        record.contentSnapshot = (await (db as any).rearrange.findUnique({ where: { id: record.rearrangeId } })) as any
      } else if (record.seenComprehensionId) {
        record.contentSnapshot = (await (db as any).seenComprehension.findUnique({
          where: { id: record.seenComprehensionId },
          include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
        })) as any
      } else if (record.unseenComprehensionId) {
        record.contentSnapshot = (await (db as any).unseenComprehension.findUnique({
          where: { id: record.unseenComprehensionId },
          include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
        })) as any
      } else if (record.poemQuestionId) {
        record.contentSnapshot = (await (db as any).poemQuestion.findUnique({ where: { id: record.poemQuestionId } })) as any
      } else if (record.storyQuestionId) {
        record.contentSnapshot = (await (db as any).storyQuestion.findUnique({ where: { id: record.storyQuestionId } })) as any
      } else if (record.storyId) {
        record.contentSnapshot = (await (db as any).story.findUnique({ where: { id: record.storyId } })) as any
      } else if (record.dialogueId) {
        record.contentSnapshot = (await (db as any).dialogue.findUnique({ where: { id: record.dialogueId } })) as any
      }
    }

    let whereCondition: any = {}
    if (record.mcqId) {
      whereCondition = { questionPaperId_mcqId: { questionPaperId: input.questionPaperId, mcqId: record.mcqId } }
    } else if (record.cqId) {
      whereCondition = { questionPaperId_cqId: { questionPaperId: input.questionPaperId, cqId: record.cqId } }
    } else if (record.csId) {
      whereCondition = { questionPaperId_csId: { questionPaperId: input.questionPaperId, csId: record.csId } }
    } else if (record.pbqId) {
      whereCondition = { questionPaperId_pbqId: { questionPaperId: input.questionPaperId, pbqId: record.pbqId } }
    } else if (record.shortAnswerId) {
      whereCondition = { questionPaperId_shortAnswerId: { questionPaperId: input.questionPaperId, shortAnswerId: record.shortAnswerId } }
    } else if (record.paragraphId) {
      whereCondition = { questionPaperId_paragraphId: { questionPaperId: input.questionPaperId, paragraphId: record.paragraphId } }
    } else if (record.thoughtExpansionId) {
      whereCondition = { questionPaperId_thoughtExpansionId: { questionPaperId: input.questionPaperId, thoughtExpansionId: record.thoughtExpansionId } }
    } else if (record.letterId) {
      whereCondition = { questionPaperId_letterId: { questionPaperId: input.questionPaperId, letterId: record.letterId } }
    } else if (record.applicationId) {
      whereCondition = { questionPaperId_applicationId: { questionPaperId: input.questionPaperId, applicationId: record.applicationId } }
    } else if (record.summaryId) {
      whereCondition = { questionPaperId_summaryId: { questionPaperId: input.questionPaperId, summaryId: record.summaryId } }
    } else if (record.essenceId) {
      whereCondition = { questionPaperId_essenceId: { questionPaperId: input.questionPaperId, essenceId: record.essenceId } }
    } else if (record.poemEssenceId) {
      whereCondition = { questionPaperId_poemEssenceId: { questionPaperId: input.questionPaperId, poemEssenceId: record.poemEssenceId } }
    } else if (record.proseEssenceId) {
      whereCondition = { questionPaperId_proseEssenceId: { questionPaperId: input.questionPaperId, proseEssenceId: record.proseEssenceId } }
    } else if (record.poemId) {
      whereCondition = { questionPaperId_poemId: { questionPaperId: input.questionPaperId, poemId: record.poemId } }
    } else if (record.essayId) {
      whereCondition = { questionPaperId_essayId: { questionPaperId: input.questionPaperId, essayId: record.essayId } }
    } else if (record.newsReportId) {
      whereCondition = { questionPaperId_newsReportId: { questionPaperId: input.questionPaperId, newsReportId: record.newsReportId } }
    } else if (record.partsOfSpeechId) {
      whereCondition = { questionPaperId_partsOfSpeechId: { questionPaperId: input.questionPaperId, partsOfSpeechId: record.partsOfSpeechId } }
    } else if (record.rightFormOfVerbId) {
      whereCondition = { questionPaperId_rightFormOfVerbId: { questionPaperId: input.questionPaperId, rightFormOfVerbId: record.rightFormOfVerbId } }
    } else if (record.changingSentenceId) {
      whereCondition = { questionPaperId_changingSentenceId: { questionPaperId: input.questionPaperId, changingSentenceId: record.changingSentenceId } }
    } else if (record.tagQuestionId) {
      whereCondition = { questionPaperId_tagQuestionId: { questionPaperId: input.questionPaperId, tagQuestionId: record.tagQuestionId } }
    } else if (record.suffixPrefixId) {
      whereCondition = { questionPaperId_suffixPrefixId: { questionPaperId: input.questionPaperId, suffixPrefixId: record.suffixPrefixId } }
    } else if (record.appropriatePrepositionId) {
      whereCondition = { questionPaperId_appropriatePrepositionId: { questionPaperId: input.questionPaperId, appropriatePrepositionId: record.appropriatePrepositionId } }
    } else if (record.connectorId) {
      whereCondition = { questionPaperId_connectorId: { questionPaperId: input.questionPaperId, connectorId: record.connectorId } }
    } else if (record.emailId) {
      whereCondition = { questionPaperId_emailId: { questionPaperId: input.questionPaperId, emailId: record.emailId } }
    } else if (record.fillInTheBlanksWithCluesId) {
      whereCondition = { questionPaperId_fillInTheBlanksWithCluesId: { questionPaperId: input.questionPaperId, fillInTheBlanksWithCluesId: record.fillInTheBlanksWithCluesId } }
    } else if (record.fillInTheBlanksWithoutCluesId) {
      whereCondition = { questionPaperId_fillInTheBlanksWithoutCluesId: { questionPaperId: input.questionPaperId, fillInTheBlanksWithoutCluesId: record.fillInTheBlanksWithoutCluesId } }
    } else if (record.substitutionTableId) {
      whereCondition = { questionPaperId_substitutionTableId: { questionPaperId: input.questionPaperId, substitutionTableId: record.substitutionTableId } }
    } else if (record.punctuationId) {
      whereCondition = { questionPaperId_punctuationId: { questionPaperId: input.questionPaperId, punctuationId: record.punctuationId } }
    } else if (record.shortCompositionId) {
      whereCondition = { questionPaperId_shortCompositionId: { questionPaperId: input.questionPaperId, shortCompositionId: record.shortCompositionId } }
    } else if (record.descriptiveQuestionId) {
      whereCondition = { questionPaperId_descriptiveQuestionId: { questionPaperId: input.questionPaperId, descriptiveQuestionId: record.descriptiveQuestionId } }
    } else if (record.shortQuestionId) {
      whereCondition = { questionPaperId_shortQuestionId: { questionPaperId: input.questionPaperId, shortQuestionId: record.shortQuestionId } }
    } else if (record.makeQuestionId) {
      whereCondition = { questionPaperId_makeQuestionId: { questionPaperId: input.questionPaperId, makeQuestionId: record.makeQuestionId } }
    } else if (record.wordMeaningId) {
      whereCondition = { questionPaperId_wordMeaningId: { questionPaperId: input.questionPaperId, wordMeaningId: record.wordMeaningId } }
    } else if (record.numberInWordsId) {
      whereCondition = { questionPaperId_numberInWordsId: { questionPaperId: input.questionPaperId, numberInWordsId: record.numberInWordsId } }
    } else if (record.juktobornoId) {
      whereCondition = { questionPaperId_juktobornoId: { questionPaperId: input.questionPaperId, juktobornoId: record.juktobornoId } }
    } else if (record.ekKothayProkashId) {
      whereCondition = { questionPaperId_ekKothayProkashId: { questionPaperId: input.questionPaperId, ekKothayProkashId: record.ekKothayProkashId } }
    } else if (record.makeSentencesId) {
      whereCondition = { questionPaperId_makeSentencesId: { questionPaperId: input.questionPaperId, makeSentencesId: record.makeSentencesId } }
    } else if (record.oppositeWordId) {
      whereCondition = { questionPaperId_oppositeWordId: { questionPaperId: input.questionPaperId, oppositeWordId: record.oppositeWordId } }
    } else if (record.genderChangeId) {
      whereCondition = { questionPaperId_genderChangeId: { questionPaperId: input.questionPaperId, genderChangeId: record.genderChangeId } }
    } else if (record.synonymId) {
      whereCondition = { questionPaperId_synonymId: { questionPaperId: input.questionPaperId, synonymId: record.synonymId } }
    } else if (record.sadhuToCholitoId) {
      whereCondition = { questionPaperId_sadhuToCholitoId: { questionPaperId: input.questionPaperId, sadhuToCholitoId: record.sadhuToCholitoId } }
    } else if (record.podNirnoyId) {
      whereCondition = { questionPaperId_podNirnoyId: { questionPaperId: input.questionPaperId, podNirnoyId: record.podNirnoyId } }
    } else if (record.verbTenseId) {
      whereCondition = { questionPaperId_verbTenseId: { questionPaperId: input.questionPaperId, verbTenseId: record.verbTenseId } }
    } else if (record.formFillupId) {
      whereCondition = { questionPaperId_formFillupId: { questionPaperId: input.questionPaperId, formFillupId: record.formFillupId } }
    } else if (record.shuddhoAshuddhoId) {
      whereCondition = { questionPaperId_shuddhoAshuddhoId: { questionPaperId: input.questionPaperId, shuddhoAshuddhoId: record.shuddhoAshuddhoId } }
    } else if (record.danBamMilkoronId) {
      whereCondition = { questionPaperId_danBamMilkoronId: { questionPaperId: input.questionPaperId, danBamMilkoronId: record.danBamMilkoronId } }
    } else if (record.mathQuestionId) {
      whereCondition = { questionPaperId_mathQuestionId: { questionPaperId: input.questionPaperId, mathQuestionId: record.mathQuestionId } }
    } else if (record.grammarQuestionId) {
      whereCondition = { questionPaperId_grammarQuestionId: { questionPaperId: input.questionPaperId, grammarQuestionId: record.grammarQuestionId } }
    } else if (record.rearrangeId) {
      whereCondition = { questionPaperId_rearrangeId: { questionPaperId: input.questionPaperId, rearrangeId: record.rearrangeId } }
    } else if (record.seenComprehensionId) {
      whereCondition = {
        questionPaperId_distributionId_seenComprehensionId: {
          questionPaperId: input.questionPaperId,
          distributionId: input.distributionId,
          seenComprehensionId: record.seenComprehensionId,
        },
      }
    } else if (record.unseenComprehensionId) {
      whereCondition = {
        questionPaperId_distributionId_unseenComprehensionId: {
          questionPaperId: input.questionPaperId,
          distributionId: input.distributionId,
          unseenComprehensionId: record.unseenComprehensionId,
        },
      }
    } else if (record.poemQuestionId) {
      whereCondition = { questionPaperId_poemQuestionId: { questionPaperId: input.questionPaperId, poemQuestionId: record.poemQuestionId } }
    } else if (record.storyQuestionId) {
      whereCondition = { questionPaperId_storyQuestionId: { questionPaperId: input.questionPaperId, storyQuestionId: record.storyQuestionId } }
    } else if (record.storyId) {
      whereCondition = { questionPaperId_storyId: { questionPaperId: input.questionPaperId, storyId: record.storyId } }
    } else if (record.dialogueId) {
      whereCondition = { questionPaperId_dialogueId: { questionPaperId: input.questionPaperId, dialogueId: record.dialogueId } }
    }

    const saved = await tenantDb.questionPaperQuestion.upsert({
      where: whereCondition,
      create: record,
      update: {
        distributionId: input.distributionId,
        sectionId: input.sectionId ?? null,
        subSectionId: input.subSectionId ?? null,
        ...(record.selectedSubQuestionIds ? { selectedSubQuestionIds: record.selectedSubQuestionIds } : {}),
      },
    })
    createdQuestionIds.push(saved.id)
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_ADDED",
    actorId,
    changes: { count: recordsToCreate.length, distributionId: input.distributionId, totalCredits },
  })

  return { success: true, count: recordsToCreate.length, createdQuestionIds }
}

export async function bulkRemoveQuestions(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: BulkRemoveQuestionsInput,
  actorId?: string,
  tenantId?: string
) {
  const paper = await tenantDb.questionPaper.findUnique({
    where: { id: input.questionPaperId },
  })
  if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
  if (paper.status === "Published") {
    throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
  }

  const targetQuestions = await tenantDb.questionPaperQuestion.findMany({
    where: {
      questionPaperId: input.questionPaperId,
      OR: [
        { id: { in: input.questionIds } },
        { mcqId: { in: input.questionIds } },
        { cqId: { in: input.questionIds } },
        { csId: { in: input.questionIds } },
        { pbqId: { in: input.questionIds } },
        { shortAnswerId: { in: input.questionIds } },
        { paragraphId: { in: input.questionIds } },
        { thoughtExpansionId: { in: input.questionIds } },
        { letterId: { in: input.questionIds } },
        { applicationId: { in: input.questionIds } },
        { summaryId: { in: input.questionIds } },
        { essenceId: { in: input.questionIds } },
        { poemEssenceId: { in: input.questionIds } },
        { proseEssenceId: { in: input.questionIds } },
        { poemId: { in: input.questionIds } },
        { essayId: { in: input.questionIds } },
        { newsReportId: { in: input.questionIds } },
        { partsOfSpeechId: { in: input.questionIds } },
        { rightFormOfVerbId: { in: input.questionIds } },
        { changingSentenceId: { in: input.questionIds } },
        { tagQuestionId: { in: input.questionIds } },
        { suffixPrefixId: { in: input.questionIds } },
        { appropriatePrepositionId: { in: input.questionIds } },
        { connectorId: { in: input.questionIds } },
        { emailId: { in: input.questionIds } },
        { fillInTheBlanksWithCluesId: { in: input.questionIds } },
        { fillInTheBlanksWithoutCluesId: { in: input.questionIds } },
        { substitutionTableId: { in: input.questionIds } },
        { punctuationId: { in: input.questionIds } },
        { shortCompositionId: { in: input.questionIds } },
        { descriptiveQuestionId: { in: input.questionIds } },
        { shortQuestionId: { in: input.questionIds } },
        { makeQuestionId: { in: input.questionIds } },
        { wordMeaningId: { in: input.questionIds } },
        { numberInWordsId: { in: input.questionIds } },
        { juktobornoId: { in: input.questionIds } },
        { ekKothayProkashId: { in: input.questionIds } },
        { makeSentencesId: { in: input.questionIds } },
        { oppositeWordId: { in: input.questionIds } },
        { synonymId: { in: input.questionIds } },
        { sadhuToCholitoId: { in: input.questionIds } },
        { podNirnoyId: { in: input.questionIds } },
        { verbTenseId: { in: input.questionIds } },
        { formFillupId: { in: input.questionIds } },
        { shuddhoAshuddhoId: { in: input.questionIds } },
        { danBamMilkoronId: { in: input.questionIds } },
        { mathQuestionId: { in: input.questionIds } },
        { grammarQuestionId: { in: input.questionIds } },
        { rearrangeId: { in: input.questionIds } },
        { seenComprehensionId: { in: input.questionIds } },
        { unseenComprehensionId: { in: input.questionIds } },
        { poemQuestionId: { in: input.questionIds } },
        { storyQuestionId: { in: input.questionIds } },
        { storyId: { in: input.questionIds } },
        { dialogueId: { in: input.questionIds } },
      ],
    },
    select: { id: true, distributionId: true },
  })

  let totalRefund = 0
  if (tenantId && targetQuestions.length > 0) {
    const distIds = Array.from(new Set(targetQuestions.map((q) => q.distributionId).filter(Boolean)))
    const distributions = await tenantDb.questionPaperSubjectMarkDistribution.findMany({
      where: { id: { in: distIds } },
      select: { id: true, questionTypeId: true },
    })
    const distTypeMap = new Map(distributions.map((d) => [d.id, d.questionTypeId]))
    const costMap = await getQuestionTypesCreditCosts(
      db,
      distributions.map((d) => d.questionTypeId)
    )

    for (const q of targetQuestions) {
      const qTypeId = distTypeMap.get(q.distributionId)
      const cost = qTypeId ? costMap.get(qTypeId) ?? 1 : 1
      totalRefund += cost
    }
  }

  await tenantDb.questionPaperQuestion.deleteMany({
    where: {
      questionPaperId: input.questionPaperId,
      id: { in: targetQuestions.map((q) => q.id) },
    },
  })

  if (tenantId && totalRefund > 0) {
    await refundTenantCredits(db, {
      tenantId,
      amount: totalRefund,
      description: `Refund for bulk removed ${targetQuestions.length} question(s) from paper (${paper.title})`,
      metadata: {
        questionPaperId: input.questionPaperId,
        count: targetQuestions.length,
        totalRefund,
      },
    })
  }

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_REMOVED",
    actorId,
    changes: { count: targetQuestions.length, totalRefund },
  })

  return { success: true }
}

export async function updateQuestionPaperQuestion(
  tenantDb: TenantPrismaClient,
  input: UpdateQuestionPaperQuestionInput,
  actorId?: string
) {
  const existing = await tenantDb.questionPaperQuestion.findFirst({
    where: {
      id: input.id,
      questionPaperId: input.questionPaperId,
    },
  })
  if (!existing) throw notFound("QuestionPaperQuestion")

  const data: any = {}
  if (input.selectedSubQuestionIds !== undefined) {
    data.selectedSubQuestionIds = input.selectedSubQuestionIds
  }
  if (input.assignedMarks !== undefined) {
    data.assignedMarks = input.assignedMarks
  }
  if (input.overrides !== undefined) {
    data.overrides = input.overrides
  }

  const updated = await tenantDb.questionPaperQuestion.update({
    where: { id: input.id },
    data,
  })

  await logHistory(tenantDb, {
    questionPaperId: input.questionPaperId,
    action: "QUESTION_UPDATED",
    actorId,
    changes: { questionId: input.id, ...data },
  })

  return updated
}


export async function quickCreateQuestion(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: QuickCreateQuestionInput,
  actorId?: string,
  tenantId?: string
) {
  if (input.questionPaperId) {
    const paper = await tenantDb.questionPaper.findUnique({
      where: { id: input.questionPaperId },
    })
    if (!paper || paper.deletedAt) throw notFound("QuestionPaper")
    if (paper.status === "Published") {
      throw badRequest("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।")
    }
  }

  // 1. Resolve chapterId if not provided or "All"
  let resolvedChapterId = input.chapterId
  if (!resolvedChapterId || resolvedChapterId === "All" || resolvedChapterId === "all" || resolvedChapterId === "none") {
    let firstChapter = await db.academicChapter.findFirst({
      where: { subjectId: input.subjectId, isActive: true },
      orderBy: { position: "asc" },
      select: { id: true },
    })
    if (!firstChapter) {
      firstChapter = await db.academicChapter.create({
        data: {
          subjectId: input.subjectId,
          nameBn: "সাধারণ",
          nameEn: "General",
          position: 1,
          isActive: true,
        },
        select: { id: true },
      })
    }
    resolvedChapterId = firstChapter.id
  }

  // 2. Resolve questionTypeId if not provided
  let resolvedTypeId = input.questionTypeId
  if (!resolvedTypeId && input.distributionId) {
    const dist = await tenantDb.questionPaperSubjectMarkDistribution.findUnique({
      where: { id: input.distributionId },
      select: { questionTypeId: true },
    })
    if (dist?.questionTypeId) {
      resolvedTypeId = dist.questionTypeId
    }
  }

  // 3. Create question based on category
  let createdId: string
  const category = (input.category as string) || "MCQ"

  if (category === "MCQ") {
    if (!input.mcqData) throw badRequest("MCQ এর তথ্য প্রদান করুন")
    const resolvedType =
      input.mcqData.type ||
      (input.mcqData.statements && input.mcqData.statements.length > 0
        ? "MULTIPLE"
        : "SINGLE")

    const created = await db.mcq.create({
      data: {
        subjectId: input.subjectId,
        chapterId: resolvedChapterId,
        questionTypeId: resolvedTypeId || undefined,
        question: input.mcqData.question,
        options: input.mcqData.options,
        statements: input.mcqData.statements || [],
        answer: input.mcqData.answer,
        explanation: input.mcqData.explanation || null,
        type: resolvedType,
        isGlobal: false,
        tenantId: tenantId || null,
        createdById: actorId || null,
        isActive: true,
      },
    })
    createdId = created.id

    // Save Context / Passage as attachment if present (for COMBINED or stimulus MCQ)
    let currentPosition = 0
    if (input.mcqData.context && input.mcqData.context.trim()) {
      await db.questionAttachment.create({
        data: {
          mcqId: created.id,
          type: "PASSAGE",
          content: input.mcqData.context.trim(),
          caption: input.mcqData.contextCaption?.trim() || null,
          position: currentPosition++,
        },
      })
    }

    // Save MCQ media attachments if present (Images, Tables, etc.)
    if (input.mcqData.attachments && Array.isArray(input.mcqData.attachments) && input.mcqData.attachments.length > 0) {
      for (const att of input.mcqData.attachments) {
        if (!att) continue
        const normalizedType = (att.type || "IMAGE").toUpperCase()
        await db.questionAttachment.create({
          data: {
            mcqId: created.id,
            type: normalizedType,
            caption: att.caption || null,
            content: att.content || null,
            url: att.url || null,
            table: att.table || null,
            tableBorder: att.tableBorder ?? true,
            position: currentPosition++,
          },
        })
      }
    }
  } else if (category === "CQ") {
    if (!input.cqData) throw badRequest("সৃজনশীল প্রশ্নের তথ্য প্রদান করুন")
    const created = await db.cq.create({
      data: {
        subjectId: input.subjectId,
        chapterId: resolvedChapterId,
        questionTypeId: resolvedTypeId || undefined,
        context: input.cqData.context || null,
        questionA: input.cqData.questionA,
        questionB: input.cqData.questionB,
        questionC: input.cqData.questionC || null,
        questionD: input.cqData.questionD || null,
        isGlobal: false,
        tenantId: tenantId || null,
        createdById: actorId || null,
        isActive: true,
        ...(input.cqData.answerA || input.cqData.answerB || input.cqData.answerC || input.cqData.answerD
          ? {
              answer: {
                create: {
                  answerA: input.cqData.answerA || null,
                  answerB: input.cqData.answerB || null,
                  answerC: input.cqData.answerC || null,
                  answerD: input.cqData.answerD || null,
                },
              },
            }
          : {}),
      },
    })
    createdId = created.id

    // Save CQ attachments if present (Images, Tables, etc.)
    if (input.cqData.attachments && Array.isArray(input.cqData.attachments) && input.cqData.attachments.length > 0) {
      for (let idx = 0; idx < input.cqData.attachments.length; idx++) {
        const att = input.cqData.attachments[idx]
        if (!att) continue
        const normalizedType = (att.type || "IMAGE").toUpperCase()
        await db.questionAttachment.create({
          data: {
            cqId: created.id,
            type: normalizedType,
            caption: att.caption || null,
            url: att.url || null,
            table: att.table || null,
            tableBorder: att.tableBorder ?? true,
            position: idx,
          },
        })
      }
    }
  } else if (category === "SA" || category === "SHORT_ANSWER") {
    if (!input.textData) throw badRequest("প্রশ্নের তথ্য প্রদান করুন")
    const created = await db.shortAnswer.create({
      data: {
        subjectId: input.subjectId,
        chapterId: resolvedChapterId,
        questionTypeId: resolvedTypeId || undefined,
        question: input.textData.question,
        answer: input.textData.answer || null,
        isGlobal: false,
        tenantId: tenantId || null,
        createdById: actorId || null,
      },
    })
    createdId = created.id

    // Save ShortAnswer attachments if present (Passage, Images, Tables)
    const contextText = input.textData.context?.trim() || null
    let currentPosition = 0

    if (contextText) {
      await db.questionAttachment.create({
        data: {
          shortAnswerId: created.id,
          type: "PASSAGE",
          caption: input.textData.contextCaption || null,
          content: contextText,
          position: currentPosition++,
        },
      })
    }

    if (input.textData.attachments && Array.isArray(input.textData.attachments) && input.textData.attachments.length > 0) {
      for (const att of input.textData.attachments) {
        if (!att) continue
        const normalizedType = (att.type || "IMAGE").toUpperCase()
        await db.questionAttachment.create({
          data: {
            shortAnswerId: created.id,
            type: normalizedType,
            caption: att.caption || null,
            content: att.content || null,
            url: att.url || null,
            table: att.table || null,
            tableBorder: att.tableBorder ?? true,
            position: currentPosition++,
          },
        })
      }
    }
  } else if (category === "DESCRIPTIVE" || category === "DESCRIPTIVE_QUESTION") {
    if (!input.textData) throw badRequest("প্রশ্নের তথ্য প্রদান করুন")
    const created = await db.descriptiveQuestion.create({
      data: {
        subjectId: input.subjectId,
        chapterId: resolvedChapterId,
        questionTypeId: resolvedTypeId || undefined,
        question: input.textData.question,
        answer: input.textData.answer || null,
        isGlobal: false,
        tenantId: tenantId || null,
        createdById: actorId || null,
      },
    })
    createdId = created.id

    // Save Descriptive attachments if present (Passage, Images, Tables)
    const contextText = input.textData.context?.trim() || null
    let currentPosition = 0

    if (contextText) {
      await db.questionAttachment.create({
        data: {
          descriptiveQuestionId: created.id,
          type: "PASSAGE",
          caption: input.textData.contextCaption || null,
          content: contextText,
          position: currentPosition++,
        },
      })
    }

    if (input.textData.attachments && Array.isArray(input.textData.attachments) && input.textData.attachments.length > 0) {
      for (const att of input.textData.attachments) {
        if (!att) continue
        const normalizedType = (att.type || "IMAGE").toUpperCase()
        await db.questionAttachment.create({
          data: {
            descriptiveQuestionId: created.id,
            type: normalizedType,
            caption: att.caption || null,
            content: att.content || null,
            url: att.url || null,
            table: att.table || null,
            tableBorder: att.tableBorder ?? true,
            position: currentPosition++,
          },
        })
      }
    }
  } else {
    // Default fallback to shortAnswer
    if (!input.textData) throw badRequest("প্রশ্নের তথ্য প্রদান করুন")
    const created = await db.shortAnswer.create({
      data: {
        subjectId: input.subjectId,
        chapterId: resolvedChapterId,
        questionTypeId: resolvedTypeId || undefined,
        question: input.textData.question,
        answer: input.textData.answer || null,
        isGlobal: false,
        tenantId: tenantId || null,
        createdById: actorId || null,
      },
    })
    createdId = created.id

    // Save fallback ShortAnswer attachments if present
    const contextText = input.textData.context?.trim() || null
    let currentPosition = 0

    if (contextText) {
      await db.questionAttachment.create({
        data: {
          shortAnswerId: created.id,
          type: "PASSAGE",
          caption: input.textData.contextCaption || null,
          content: contextText,
          position: currentPosition++,
        },
      })
    }

    if (input.textData.attachments && Array.isArray(input.textData.attachments) && input.textData.attachments.length > 0) {
      for (const att of input.textData.attachments) {
        if (!att) continue
        const normalizedType = (att.type || "IMAGE").toUpperCase()
        await db.questionAttachment.create({
          data: {
            shortAnswerId: created.id,
            type: normalizedType,
            caption: att.caption || null,
            content: att.content || null,
            url: att.url || null,
            table: att.table || null,
            tableBorder: att.tableBorder ?? true,
            position: currentPosition++,
          },
        })
      }
    }
  }

  // 4. Auto-assign to question paper if requested
  if (input.autoAssign && input.questionPaperId && input.distributionId) {
    await bulkAssignQuestions(
      db,
      tenantDb,
      {
        questionPaperId: input.questionPaperId,
        distributionId: input.distributionId,
        sectionId: input.sectionId || undefined,
        subSectionId: input.subSectionId || undefined,
        ...(category === "MCQ" ? { mcqIds: [createdId] } : {}),
        ...(category === "CQ" ? { cqIds: [createdId] } : {}),
        ...(category === "SA" || category === "SHORT_ANSWER" ? { shortAnswerIds: [createdId] } : {}),
        ...(category === "DESCRIPTIVE" || category === "DESCRIPTIVE_QUESTION"
          ? { descriptiveQuestionIds: [createdId] }
          : {}),
        ...(!["MCQ", "CQ", "SA", "SHORT_ANSWER", "DESCRIPTIVE", "DESCRIPTIVE_QUESTION"].includes(category)
          ? { shortAnswerIds: [createdId] }
          : {}),
      },
      actorId,
      tenantId
    )
  }

  return {
    success: true,
    questionId: createdId,
    category,
    isGlobal: false,
  }
}
