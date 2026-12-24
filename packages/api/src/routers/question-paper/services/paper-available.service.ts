import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { QUESTION_TYPES, QUESTION_TYPE_CODES, normalizeQuestionTypeName } from "@workspace/utils"
import { resolveReferenceFilter } from "../../../utils/reference-filter"
import type {
  GetAvailableQuestionsInput,
  GetRandomAvailableQuestionsInput,
} from "../question-paper.schema"
import {
  enforcePaginationDepth,
  hasActivePaidSubscription,
  sanitizeQuestionForTenant,
  trackQuestionAccessAnomaly,
} from "../../../utils/anti-scrape"

const FILTER_CACHE_TTL_MS = 5 * 60_000
const filterFacetCache = new Map<string, { data: any[]; expiresAt: number }>()

export type CategoryQueryConfig = {
  model: string
  searchFields: string[]
  includes: Record<string, any>
  excludedIdField: string
  hasIsActive: boolean
  fallbackWithoutTypeFilter?: boolean
}

export const CATEGORY_QUERY_CONFIG: Record<string, CategoryQueryConfig> = {
  MCQ: {
    model: "mcq",
    searchFields: ["question"],
    includes: { chapter: true, questionType: true, attachments: true },
    excludedIdField: "mcqId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  CQ: {
    model: "cq",
    searchFields: ["questionA", "questionB", "questionC", "questionD", "context"],
    includes: { chapter: true, questionType: true, answer: true, attachments: true },
    excludedIdField: "cqId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  CS: {
    model: "cS",
    searchFields: ["questionA", "questionB", "questionC", "questionD", "context"],
    includes: { chapter: true, questionType: true },
    excludedIdField: "csId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  PBQ: {
    model: "pBQ",
    searchFields: ["questionA", "questionB", "questionC", "questionD", "questionE", "context"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "pbqId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SA: {
    model: "shortAnswer",
    searchFields: ["question"],
    includes: { chapter: true, questionType: true, attachments: true },
    excludedIdField: "shortAnswerId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  PARAGRAPH: {
    model: "paragraph",
    searchFields: ["name"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "paragraphId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  THOUGHT_EXPANSION: {
    model: "thoughtExpansion",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "thoughtExpansionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  LETTER: {
    model: "letter",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "letterId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  APPLICATION: {
    model: "application",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "applicationId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SUMMARY: {
    model: "summary",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "summaryId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  ESSENCE: {
    model: "essence",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "essenceId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  POEM_ESSENCE: {
    model: "poemEssence",
    searchFields: ["title", "poemStanza", "mainTheme"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "poemEssenceId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  PROSE_ESSENCE: {
    model: "proseEssence",
    searchFields: ["title", "prosePassage", "mainTheme"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "proseEssenceId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  POEM: {
    model: "poem",
    searchFields: ["title", "reference"],
    includes: { questionType: true },
    excludedIdField: "poemId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  NEWS_REPORT: {
    model: "newsReport",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "newsReportId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  ESSAY: {
    model: "essay",
    searchFields: ["title"],
    includes: { questionType: true },
    excludedIdField: "essayId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  WORD_MEANING: {
    model: "wordMeaning",
    searchFields: ["word", "meaning"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "wordMeaningId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  NUMBER_IN_WORDS: {
    model: "numberInWords",
    searchFields: ["number", "inWords"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "numberInWordsId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  PARTS_OF_SPEECH: {
    model: "partsOfSpeech",
    searchFields: ["content"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "partsOfSpeechId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  RIGHT_FORM_OF_VERBS: {
    model: "rightFormOfVerb",
    searchFields: ["content", "reference"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "rightFormOfVerbId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  FILL_IN_THE_BLANKS_WITH_CLUES: {
    model: "fillInTheBlanksWithClues",
    searchFields: ["content"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "fillInTheBlanksWithCluesId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  FILL_IN_THE_BLANKS_WITHOUT_CLUES: {
    model: "fillInTheBlanksWithoutClues",
    searchFields: ["content", "clue", "reference"],
    includes: { academicChapter: true, questionType: true },
    excludedIdField: "fillInTheBlanksWithoutCluesId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SUBSTITUTION_TABLE: {
    model: "substitutionTable",
    searchFields: ["columnA", "columnB", "columnC", "reference"],
    includes: { questionType: true, subject: true },
    excludedIdField: "substitutionTableId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  CHANGING_SENTENCES: {
    model: "changingSentence",
    searchFields: ["content", "reference"],
    includes: { questionType: true, subject: true },
    excludedIdField: "changingSentenceId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  TAG_QUESTION: {
    model: "tagQuestion",
    searchFields: ["options", "reference", "source"],
    includes: { academicChapter: true, questionType: true, subject: true },
    excludedIdField: "tagQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SUFFIX_PREFIX: {
    model: "suffixPrefix",
    searchFields: ["content", "options", "reference", "source"],
    includes: { academicChapter: true, questionType: true, subject: true },
    excludedIdField: "suffixPrefixId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  APPROPRIATE_PREPOSITION: {
    model: "appropriatePreposition",
    searchFields: ["content", "options", "reference", "source"],
    includes: { academicChapter: true, questionType: true, subject: true },
    excludedIdField: "appropriatePrepositionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  CONNECTOR: {
    model: "connector",
    searchFields: ["content", "options", "reference", "source"],
    includes: { academicChapter: true, questionType: true, subject: true },
    excludedIdField: "connectorId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  EMAIL: {
    model: "email",
    searchFields: ["title"],
    includes: { questionType: true, subject: true },
    excludedIdField: "emailId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  PUNCTUATION: {
    model: "punctuation",
    searchFields: ["content", "options", "reference", "source"],
    includes: { academicChapter: true, questionType: true, subject: true },
    excludedIdField: "punctuationId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SHORT_COMPOSITION: {
    model: "shortComposition",
    searchFields: ["title", "reference"],
    includes: { questionType: true, subject: true },
    excludedIdField: "shortCompositionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  DESCRIPTIVE_QUESTION: {
    model: "descriptiveQuestion",
    searchFields: ["question", "answer", "reference"],
    includes: { questionType: true, subject: true, chapter: true, attachments: true },
    excludedIdField: "descriptiveQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SHORT_QUESTION: {
    model: "shortQuestion",
    searchFields: ["question", "reference"],
    includes: { questionType: true, subject: true, chapter: true },
    excludedIdField: "shortQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  MAKE_SENTENCES: {
    model: "makeSentences",
    searchFields: ["word", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "makeSentencesId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  MAKE_QUESTION: {
    model: "makeQuestion",
    searchFields: ["statement", "clue", "answer", "context", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "makeQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  OPPOSITE_WORD: {
    model: "oppositeWord",
    searchFields: ["word", "oppositeWord", "oppositeWords", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "oppositeWordId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  GENDER_CHANGE: {
    model: "genderChange",
    searchFields: ["word", "genderWord", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "genderChangeId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  JUKTOBORNO: {
    model: "juktoborno",
    searchFields: ["juktoborno", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "juktobornoId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  EK_KOTHAY_PROKASH: {
    model: "ekKothayProkash",
    searchFields: ["phrase", "oneWord", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "ekKothayProkashId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SYNONYM: {
    model: "synonym",
    searchFields: ["word", "synonymWord", "synonyms", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "synonymId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SADHU_TO_CHOLITO: {
    model: "sadhuToCholito",
    searchFields: ["sadhuText", "cholitoText", "alternativeTexts", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "sadhuToCholitoId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  POD_NIRNOY: {
    model: "podNirnoy",
    searchFields: ["content", "words", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "podNirnoyId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  VERB_TENSE: {
    model: "verbTense",
    searchFields: ["verb", "presentForm", "pastForm", "futureForm", "content", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "verbTenseId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  FORM_FILLUP: {
    model: "formFillup",
    searchFields: ["scenario", "institution", "title", "description", "declaration", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "formFillupId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  FORM_FILLING: {
    model: "formFillup",
    searchFields: ["scenario", "institution", "title", "description", "declaration", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "formFillupId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SHUDDHO_ASHUDDHO: {
    model: "shuddhoAshuddho",
    searchFields: ["sentence", "answer", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "shuddhoAshuddhoId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  DAN_BAM_MILKORON: {
    model: "danBamMilkoron",
    searchFields: ["leftColumn", "rightColumn", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "danBamMilkoronId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  MATH_QUESTION: {
    model: "mathQuestion",
    searchFields: ["question", "answer", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "mathQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  GRAMMAR_QUESTION: {
    model: "grammarQuestion",
    searchFields: ["question", "answer", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "grammarQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SEEN_COMPREHENSION_1: {
    model: "seenComprehension",
    searchFields: ["title", "passage", "instruction", "source", "reference"],
    includes: {
      questionType: true,
      subject: true,
      academicChapter: true,
      questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] },
    },
    excludedIdField: "seenComprehensionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  SEEN_COMPREHENSION_2: {
    model: "seenComprehension",
    searchFields: ["title", "passage", "instruction", "source", "reference"],
    includes: {
      questionType: true,
      subject: true,
      academicChapter: true,
      questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] },
    },
    excludedIdField: "seenComprehensionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  UNSEEN_COMPREHENSION: {
    model: "unseenComprehension",
    searchFields: ["title", "passage", "instruction", "source", "reference"],
    includes: {
      questionType: true,
      subject: true,
      academicChapter: true,
      questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] },
    },
    excludedIdField: "unseenComprehensionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  REARRANGE: {
    model: "rearrange",
    searchFields: ["answerKey", "source"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "rearrangeId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  POEM_QUESTION: {
    model: "poemQuestion",
    searchFields: ["question", "answer", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "poemQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  STORY_QUESTION: {
    model: "storyQuestion",
    searchFields: ["question", "answer", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "storyQuestionId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  STORY: {
    model: "story",
    searchFields: ["title", "preview", "source", "reference"],
    includes: { questionType: true, subject: true, academicChapter: true },
    excludedIdField: "storyId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
  DIALOGUE: {
    model: "dialogue",
    searchFields: ["title", "source", "reference"],
    includes: { questionType: true, subject: true },
    excludedIdField: "dialogueId",
    hasIsActive: true,
    fallbackWithoutTypeFilter: true,
  },
}

export const NORMALIZED_TO_CATEGORY: Record<string, string> = {
  [QUESTION_TYPES.REARRANGE]: "REARRANGE",
  [QUESTION_TYPES.MCQ]: "MCQ",
  [QUESTION_TYPES.CQ]: "CQ",
  [QUESTION_TYPES.CS]: "CS",
  [QUESTION_TYPES.SA]: "SA",
  [QUESTION_TYPES.PBQ]: "PBQ",
  [QUESTION_TYPES.PARAGRAPH]: "PARAGRAPH",
  [QUESTION_TYPES.SEEN_COMPREHENSION_1]: "SEEN_COMPREHENSION_1",
  [QUESTION_TYPES.SEEN_COMPREHENSION_2]: "SEEN_COMPREHENSION_2",
  [QUESTION_TYPES.UNSEEN_COMPREHENSION]: "UNSEEN_COMPREHENSION",
  [QUESTION_TYPES.POEM_QUESTION]: "POEM_QUESTION",
  [QUESTION_TYPES.STORY_QUESTION]: "STORY_QUESTION",
  [QUESTION_TYPES.STORY]: "STORY",
  [QUESTION_TYPES.DIALOGUE]: "DIALOGUE",
  [QUESTION_TYPES.THOUGHT_EXPANSION]: "THOUGHT_EXPANSION",
  [QUESTION_TYPES.LETTER]: "LETTER",
  [QUESTION_TYPES.APPLICATION]: "APPLICATION",
  [QUESTION_TYPES.EMAIL]: "EMAIL",
  [QUESTION_TYPES.SUMMARY]: "SUMMARY",
  [QUESTION_TYPES.ESSENCE]: "ESSENCE",
  [QUESTION_TYPES.POEM_ESSENCE]: "POEM_ESSENCE",
  [QUESTION_TYPES.PROSE_ESSENCE]: "PROSE_ESSENCE",
  [QUESTION_TYPES.POEM]: "POEM",
  [QUESTION_TYPES.DESCRIPTIVE_QUESTION]: "DESCRIPTIVE_QUESTION",
  [QUESTION_TYPES.SHORT_QUESTION]: "SHORT_QUESTION",
  [QUESTION_TYPES.NEWS_REPORT]: "NEWS_REPORT",
  [QUESTION_TYPES.ESSAY]: "ESSAY",
  [QUESTION_TYPES.PARTS_OF_SPEECH]: "PARTS_OF_SPEECH",
  [QUESTION_TYPES.RIGHT_FORM_OF_VERBS]: "RIGHT_FORM_OF_VERBS",
  [QUESTION_TYPES.CHANGING_SENTENCES]: "CHANGING_SENTENCES",
  [QUESTION_TYPES.TAG_QUESTION]: "TAG_QUESTION",
  [QUESTION_TYPES.SUFFIX_PREFIX]: "SUFFIX_PREFIX",
  [QUESTION_TYPES.APPROPRIATE_PREPOSITION]: "APPROPRIATE_PREPOSITION",
  [QUESTION_TYPES.CONNECTOR]: "CONNECTOR",
  [QUESTION_TYPES.FILL_IN_THE_BLANKS_WITH_CLUES]: "FILL_IN_THE_BLANKS_WITH_CLUES",
  [QUESTION_TYPES.FILL_IN_THE_BLANKS_WITHOUT_CLUES]: "FILL_IN_THE_BLANKS_WITHOUT_CLUES",
  [QUESTION_TYPES.SUBSTITUTION_TABLE]: "SUBSTITUTION_TABLE",
  [QUESTION_TYPES.PUNCTUATION]: "PUNCTUATION",
  [QUESTION_TYPES.SHORT_COMPOSITION]: "SHORT_COMPOSITION",
  [QUESTION_TYPES.MAKE_QUESTION]: "MAKE_QUESTION",
  [QUESTION_TYPES.MAKE_SENTENCES]: "MAKE_SENTENCES",
  [QUESTION_TYPES.NUMBER_IN_WORDS]: "NUMBER_IN_WORDS",
  [QUESTION_TYPES.WORD_MEANING]: "WORD_MEANING",
  [QUESTION_TYPES.OPPOSITE_WORD]: "OPPOSITE_WORD",
  [QUESTION_TYPES.GENDER_CHANGE]: "GENDER_CHANGE",
  [QUESTION_TYPES.JUKTOBORNO]: "JUKTOBORNO",
  [QUESTION_TYPES.EK_KOTHAY_PROKASH]: "EK_KOTHAY_PROKASH",
  [QUESTION_TYPES.SYNONYM]: "SYNONYM",
  [QUESTION_TYPES.SADHU_TO_CHOLITO]: "SADHU_TO_CHOLITO",
  [QUESTION_TYPES.POD_NIRNOY]: "POD_NIRNOY",
  [QUESTION_TYPES.VERB_TENSE]: "VERB_TENSE",
  [QUESTION_TYPES.FORM_FILLUP]: "FORM_FILLUP",
  [QUESTION_TYPES.FORM_FILLING]: "FORM_FILLUP",
  [QUESTION_TYPES.SHUDDHO_ASHUDDHO]: "SHUDDHO_ASHUDDHO",
  [QUESTION_TYPES.DAN_BAM_MILKORON]: "DAN_BAM_MILKORON",
  [QUESTION_TYPES.MATH_QUESTION]: "MATH_QUESTION",
  [QUESTION_TYPES.GRAMMAR_QUESTION]: "GRAMMAR_QUESTION",
}

type AvailableQuestionsFilterInput = Pick<
  GetAvailableQuestionsInput,
  | "subjectId"
  | "chapterId"
  | "questionTypeId"
  | "category"
  | "difficulty"
  | "search"
  | "board"
  | "source"
  | "excludePaperId"
  | "distributionId"
  | "mcqType"
  | "ownership"
>

const EXCLUDED_PAPER_QUESTION_SELECT = {
  distributionId: true,
  selectedSubQuestionIds: true,
  mcqId: true,
  cqId: true,
  csId: true,
  pbqId: true,
  shortAnswerId: true,
  paragraphId: true,
  thoughtExpansionId: true,
  letterId: true,
  applicationId: true,
  emailId: true,
  summaryId: true,
  essenceId: true,
  poemEssenceId: true,
  proseEssenceId: true,
  poemId: true,
  essayId: true,
  newsReportId: true,
  partsOfSpeechId: true,
  rightFormOfVerbId: true,
  changingSentenceId: true,
  tagQuestionId: true,
  suffixPrefixId: true,
  appropriatePrepositionId: true,
  connectorId: true,
  fillInTheBlanksWithCluesId: true,
  fillInTheBlanksWithoutCluesId: true,
  substitutionTableId: true,
  punctuationId: true,
  shortCompositionId: true,
  descriptiveQuestionId: true,
  shortQuestionId: true,
  makeQuestionId: true,
  wordMeaningId: true,
  numberInWordsId: true,
  makeSentencesId: true,
  oppositeWordId: true,
  genderChangeId: true,
  juktobornoId: true,
  ekKothayProkashId: true,
  synonymId: true,
  sadhuToCholitoId: true,
  podNirnoyId: true,
  verbTenseId: true,
  formFillupId: true,
  shuddhoAshuddhoId: true,
  danBamMilkoronId: true,
  mathQuestionId: true,
  grammarQuestionId: true,
  rearrangeId: true,
  seenComprehensionId: true,
  unseenComprehensionId: true,
  poemQuestionId: true,
  storyQuestionId: true,
  storyId: true,
  dialogueId: true,
} as const

const NO_CHAPTER_FILTER_CATEGORIES = new Set([
  "APPLICATION",
  "EMAIL",
  "DIALOGUE",
  "LETTER",
  "SUMMARY",
  "ESSENCE",
  "POEM",
  "THOUGHT_EXPANSION",
  "NEWS_REPORT",
  "ESSAY",
  "SUBSTITUTION_TABLE",
  "CHANGING_SENTENCES",
  "PUNCTUATION",
])

const ACADEMIC_CHAPTER_CATEGORIES = new Set([
  "PARAGRAPH",
  "PBQ",
  "PARTS_OF_SPEECH",
  "FILL_IN_THE_BLANKS_WITH_CLUES",
  "FILL_IN_THE_BLANKS_WITHOUT_CLUES",
  "WORD_MEANING",
  "MAKE_SENTENCES",
  "OPPOSITE_WORD",
  "GENDER_CHANGE",
  "JUKTOBORNO",
  "EK_KOTHAY_PROKASH",
  "SYNONYM",
  "SADHU_TO_CHOLITO",
  "POD_NIRNOY",
  "VERB_TENSE",
  "FORM_FILLUP",
  "FORM_FILLING",
  "SHUDDHO_ASHUDDHO",
  "DAN_BAM_MILKORON",
  "REARRANGE",
  "TAG_QUESTION",
  "SUFFIX_PREFIX",
  "APPROPRIATE_PREPOSITION",
  "CONNECTOR",
  "POEM_ESSENCE",
  "PROSE_ESSENCE",
  "SHORT_QUESTION",
  "MAKE_QUESTION",
  "DESCRIPTIVE_QUESTION",
  "SEEN_COMPREHENSION_1",
  "SEEN_COMPREHENSION_2",
  "UNSEEN_COMPREHENSION",
  "POEM_QUESTION",
  "STORY_QUESTION",
  "STORY",
])

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = items[i]!
    items[i] = items[j]!
    items[j] = temp
  }
  return items
}

async function resolveAvailableQuestionsContext(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: AvailableQuestionsFilterInput,
  tenantId?: string,
) {
  const { subjectId, chapterId, questionTypeId, category, difficulty, search, board, source, excludePaperId, distributionId, mcqType } = input
  const ownership = input.ownership || "ALL"

  // 1. Build exclusion set and resolve category in parallel
  const exclusionPromise = excludePaperId
    ? tenantDb.questionPaperQuestion.findMany({
      where: { questionPaperId: excludePaperId },
      select: EXCLUDED_PAPER_QUESTION_SELECT,
    })
    : Promise.resolve([])

  const categoryPromise = (async () => {
    let effectiveCategory = category
    if ((!effectiveCategory || effectiveCategory === QUESTION_TYPE_CODES.MCQ) && questionTypeId && questionTypeId !== "all" && questionTypeId !== "All") {
      const qt = await db.questionType.findUnique({ where: { id: questionTypeId }, select: { nameEn: true, nameBn: true, label: true } })
      if (qt) {
        const norm = normalizeQuestionTypeName(qt.nameEn) || normalizeQuestionTypeName(qt.nameBn) || normalizeQuestionTypeName(qt.label)
        if (norm && NORMALIZED_TO_CATEGORY[norm]) {
          effectiveCategory = NORMALIZED_TO_CATEGORY[norm] as any
        }
      }
    }
    return effectiveCategory
  })()

  const [existingQuestions, resolvedCategory] = await Promise.all([exclusionPromise, categoryPromise])
  const effectiveCategory = resolvedCategory || "MCQ"

  const excludedIds = new Map<string, Set<string>>()
  const seenCompAssignedSubQuestions = new Map<string, Set<string>>()

  for (const q of existingQuestions as any[]) {
    const compId = q.seenComprehensionId || q.unseenComprehensionId
    if (compId) {
      if (!seenCompAssignedSubQuestions.has(compId)) {
        seenCompAssignedSubQuestions.set(compId, new Set())
      }
      if (Array.isArray(q.selectedSubQuestionIds)) {
        for (const subId of q.selectedSubQuestionIds) {
          seenCompAssignedSubQuestions.get(compId)!.add(subId)
        }
      }
    }

    for (const [field, value] of Object.entries(q)) {
      if (field === "distributionId" || field === "selectedSubQuestionIds") continue
      if (value) {
        // If distributionId is specified, only exclude comprehension if already in THIS distribution
        if ((field === "seenComprehensionId" || field === "unseenComprehensionId") && distributionId && q.distributionId !== distributionId) {
          continue
        }
        if (!excludedIds.has(field)) excludedIds.set(field, new Set())
        excludedIds.get(field)!.add(value as string)
      }
    }
  }

  // 2. Look up config for this category
  const config = CATEGORY_QUERY_CONFIG[effectiveCategory] || CATEGORY_QUERY_CONFIG.MCQ!

  // 3. Build common where clause
  const where: any = {
    subjectId,
    deletedAt: null,
  }
  if (config.hasIsActive) where.isActive = true
  if (chapterId && chapterId !== "all" && chapterId !== "All") where.chapterId = chapterId
  if (difficulty && difficulty !== "all" && difficulty !== "All") where.difficulty = difficulty
  if (source && source !== "all" && source !== "All") {
    where.source = source
  }
  if ((effectiveCategory === "MCQ" || !effectiveCategory || config.model === "mcq") && mcqType && mcqType !== "all" && mcqType !== "All") {
    if (mcqType === "SINGLE") {
      where.type = { in: ["SINGLE", "GENERAL"] }
    } else if (mcqType === "MULTIPLE") {
      where.type = { in: ["MULTIPLE", "MULTIPLE_COMPLETION"] }
    } else if (mcqType === "COMBINED") {
      where.type = { in: ["COMBINED", "CONTEXTUAL"] }
    } else {
      where.type = mcqType
    }
  }

  if (NO_CHAPTER_FILTER_CATEGORIES.has(effectiveCategory)) {
    delete where.chapterId
  }

  if (ACADEMIC_CHAPTER_CATEGORIES.has(effectiveCategory)) {
    if (chapterId && chapterId !== "all" && chapterId !== "All") {
      where.academicChapterId = chapterId
    }
    delete where.chapterId
  }

  if (board && board !== "all" && board !== "All") {
    const refModelDelegate = (db as any)[config.model]
    if (refModelDelegate) {
      where.reference = await resolveReferenceFilter(refModelDelegate, board, where)
    }
  }

  if (effectiveCategory === "SEEN_COMPREHENSION_1" || effectiveCategory === "SEEN_COMPREHENSION_2") {
    where.comprehensionType = effectiveCategory
  }

  if (effectiveCategory === "APPLICATION" || effectiveCategory === "LETTER") {
    if (questionTypeId && questionTypeId !== "all" && questionTypeId !== "All") {
      const matchWord = effectiveCategory === "APPLICATION" ? "app" : "letter"
      const matchWordBn = effectiveCategory === "APPLICATION" ? "আবেদন" : "পত্র"
      const altWordBn = effectiveCategory === "APPLICATION" ? "দরখাস্ত" : "চিঠি"
      const relatedQts = await db.questionType.findMany({
        where: {
          OR: [
            { nameEn: { contains: matchWord, mode: "insensitive" } },
            { nameBn: { contains: matchWordBn } },
            { nameBn: { contains: altWordBn } },
          ],
        },
        select: { id: true },
      })
      const relatedIds = relatedQts.map((q) => q.id)
      relatedIds.push(questionTypeId)
      where.questionTypeId = { in: Array.from(new Set(relatedIds)) }
    }
  } else if (!config.fallbackWithoutTypeFilter && questionTypeId && questionTypeId !== "all" && questionTypeId !== "All") {
    where.questionTypeId = questionTypeId
  }

  // 4. Build search filter and scope conditions safely using AND
  let scopeCondition: any
  if (ownership === "OWN") {
    scopeCondition = tenantId
      ? { isGlobal: false, tenantId }
      : { isGlobal: false }
  } else if (ownership === "GLOBAL") {
    scopeCondition = { isGlobal: true }
  } else {
    scopeCondition = tenantId
      ? { OR: [{ isGlobal: true }, { tenantId, isGlobal: false }] }
      : { isGlobal: true }
  }

  const andClauses: any[] = [scopeCondition]

  if (search && search.trim()) {
    const trimmed = search.trim()
    if (config.model === "rearrange") {
      andClauses.push({
        OR: [
          { options: { has: trimmed } },
          { answerKey: { contains: trimmed, mode: "insensitive" } },
          { source: { contains: trimmed, mode: "insensitive" } },
        ],
      })
    } else if (config.model === "tagQuestion") {
      andClauses.push({
        OR: [
          { options: { has: trimmed } },
          { reference: { has: trimmed } },
          { source: { contains: trimmed, mode: "insensitive" } },
        ],
      })
    } else if (config.model === "suffixPrefix" || config.model === "appropriatePreposition" || config.model === "connector" || config.model === "punctuation") {
      andClauses.push({
        OR: [
          { content: { contains: trimmed, mode: "insensitive" } },
          { options: { has: trimmed } },
          { reference: { has: trimmed } },
          { source: { contains: trimmed, mode: "insensitive" } },
        ],
      })
    } else if (config.searchFields.length === 1) {
      where[config.searchFields[0]!] = { contains: trimmed, mode: "insensitive" }
    } else {
      andClauses.push({
        OR: config.searchFields.map((field) => ({
          [field]: { contains: trimmed, mode: "insensitive" },
        })),
      })
    }
  }

  where.AND = andClauses

  const model = (db as any)[config.model]
  const excludedSet = excludedIds.get(config.excludedIdField) || new Set<string>()

  return {
    effectiveCategory,
    config,
    model,
    where,
    excludedSet,
    seenCompAssignedSubQuestions,
  }
}

async function runWithFilterFallbacks<T>(
  where: any,
  config: CategoryQueryConfig,
  executor: () => Promise<T>,
  isEmpty: (result: T) => boolean,
): Promise<T> {
  let result = await executor()

  if (isEmpty(result) && (config.fallbackWithoutTypeFilter || where.questionTypeId) && where.questionTypeId) {
    delete where.questionTypeId
    result = await executor()
  }

  if (isEmpty(result) && where.isActive !== undefined) {
    delete where.isActive
    result = await executor()
  }

  return result
}

async function mapAvailableQuestionItems(
  db: PrismaClient,
  items: any[],
  excludedSet: Set<string>,
  seenCompAssignedSubQuestions: Map<string, Set<string>>,
  actorId?: string,
  tenantId?: string,
) {
  const hasPaidSubscription = await hasActivePaidSubscription(db, tenantId)

  return items.map((item: any) =>
    sanitizeQuestionForTenant(
      {
        ...item,
        chapter: item.academicChapter || item.chapter,
        chapterId: item.academicChapterId || item.chapterId,
        isAssigned: excludedSet.has(item.id),
        assignedSubQuestionIds: seenCompAssignedSubQuestions.has(item.id)
          ? Array.from(seenCompAssignedSubQuestions.get(item.id)!)
          : [],
      },
      {
        hasPaidSubscription,
        tenantId,
        userId: actorId,
      },
    ),
  )
}

export async function getAvailableQuestions(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: GetAvailableQuestionsInput,
  actorId?: string,
  tenantId?: string
) {
  const { chapterId, category, search, board, source, page, limit, sort } = input

  const sortOrder: "asc" | "desc" = sort === "oldest" ? "asc" : "desc"
  const resolvedPage = page && page > 0 ? page : 1
  const hasNarrowingFilter = Boolean(
    (chapterId && chapterId !== "all" && chapterId !== "All") ||
      (board && board !== "all" && board !== "All") ||
      (source && source !== "all" && source !== "All") ||
      (search && search.trim().length > 0),
  )

  enforcePaginationDepth({ page: resolvedPage, hasNarrowingFilter })
  await trackQuestionAccessAnomaly(db, {
    tenantId,
    userId: actorId,
    page: resolvedPage,
    category: category || "MCQ",
    hasSearchFilter: hasNarrowingFilter,
  })

  const {
    effectiveCategory,
    config,
    model,
    where,
    excludedSet,
    seenCompAssignedSubQuestions,
  } = await resolveAvailableQuestionsContext(db, tenantDb, input, tenantId)

  const resolvedLimit = Math.min(limit && limit > 0 ? limit : 20, 30)
  const skip = (resolvedPage - 1) * resolvedLimit

  const { totalItems, items } = await runWithFilterFallbacks(
    where,
    config,
    async () => {
      let count = 0
      try {
        count = await model.count({ where })
      } catch {
        count = 0
      }
      const rows = await model.findMany({
        where,
        skip,
        take: resolvedLimit,
        include: config.includes,
        orderBy: { createdAt: sortOrder },
      })
      return { totalItems: count, items: rows }
    },
    (res) => res.items.length === 0,
  )

  const sanitizedItems = await mapAvailableQuestionItems(
    db,
    items,
    excludedSet,
    seenCompAssignedSubQuestions,
    actorId,
    tenantId,
  )
  const totalPages = Math.max(1, Math.ceil(totalItems / resolvedLimit))

  return {
    category: effectiveCategory,
    items: sanitizedItems,
    totalItems,
    page: resolvedPage,
    limit: resolvedLimit,
    totalPages,
    hasNextPage: resolvedPage < totalPages,
    hasPrevPage: resolvedPage > 1,
  }
}

export async function getRandomAvailableQuestions(
  db: PrismaClient,
  tenantDb: TenantPrismaClient,
  input: GetRandomAvailableQuestionsInput,
  actorId?: string,
  tenantId?: string,
) {
  const {
    effectiveCategory,
    config,
    model,
    where,
    excludedSet,
    seenCompAssignedSubQuestions,
  } = await resolveAvailableQuestionsContext(db, tenantDb, input, tenantId)

  if (input.bookmarkedIds !== undefined) {
    if (input.bookmarkedIds.length === 0) {
      return {
        category: effectiveCategory,
        items: [],
        totalEligible: 0,
      }
    }
    where.id = { in: input.bookmarkedIds }
  }

  const candidateRows = await runWithFilterFallbacks(
    where,
    config,
    () =>
      model.findMany({
        where,
        select: { id: true },
      }) as Promise<Array<{ id: string }>>,
    (rows) => rows.length === 0,
  )

  const candidateIds = candidateRows.map((row) => row.id)
  const currentId = input.currentQuestionId
  const unassignedIds = candidateIds.filter((id) => id !== currentId && !excludedSet.has(id))

  const eligibleIds =
    unassignedIds.length > 0
      ? unassignedIds
      : input.allowAssigned
        ? candidateIds.filter((id) => id !== currentId)
        : []

  if (eligibleIds.length === 0) {
    return {
      category: effectiveCategory,
      items: [],
      totalEligible: 0,
    }
  }

  const targetCount = Math.min(Math.max(1, input.count), eligibleIds.length)
  const skipSet = new Set(input.excludeQuestionIds || [])
  const freshIds = shuffleInPlace(eligibleIds.filter((id) => !skipSet.has(id)))
  const pickedIds = freshIds.slice(0, targetCount)

  if (pickedIds.length < targetCount) {
    const recycledIds = shuffleInPlace(eligibleIds.filter((id) => skipSet.has(id)))
    pickedIds.push(...recycledIds.slice(0, targetCount - pickedIds.length))
  }

  const fetchedRows: any[] = await model.findMany({
    where: { id: { in: pickedIds } },
    include: config.includes,
  })
  const rowById = new Map<string, any>(fetchedRows.map((row) => [row.id, row]))
  const orderedRows = pickedIds.map((id) => rowById.get(id)).filter(Boolean)

  const sanitizedItems = await mapAvailableQuestionItems(
    db,
    orderedRows,
    excludedSet,
    seenCompAssignedSubQuestions,
    actorId,
    tenantId,
  )

  return {
    category: effectiveCategory,
    items: sanitizedItems,
    totalEligible: eligibleIds.length,
  }
}

export async function getAvailableBoardYears(
  db: PrismaClient,
  input: {
    subjectId: string
    chapterId?: string
    questionTypeId?: string
    category?: string
  },
  actorId?: string,
  tenantId?: string
) {
  let effectiveCategory = input.category || "MCQ"
  if ((!effectiveCategory || effectiveCategory === QUESTION_TYPE_CODES.MCQ) && input.questionTypeId && input.questionTypeId !== "all" && input.questionTypeId !== "All") {
    const qt = await db.questionType.findUnique({ where: { id: input.questionTypeId }, select: { nameEn: true, nameBn: true, label: true } })
    if (qt) {
      const norm = normalizeQuestionTypeName(qt.nameEn) || normalizeQuestionTypeName(qt.nameBn) || normalizeQuestionTypeName(qt.label)
      if (norm && NORMALIZED_TO_CATEGORY[norm]) {
        effectiveCategory = NORMALIZED_TO_CATEGORY[norm] as any
      }
    }
  }

  const config = CATEGORY_QUERY_CONFIG[effectiveCategory] || CATEGORY_QUERY_CONFIG.MCQ!
  const modelName = config.model

  const where: any = {
    subjectId: input.subjectId,
    deletedAt: null,
    OR: tenantId
      ? [{ isGlobal: true }, { tenantId, isGlobal: false }]
      : [{ isGlobal: true }],
  }
  if (config.hasIsActive) {
    where.isActive = true
  }

  if (input.chapterId && input.chapterId !== "all" && input.chapterId !== "All") {
    if (["PARAGRAPH", "PBQ", "PARTS_OF_SPEECH", "FILL_IN_THE_BLANKS_WITH_CLUES", "FILL_IN_THE_BLANKS_WITHOUT_CLUES", "TAG_QUESTION", "SUFFIX_PREFIX", "APPROPRIATE_PREPOSITION", "CONNECTOR", "NUMBER_IN_WORDS", "WORD_MEANING", "MAKE_SENTENCES", "MAKE_QUESTION", "OPPOSITE_WORD", "GENDER_CHANGE", "SYNONYM", "SADHU_TO_CHOLITO", "POD_NIRNOY", "VERB_TENSE", "FORM_FILLUP", "FORM_FILLING", "SHUDDHO_ASHUDDHO", "DAN_BAM_MILKORON", "REARRANGE", "POEM_ESSENCE", "PROSE_ESSENCE", "SHORT_QUESTION", "DESCRIPTIVE_QUESTION"].includes(effectiveCategory)) {
      where.academicChapterId = input.chapterId
    } else if (!["APPLICATION", "EMAIL", "LETTER", "SUMMARY", "ESSENCE", "THOUGHT_EXPANSION", "NEWS_REPORT", "ESSAY", "SUBSTITUTION_TABLE", "CHANGING_SENTENCES", "PUNCTUATION"].includes(effectiveCategory)) {
      where.chapterId = input.chapterId
    }
  }

  const modelDelegate = (db as any)[modelName]
  if (!modelDelegate) return []

  const cacheKey = `board:${tenantId ?? "global"}:${input.subjectId}:${input.chapterId ?? "all"}:${input.questionTypeId ?? "all"}:${effectiveCategory}`
  const cached = filterFacetCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data
  }

  try {
    const records = await modelDelegate.findMany({
      where,
      select: { reference: true },
    })

    const countMap = new Map<string, number>()
    for (const r of records) {
      if (Array.isArray(r.reference)) {
        for (const ref of r.reference) {
          if (!ref) continue
          countMap.set(ref, (countMap.get(ref) || 0) + 1)
        }
      } else if (typeof r.reference === "string" && r.reference.trim()) {
        countMap.set(r.reference, (countMap.get(r.reference) || 0) + 1)
      }
    }

    const result = Array.from(countMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([rawRef, count]) => ({
        rawRef,
        count,
      }))
    filterFacetCache.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + FILTER_CACHE_TTL_MS,
    })
    return result
  } catch {
    return []
  }
}

export async function getAvailableSources(
  db: PrismaClient,
  input: {
    subjectId: string
    chapterId?: string
    questionTypeId?: string
    category?: string
  },
  actorId?: string,
  tenantId?: string
) {
  let effectiveCategory = input.category || "MCQ"
  if ((!effectiveCategory || effectiveCategory === QUESTION_TYPE_CODES.MCQ) && input.questionTypeId && input.questionTypeId !== "all" && input.questionTypeId !== "All") {
    const qt = await db.questionType.findUnique({ where: { id: input.questionTypeId }, select: { nameEn: true, nameBn: true, label: true } })
    if (qt) {
      const norm = normalizeQuestionTypeName(qt.nameEn) || normalizeQuestionTypeName(qt.nameBn) || normalizeQuestionTypeName(qt.label)
      if (norm && NORMALIZED_TO_CATEGORY[norm]) {
        effectiveCategory = NORMALIZED_TO_CATEGORY[norm] as any
      }
    }
  }

  const config = CATEGORY_QUERY_CONFIG[effectiveCategory] || CATEGORY_QUERY_CONFIG.MCQ!
  const modelName = config.model

  const where: any = {
    subjectId: input.subjectId,
    deletedAt: null,
    source: { not: null },
    OR: tenantId
      ? [{ isGlobal: true }, { tenantId, isGlobal: false }]
      : [{ isGlobal: true }],
  }
  if (config.hasIsActive) {
    where.isActive = true
  }

  if (input.chapterId && input.chapterId !== "all" && input.chapterId !== "All") {
    if (["PARAGRAPH", "PBQ", "PARTS_OF_SPEECH", "FILL_IN_THE_BLANKS_WITH_CLUES", "FILL_IN_THE_BLANKS_WITHOUT_CLUES", "TAG_QUESTION", "SUFFIX_PREFIX", "APPROPRIATE_PREPOSITION", "CONNECTOR", "NUMBER_IN_WORDS", "WORD_MEANING", "MAKE_SENTENCES", "MAKE_QUESTION", "OPPOSITE_WORD", "GENDER_CHANGE", "SYNONYM", "SADHU_TO_CHOLITO", "POD_NIRNOY", "VERB_TENSE", "FORM_FILLUP", "FORM_FILLING", "SHUDDHO_ASHUDDHO", "DAN_BAM_MILKORON", "POEM_ESSENCE", "PROSE_ESSENCE", "SHORT_QUESTION", "DESCRIPTIVE_QUESTION"].includes(effectiveCategory)) {
      where.academicChapterId = input.chapterId
    } else if (!["APPLICATION", "EMAIL", "LETTER", "SUMMARY", "ESSENCE", "POEM", "THOUGHT_EXPANSION", "NEWS_REPORT", "ESSAY", "SUBSTITUTION_TABLE", "CHANGING_SENTENCES", "PUNCTUATION"].includes(effectiveCategory)) {
      where.chapterId = input.chapterId
    }
  }

  const modelDelegate = (db as any)[modelName]
  if (!modelDelegate) return []

  const cacheKey = `source:${tenantId ?? "global"}:${input.subjectId}:${input.chapterId ?? "all"}:${input.questionTypeId ?? "all"}:${effectiveCategory}`
  const cached = filterFacetCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data
  }

  try {
    const records = await modelDelegate.findMany({
      where,
      select: { source: true },
    })

    const countMap = new Map<string, number>()
    for (const r of records) {
      const trimmed = r.source?.trim()
      if (!trimmed) continue
      countMap.set(trimmed, (countMap.get(trimmed) || 0) + 1)
    }

    const result = Array.from(countMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([rawSource, count]) => ({
        rawSource,
        count,
      }))
    filterFacetCache.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + FILTER_CACHE_TTL_MS,
    })
    return result
  } catch {
    return []
  }
}
