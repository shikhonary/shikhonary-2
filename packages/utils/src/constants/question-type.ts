/**
 * Strict type-safe Question Types configuration and utilities.
 */

export const QUESTION_TYPES = {
  MCQ: "MCQ",
  CQ: "CQ",
  SA: "SA",
  CS: "CS",
  PBQ: "Passage Based",
  PARAGRAPH: "Paragraph",
  LETTER: "Letter",
  APPLICATION: "Application",
  EMAIL: "Email",
  DIALOGUE: "Dialogue",
  SUMMARY: "Summary",
  ESSENCE: "Essence",
  POEM: "Poem",
  DESCRIPTIVE_QUESTION: "Descriptive Question",
  SHORT_QUESTION: "Short Question",
  THOUGHT_EXPANSION: "Thought Expansion",
  NEWS_REPORT: "News report",
  ESSAY: "Essay",
  PARTS_OF_SPEECH: "Parts of Speech",
  FILL_IN_THE_BLANKS_WITH_CLUES: "Fill in the Blanks with Clues",
  FILL_IN_THE_BLANKS_WITHOUT_CLUES: "Fill in the Blanks without Clues",
  RIGHT_FORM_OF_VERBS: "Right Form of Verbs",
  CHANGING_SENTENCES: "Changing Sentences",
  TAG_QUESTION: "Tag Question",
  SUFFIX_PREFIX: "Suffix and Prefix",
  APPROPRIATE_PREPOSITION: "Appropriate Preposition",
  CONNECTOR: "Connector",
  SUBSTITUTION_TABLE: "Substitution Table",
  PUNCTUATION: "Punctuation and Capitalization",
  SHORT_COMPOSITION: "Short Composition",
  MAKE_SENTENCES: "Make Sentences",
  OPPOSITE_WORD: "Opposite Word",
  JUKTOBORNO: "Juktoborno",
  EK_KOTHAY_PROKASH: "Ek Kothay Prokash",
  NUMBER_IN_WORDS: "Number in Words",
  WORD_MEANING: "Word Meaning",
  GENDER_CHANGE: "Gender Change",
  SYNONYM: "Synonym",
  POEM_ESSENCE: "Poem Essence",
  PROSE_ESSENCE: "Prose Essence",
  SADHU_TO_CHOLITO: "Sadhu to Cholito",
  POD_NIRNOY: "Pod Nirnoy",
  VERB_TENSE: "Verb Tense",
  MAKE_QUESTION: "Make Question",
  FORM_FILLUP: "Form Fillup",
  FORM_FILLING: "Form Filling",
  SHUDDHO_ASHUDDHO: "Shuddho Ashuddho",
  DAN_BAM_MILKORON: "Dan Bam Milkoron",
  MATH_QUESTION: "Math Question",
  GRAMMAR_QUESTION: "Grammar Question",
  SEEN_COMPREHENSION_1: "Seen Comprehension 1",
  SEEN_COMPREHENSION_2: "Seen Comprehension 2",
  UNSEEN_COMPREHENSION: "Unseen Comprehension",
  POEM_QUESTION: "Poem Question",
  STORY_QUESTION: "Story Question",
  STORY: "Story",
  REARRANGE: "Rearrange",
} as const

export type QuestionTypeName = (typeof QUESTION_TYPES)[keyof typeof QUESTION_TYPES]

export const SEEN_COMPREHENSION_TYPES = {
  SEEN_COMPREHENSION_1: "SEEN_COMPREHENSION_1",
  SEEN_COMPREHENSION_2: "SEEN_COMPREHENSION_2",
} as const

export type SeenComprehensionType =
  (typeof SEEN_COMPREHENSION_TYPES)[keyof typeof SEEN_COMPREHENSION_TYPES]

export const COMPREHENSION_ITEM_TYPES = {
  MCQ: "MCQ",
  SHORT_ANSWER: "SHORT_ANSWER",
  FILL_IN_THE_GAP: "FILL_IN_THE_GAP",
  FILL_IN_THE_BLANKS: "FILL_IN_THE_BLANKS",
  INFORMATION_TRANSFER: "INFORMATION_TRANSFER",
  FLOW_CHART: "FLOW_CHART",
  TRUE_FALSE: "TRUE_FALSE",
  MATCHING: "MATCHING",
  SUMMARY: "SUMMARY",
} as const

export type ComprehensionItemType =
  (typeof COMPREHENSION_ITEM_TYPES)[keyof typeof COMPREHENSION_ITEM_TYPES]

export interface ComprehensionTypeMarkRule {
  count: number
  marksPerItem: number
}

export type SeenComprehensionMarkDistribution = Record<
  string,
  ComprehensionTypeMarkRule
>

export function normalizeComprehensionItemType(type?: string | null): string {
  if (!type) return COMPREHENSION_ITEM_TYPES.SHORT_ANSWER
  const upper = String(type).trim().toUpperCase()
  if (upper === "FILL_IN_THE_BLANKS") return COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP
  return upper
}

/**
 * Parses a structured Seen Comprehension markDistribution object of shape:
 * { MCQ: { count: 7, marksPerItem: 1 }, SHORT_ANSWER: { count: 5, marksPerItem: 2 }, ... }
 * Returns null if the input is empty or uses the legacy flat { a: 7, b: 10, c: 5 } format.
 */
export function parseSeenComprehensionMarkDistribution(
  raw: unknown
): SeenComprehensionMarkDistribution | null {
  if (raw === null || raw === undefined) return null

  let parsed: unknown = raw
  if (typeof parsed === "string") {
    const trimmed = parsed.trim()
    if (!trimmed) return null
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return null
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null
  }

  const result: SeenComprehensionMarkDistribution = {}
  let hasStructuredEntry = false

  for (const [rawKey, rawVal] of Object.entries(parsed as Record<string, unknown>)) {
    if (rawVal && typeof rawVal === "object" && !Array.isArray(rawVal)) {
      const obj = rawVal as Record<string, unknown>
      const count = Number(obj.count)
      const marksPerItem = Number(obj.marksPerItem ?? obj.mark ?? 1)
      if (Number.isFinite(count) && count > 0 && Number.isFinite(marksPerItem) && marksPerItem > 0) {
        const key = normalizeComprehensionItemType(rawKey)
        result[key] = { count: Math.round(count), marksPerItem }
        hasStructuredEntry = true
      }
    }
  }

  return hasStructuredEntry ? result : null
}

/**
 * Counts inline blanks in a content-based FILL_IN_THE_GAP passage
 * (e.g. "(a) _____ ... (b) _____" or "_____").
 */
export function countFillInTheGapBlanks(text?: string | null): number {
  if (!text) return 0
  const labeledMatches = text.match(/\([a-zA-Z0-9]+\)\s*(?:_{2,}|\.{3,}|—+)/g)
  if (labeledMatches && labeledMatches.length > 0) return labeledMatches.length
  const blankMatches = text.match(/_{3,}/g)
  return blankMatches ? blankMatches.length : 0
}

/**
 * Returns true when a FILL_IN_THE_GAP group is stored as a single content-based
 * passage containing multiple inline blanks rather than separate sentence items.
 */
export function isContentBasedFillInTheGap(
  items: Array<{ type?: string | null; itemLabel?: string | null; question?: string | null }>
): boolean {
  if (items.length !== 1) return false
  const item = items[0]
  if (!item) return false
  const t = normalizeComprehensionItemType(item.type)
  if (t !== COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP) return false
  return !item.itemLabel || countFillInTheGapBlanks(item.question) >= 2
}

export const QUESTION_TYPE_CODES = {
  MCQ: "MCQ",
  CQ: "CQ",
  SA: "SA",
  CS: "CS",
  PBQ: "PBQ",
  PARAGRAPH: "PARAGRAPH",
  LETTER: "LETTER",
  APPLICATION: "APPLICATION",
  EMAIL: "EMAIL",
  DIALOGUE: "DIALOGUE",
  SUMMARY: "SUMMARY",
  ESSENCE: "ESSENCE",
  POEM: "POEM",
  DESCRIPTIVE_QUESTION: "DESCRIPTIVE_QUESTION",
  SHORT_QUESTION: "SHORT_QUESTION",
  THOUGHT_EXPANSION: "THOUGHT_EXPANSION",
  NEWS_REPORT: "NEWS_REPORT",
  ESSAY: "ESSAY",
  PARTS_OF_SPEECH: "PARTS_OF_SPEECH",
  FILL_IN_THE_BLANKS_WITH_CLUES: "FILL_IN_THE_BLANKS_WITH_CLUES",
  FILL_IN_THE_BLANKS_WITHOUT_CLUES: "FILL_IN_THE_BLANKS_WITHOUT_CLUES",
  RIGHT_FORM_OF_VERBS: "RIGHT_FORM_OF_VERBS",
  CHANGING_SENTENCES: "CHANGING_SENTENCES",
  TAG_QUESTION: "TAG_QUESTION",
  SUFFIX_PREFIX: "SUFFIX_PREFIX",
  APPROPRIATE_PREPOSITION: "APPROPRIATE_PREPOSITION",
  CONNECTOR: "CONNECTOR",
  SUBSTITUTION_TABLE: "SUBSTITUTION_TABLE",
  PUNCTUATION: "PUNCTUATION",
  SHORT_COMPOSITION: "SHORT_COMPOSITION",
  MAKE_SENTENCES: "MAKE_SENTENCES",
  OPPOSITE_WORD: "OPPOSITE_WORD",
  JUKTOBORNO: "JUKTOBORNO",
  EK_KOTHAY_PROKASH: "EK_KOTHAY_PROKASH",
  NUMBER_IN_WORDS: "NUMBER_IN_WORDS",
  WORD_MEANING: "WORD_MEANING",
  GENDER_CHANGE: "GENDER_CHANGE",
  SYNONYM: "SYNONYM",
  POEM_ESSENCE: "POEM_ESSENCE",
  PROSE_ESSENCE: "PROSE_ESSENCE",
  SADHU_TO_CHOLITO: "SADHU_TO_CHOLITO",
  POD_NIRNOY: "POD_NIRNOY",
  VERB_TENSE: "VERB_TENSE",
  MAKE_QUESTION: "MAKE_QUESTION",
  FORM_FILLUP: "FORM_FILLUP",
  FORM_FILLING: "FORM_FILLING",
  SHUDDHO_ASHUDDHO: "SHUDDHO_ASHUDDHO",
  DAN_BAM_MILKORON: "DAN_BAM_MILKORON",
  MATH_QUESTION: "MATH_QUESTION",
  GRAMMAR_QUESTION: "GRAMMAR_QUESTION",
  SEEN_COMPREHENSION_1: "SEEN_COMPREHENSION_1",
  SEEN_COMPREHENSION_2: "SEEN_COMPREHENSION_2",
  UNSEEN_COMPREHENSION: "UNSEEN_COMPREHENSION",
  POEM_QUESTION: "POEM_QUESTION",
  STORY_QUESTION: "STORY_QUESTION",
  STORY: "STORY",
  REARRANGE: "REARRANGE",
} as const

export type QuestionTypeCode = (typeof QUESTION_TYPE_CODES)[keyof typeof QUESTION_TYPE_CODES]

export interface QuestionTypeDefinition {
  nameEn: QuestionTypeName
  nameBn: string
  code: QuestionTypeCode
  defaultMark?: number
  defaultPosition?: number
}

export const QUESTION_TYPE_MAP: Record<QuestionTypeName, QuestionTypeDefinition> = {
  [QUESTION_TYPES.MCQ]: {
    nameEn: QUESTION_TYPES.MCQ,
    nameBn: "বহুনির্বাচনি",
    code: QUESTION_TYPE_CODES.MCQ,
    defaultMark: 1,
    defaultPosition: 3,
  },
  [QUESTION_TYPES.CQ]: {
    nameEn: QUESTION_TYPES.CQ,
    nameBn: "সৃজনশীল",
    code: QUESTION_TYPE_CODES.CQ,
    defaultMark: 10,
    defaultPosition: 1,
  },
  [QUESTION_TYPES.SA]: {
    nameEn: QUESTION_TYPES.SA,
    nameBn: "সংক্ষিপ্ত-উত্তর",
    code: QUESTION_TYPE_CODES.SA,
    defaultMark: 2,
    defaultPosition: 2,
  },
  [QUESTION_TYPES.CS]: {
    nameEn: QUESTION_TYPES.CS,
    nameBn: "সহপাঠ অংশ প্রশ্ন",
    code: QUESTION_TYPE_CODES.CS,
    defaultMark: 10,
    defaultPosition: 2,
  },
  [QUESTION_TYPES.PBQ]: {
    nameEn: QUESTION_TYPES.PBQ,
    nameBn: "অনুচ্ছেদভিত্তিক প্রশ্ন",
    code: QUESTION_TYPE_CODES.PBQ,
    defaultMark: 10,
    defaultPosition: 3,
  },
  [QUESTION_TYPES.PARAGRAPH]: {
    nameEn: QUESTION_TYPES.PARAGRAPH,
    nameBn: "অনুচ্ছেদ",
    code: QUESTION_TYPE_CODES.PARAGRAPH,
    defaultMark: 10,
    defaultPosition: 1,
  },
  [QUESTION_TYPES.LETTER]: {
    nameEn: QUESTION_TYPES.LETTER,
    nameBn: "চিঠি",
    code: QUESTION_TYPE_CODES.LETTER,
    defaultMark: 10,
    defaultPosition: 2,
  },
  [QUESTION_TYPES.APPLICATION]: {
    nameEn: QUESTION_TYPES.APPLICATION,
    nameBn: "আবেদন পত্র",
    code: QUESTION_TYPE_CODES.APPLICATION,
    defaultMark: 10,
    defaultPosition: 3,
  },
  [QUESTION_TYPES.EMAIL]: {
    nameEn: QUESTION_TYPES.EMAIL,
    nameBn: "ই-মেইল (Email)",
    code: QUESTION_TYPE_CODES.EMAIL,
    defaultMark: 10,
    defaultPosition: 4,
  },
  [QUESTION_TYPES.SUMMARY]: {
    nameEn: QUESTION_TYPES.SUMMARY,
    nameBn: "সারাংশ",
    code: QUESTION_TYPE_CODES.SUMMARY,
    defaultMark: 10,
    defaultPosition: 4,
  },
  [QUESTION_TYPES.ESSENCE]: {
    nameEn: QUESTION_TYPES.ESSENCE,
    nameBn: "সারমর্ম",
    code: QUESTION_TYPE_CODES.ESSENCE,
    defaultMark: 10,
    defaultPosition: 5,
  },
  [QUESTION_TYPES.POEM]: {
    nameEn: QUESTION_TYPES.POEM,
    nameBn: "কবিতা",
    code: QUESTION_TYPE_CODES.POEM,
    defaultMark: 10,
    defaultPosition: 16,
  },
  [QUESTION_TYPES.DESCRIPTIVE_QUESTION]: {
    nameEn: QUESTION_TYPES.DESCRIPTIVE_QUESTION,
    nameBn: "রচনামূলক প্রশ্ন",
    code: QUESTION_TYPE_CODES.DESCRIPTIVE_QUESTION,
    defaultMark: 10,
    defaultPosition: 18,
  },
  [QUESTION_TYPES.SHORT_QUESTION]: {
    nameEn: QUESTION_TYPES.SHORT_QUESTION,
    nameBn: "সংক্ষিপ্ত প্রশ্ন",
    code: QUESTION_TYPE_CODES.SHORT_QUESTION,
    defaultMark: 2,
    defaultPosition: 17,
  },
  [QUESTION_TYPES.THOUGHT_EXPANSION]: {
    nameEn: QUESTION_TYPES.THOUGHT_EXPANSION,
    nameBn: "ভাব-সম্প্রসারণ",
    code: QUESTION_TYPE_CODES.THOUGHT_EXPANSION,
    defaultMark: 10,
    defaultPosition: 6,
  },
  [QUESTION_TYPES.NEWS_REPORT]: {
    nameEn: QUESTION_TYPES.NEWS_REPORT,
    nameBn: "সংবাদ প্রতিবেদন",
    code: QUESTION_TYPE_CODES.NEWS_REPORT,
    defaultMark: 10,
    defaultPosition: 7,
  },
  [QUESTION_TYPES.ESSAY]: {
    nameEn: QUESTION_TYPES.ESSAY,
    nameBn: "রচনা",
    code: QUESTION_TYPE_CODES.ESSAY,
    defaultMark: 20,
    defaultPosition: 8,
  },
  [QUESTION_TYPES.PARTS_OF_SPEECH]: {
    nameEn: QUESTION_TYPES.PARTS_OF_SPEECH,
    nameBn: "পদ নির্ণয়",
    code: QUESTION_TYPE_CODES.PARTS_OF_SPEECH,
    defaultMark: 5,
    defaultPosition: 9,
  },
  [QUESTION_TYPES.FILL_IN_THE_BLANKS_WITH_CLUES]: {
    nameEn: QUESTION_TYPES.FILL_IN_THE_BLANKS_WITH_CLUES,
    nameBn: "শূন্যস্থান পূরণ (ক্লুসহ)",
    code: QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITH_CLUES,
    defaultMark: 5,
    defaultPosition: 10,
  },
  [QUESTION_TYPES.FILL_IN_THE_BLANKS_WITHOUT_CLUES]: {
    nameEn: QUESTION_TYPES.FILL_IN_THE_BLANKS_WITHOUT_CLUES,
    nameBn: "শূন্যস্থান পূরণ (ক্লু ছাড়া)",
    code: QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITHOUT_CLUES,
    defaultMark: 5,
    defaultPosition: 11,
  },
  [QUESTION_TYPES.RIGHT_FORM_OF_VERBS]: {
    nameEn: QUESTION_TYPES.RIGHT_FORM_OF_VERBS,
    nameBn: "ক্রিয়ার সঠিক রূপ (Right Form of Verbs)",
    code: QUESTION_TYPE_CODES.RIGHT_FORM_OF_VERBS,
    defaultMark: 5,
    defaultPosition: 11,
  },
  [QUESTION_TYPES.CHANGING_SENTENCES]: {
    nameEn: QUESTION_TYPES.CHANGING_SENTENCES,
    nameBn: "বাক্য রূপান্তর (Changing Sentences)",
    code: QUESTION_TYPE_CODES.CHANGING_SENTENCES,
    defaultMark: 5,
    defaultPosition: 12,
  },
  [QUESTION_TYPES.TAG_QUESTION]: {
    nameEn: QUESTION_TYPES.TAG_QUESTION,
    nameBn: "ট্যাগ কোয়েশ্চন (Tag Question)",
    code: QUESTION_TYPE_CODES.TAG_QUESTION,
    defaultMark: 5,
    defaultPosition: 13,
  },
  [QUESTION_TYPES.SUFFIX_PREFIX]: {
    nameEn: QUESTION_TYPES.SUFFIX_PREFIX,
    nameBn: "সাফিক্স ও প্রিফিক্স (Suffix & Prefix)",
    code: QUESTION_TYPE_CODES.SUFFIX_PREFIX,
    defaultMark: 5,
    defaultPosition: 14,
  },
  [QUESTION_TYPES.APPROPRIATE_PREPOSITION]: {
    nameEn: QUESTION_TYPES.APPROPRIATE_PREPOSITION,
    nameBn: "অ্যাপ্রোপ্রিয়েট প্রিপজিশন (Appropriate Preposition)",
    code: QUESTION_TYPE_CODES.APPROPRIATE_PREPOSITION,
    defaultMark: 5,
    defaultPosition: 15,
  },
  [QUESTION_TYPES.CONNECTOR]: {
    nameEn: QUESTION_TYPES.CONNECTOR,
    nameBn: "কানেক্টর (Connectors)",
    code: QUESTION_TYPE_CODES.CONNECTOR,
    defaultMark: 5,
    defaultPosition: 16,
  },
  [QUESTION_TYPES.SUBSTITUTION_TABLE]: {
    nameEn: QUESTION_TYPES.SUBSTITUTION_TABLE,
    nameBn: "প্রতিস্থাপন সারণি",
    code: QUESTION_TYPE_CODES.SUBSTITUTION_TABLE,
    defaultMark: 5,
    defaultPosition: 13,
  },
  [QUESTION_TYPES.PUNCTUATION]: {
    nameEn: QUESTION_TYPES.PUNCTUATION,
    nameBn: "বিরাম চিহ্ন ও ক্যাপিটালাইজেশন (Punctuation and Capitalization)",
    code: QUESTION_TYPE_CODES.PUNCTUATION,
    defaultMark: 5,
    defaultPosition: 14,
  },
  [QUESTION_TYPES.SHORT_COMPOSITION]: {
    nameEn: QUESTION_TYPES.SHORT_COMPOSITION,
    nameBn: "শর্ট কম্পোজিশন (Short Composition)",
    code: QUESTION_TYPE_CODES.SHORT_COMPOSITION,
    defaultMark: 10,
    defaultPosition: 15,
  },
  [QUESTION_TYPES.MAKE_SENTENCES]: {
    nameEn: QUESTION_TYPES.MAKE_SENTENCES,
    nameBn: "বাক্য গঠন",
    code: QUESTION_TYPE_CODES.MAKE_SENTENCES,
    defaultMark: 5,
    defaultPosition: 19,
  },
  [QUESTION_TYPES.OPPOSITE_WORD]: {
    nameEn: QUESTION_TYPES.OPPOSITE_WORD,
    nameBn: "বিপরীত শব্দ",
    code: QUESTION_TYPE_CODES.OPPOSITE_WORD,
    defaultMark: 5,
    defaultPosition: 20,
  },
  [QUESTION_TYPES.JUKTOBORNO]: {
    nameEn: QUESTION_TYPES.JUKTOBORNO,
    nameBn: "যুক্তবর্ণ",
    code: QUESTION_TYPE_CODES.JUKTOBORNO,
    defaultMark: 5,
    defaultPosition: 20,
  },
  [QUESTION_TYPES.EK_KOTHAY_PROKASH]: {
    nameEn: QUESTION_TYPES.EK_KOTHAY_PROKASH,
    nameBn: "এক কথায় প্রকাশ",
    code: QUESTION_TYPE_CODES.EK_KOTHAY_PROKASH,
    defaultMark: 5,
    defaultPosition: 20,
  },
  [QUESTION_TYPES.NUMBER_IN_WORDS]: {
    nameEn: QUESTION_TYPES.NUMBER_IN_WORDS,
    nameBn: "কথায় লেখ",
    code: QUESTION_TYPE_CODES.NUMBER_IN_WORDS,
    defaultMark: 5,
    defaultPosition: 20,
  },
  [QUESTION_TYPES.WORD_MEANING]: {
    nameEn: QUESTION_TYPES.WORD_MEANING,
    nameBn: "শব্দার্থ",
    code: QUESTION_TYPE_CODES.WORD_MEANING,
    defaultMark: 5,
    defaultPosition: 21,
  },
  [QUESTION_TYPES.GENDER_CHANGE]: {
    nameEn: QUESTION_TYPES.GENDER_CHANGE,
    nameBn: "লিঙ্গ পরিবর্তন",
    code: QUESTION_TYPE_CODES.GENDER_CHANGE,
    defaultMark: 5,
    defaultPosition: 22,
  },
  [QUESTION_TYPES.SYNONYM]: {
    nameEn: QUESTION_TYPES.SYNONYM,
    nameBn: "সমার্থক শব্দ",
    code: QUESTION_TYPE_CODES.SYNONYM,
    defaultMark: 5,
    defaultPosition: 23,
  },
  [QUESTION_TYPES.POEM_ESSENCE]: {
    nameEn: QUESTION_TYPES.POEM_ESSENCE,
    nameBn: "কবিতার মূলভাব",
    code: QUESTION_TYPE_CODES.POEM_ESSENCE,
    defaultMark: 5,
    defaultPosition: 24,
  },
  [QUESTION_TYPES.PROSE_ESSENCE]: {
    nameEn: QUESTION_TYPES.PROSE_ESSENCE,
    nameBn: "গদ্য অনুচ্ছেদের মূলভাব",
    code: QUESTION_TYPE_CODES.PROSE_ESSENCE,
    defaultMark: 5,
    defaultPosition: 25,
  },
  [QUESTION_TYPES.SADHU_TO_CHOLITO]: {
    nameEn: QUESTION_TYPES.SADHU_TO_CHOLITO,
    nameBn: "সাধুরীতি থেকে চলিত রীতি",
    code: QUESTION_TYPE_CODES.SADHU_TO_CHOLITO,
    defaultMark: 5,
    defaultPosition: 26,
  },
  [QUESTION_TYPES.POD_NIRNOY]: {
    nameEn: QUESTION_TYPES.POD_NIRNOY,
    nameBn: "পদ নির্ণয়",
    code: QUESTION_TYPE_CODES.POD_NIRNOY,
    defaultMark: 5,
    defaultPosition: 27,
  },
  [QUESTION_TYPES.VERB_TENSE]: {
    nameEn: QUESTION_TYPES.VERB_TENSE,
    nameBn: "ক্রিয়াপদের রূপ",
    code: QUESTION_TYPE_CODES.VERB_TENSE,
    defaultMark: 5,
    defaultPosition: 28,
  },
  [QUESTION_TYPES.MAKE_QUESTION]: {
    nameEn: QUESTION_TYPES.MAKE_QUESTION,
    nameBn: "প্রশ্ন তৈরিকরণ",
    code: QUESTION_TYPE_CODES.MAKE_QUESTION,
    defaultMark: 5,
    defaultPosition: 29,
  },
  [QUESTION_TYPES.FORM_FILLUP]: {
    nameEn: QUESTION_TYPES.FORM_FILLUP,
    nameBn: "ফরম পূরণ",
    code: QUESTION_TYPE_CODES.FORM_FILLUP,
    defaultMark: 5,
    defaultPosition: 30,
  },
  [QUESTION_TYPES.FORM_FILLING]: {
    nameEn: QUESTION_TYPES.FORM_FILLING,
    nameBn: "ফরম পূরণ",
    code: QUESTION_TYPE_CODES.FORM_FILLING,
    defaultMark: 5,
    defaultPosition: 30,
  },
  [QUESTION_TYPES.SHUDDHO_ASHUDDHO]: {
    nameEn: QUESTION_TYPES.SHUDDHO_ASHUDDHO,
    nameBn: "শুদ্ধ অশুদ্ধ নির্ণয়",
    code: QUESTION_TYPE_CODES.SHUDDHO_ASHUDDHO,
    defaultMark: 5,
    defaultPosition: 31,
  },
  [QUESTION_TYPES.DAN_BAM_MILKORON]: {
    nameEn: QUESTION_TYPES.DAN_BAM_MILKORON,
    nameBn: "ডান-বাম মিলকরণ",
    code: QUESTION_TYPE_CODES.DAN_BAM_MILKORON,
    defaultMark: 5,
    defaultPosition: 32,
  },
  [QUESTION_TYPES.MATH_QUESTION]: {
    nameEn: QUESTION_TYPES.MATH_QUESTION,
    nameBn: "গণিত প্রশ্ন",
    code: QUESTION_TYPE_CODES.MATH_QUESTION,
    defaultMark: 5,
    defaultPosition: 34,
  },
  [QUESTION_TYPES.GRAMMAR_QUESTION]: {
    nameEn: QUESTION_TYPES.GRAMMAR_QUESTION,
    nameBn: "ব্যাকরণ প্রশ্ন",
    code: QUESTION_TYPE_CODES.GRAMMAR_QUESTION,
    defaultMark: 5,
    defaultPosition: 33,
  },
  [QUESTION_TYPES.SEEN_COMPREHENSION_1]: {
    nameEn: QUESTION_TYPES.SEEN_COMPREHENSION_1,
    nameBn: "পঠিত অনুচ্ছেদ ১ (সিন প্যাসেজ ১)",
    code: QUESTION_TYPE_CODES.SEEN_COMPREHENSION_1,
    defaultMark: 15,
    defaultPosition: 35,
  },
  [QUESTION_TYPES.SEEN_COMPREHENSION_2]: {
    nameEn: QUESTION_TYPES.SEEN_COMPREHENSION_2,
    nameBn: "পঠিত অনুচ্ছেদ ২ (সিন প্যাসেজ ২)",
    code: QUESTION_TYPE_CODES.SEEN_COMPREHENSION_2,
    defaultMark: 10,
    defaultPosition: 36,
  },
  [QUESTION_TYPES.UNSEEN_COMPREHENSION]: {
    nameEn: QUESTION_TYPES.UNSEEN_COMPREHENSION,
    nameBn: "অপঠিত অনুচ্ছেদ (আনসিন প্যাসেজ)",
    code: QUESTION_TYPE_CODES.UNSEEN_COMPREHENSION,
    defaultMark: 15,
    defaultPosition: 37,
  },
  [QUESTION_TYPES.POEM_QUESTION]: {
    nameEn: QUESTION_TYPES.POEM_QUESTION,
    nameBn: "কবিতা প্রশ্ন (Poem Question)",
    code: QUESTION_TYPE_CODES.POEM_QUESTION,
    defaultMark: 2,
    defaultPosition: 38,
  },
  [QUESTION_TYPES.STORY_QUESTION]: {
    nameEn: QUESTION_TYPES.STORY_QUESTION,
    nameBn: "গল্প প্রশ্ন (Story Question)",
    code: QUESTION_TYPE_CODES.STORY_QUESTION,
    defaultMark: 2,
    defaultPosition: 39,
  },
  [QUESTION_TYPES.STORY]: {
    nameEn: QUESTION_TYPES.STORY,
    nameBn: "গল্প লিখন (Completing Story)",
    code: QUESTION_TYPE_CODES.STORY,
    defaultMark: 10,
    defaultPosition: 40,
  },
  [QUESTION_TYPES.DIALOGUE]: {
    nameEn: QUESTION_TYPES.DIALOGUE,
    nameBn: "সংলাপ (Dialogue)",
    code: QUESTION_TYPE_CODES.DIALOGUE,
    defaultMark: 10,
    defaultPosition: 41,
  },
  [QUESTION_TYPES.REARRANGE]: {
    nameEn: QUESTION_TYPES.REARRANGE,
    nameBn: "পুনর্বিন্যাস",
    code: QUESTION_TYPE_CODES.REARRANGE,
    defaultMark: 10,
    defaultPosition: 37,
  },
} as const

export const QUESTION_TYPE_OPTIONS = Object.values(QUESTION_TYPE_MAP).map((qt) => ({
  value: qt.nameEn,
  label: `${qt.nameEn} (${qt.nameBn})`,
  nameEn: qt.nameEn,
  nameBn: qt.nameBn,
  code: qt.code,
}))

/**
 * Type guard for QuestionTypeName
 */
export function isQuestionTypeName(value: unknown): value is QuestionTypeName {
  return typeof value === "string" && Object.values(QUESTION_TYPES).includes(value as QuestionTypeName)
}

/**
 * Returns the Bangla name for a given English question type name.
 */
export function getQuestionTypeNameBn(nameEn: QuestionTypeName): string {
  return QUESTION_TYPE_MAP[nameEn]?.nameBn ?? nameEn
}

/**
 * Normalizes any question type string (handling casing, abbreviations, synonyms, or db typos)
 * into a strictly typed QuestionTypeName.
 */
export function normalizeQuestionTypeName(raw?: string | null): QuestionTypeName | null {
  if (!raw) return null
  const trimmed = raw.trim()

  // Exact match
  if (isQuestionTypeName(trimmed)) {
    return trimmed
  }

  const lower = trimmed.toLowerCase()

  if (lower === "mcq" || lower.includes("multiple choice") || lower.includes("বহুনির্বাচনি")) {
    return QUESTION_TYPES.MCQ
  }
  if (lower === "cq" || lower.includes("creative") || lower.includes("সৃজনশীল")) {
    return QUESTION_TYPES.CQ
  }
  if (
    lower === "dq" ||
    lower === "descriptive" ||
    lower === "descriptive question" ||
    lower === "descriptivequestion" ||
    lower === "descriptive_question" ||
    lower.includes("descriptive") ||
    lower.includes("রচনামূলক")
  ) {
    return QUESTION_TYPES.DESCRIPTIVE_QUESTION
  }
  if (
    lower === "sq" ||
    lower === "short question" ||
    lower === "shortquestion" ||
    lower === "short_question" ||
    lower.includes("short question") ||
    lower.includes("সংক্ষিপ্ত প্রশ্ন")
  ) {
    return QUESTION_TYPES.SHORT_QUESTION
  }
  if (
    lower === "sa" ||
    lower === "short answer" ||
    lower.includes("short answer") ||
    (lower.includes("সংক্ষিপ্ত") && !lower.includes("প্রশ্ন") && !lower.includes("কম্পোজিশন"))
  ) {
    return QUESTION_TYPES.SA
  }
  if (
    lower === "thought expansion" ||
    lower === "thought_expansion" ||
    lower === "amplification" ||
    lower.includes("thought expansion") ||
    lower.includes("amplification") ||
    lower.includes("ভাব-সম্প্রসারণ") ||
    lower.includes("ভাবসম্প্রসারণ")
  ) {
    return QUESTION_TYPES.THOUGHT_EXPANSION
  }
  if (lower === "news report" || lower.includes("সংবাদ প্রতিবেদন")) {
    return QUESTION_TYPES.NEWS_REPORT
  }
  if (
    lower === "paragraph" ||
    (lower.includes("paragraph") && !lower.includes("based")) ||
    (lower.includes("অনুচ্ছেদ") &&
      !lower.includes("ভিত্তিক") &&
      !lower.includes("মূলভাব") &&
      !lower.includes("পঠিত"))
  ) {
    return QUESTION_TYPES.PARAGRAPH
  }
  if (lower === "essay" || lower.includes("রচনা")) {
    return QUESTION_TYPES.ESSAY
  }
  if (lower === "summary" || lower.includes("summary") || lower.includes("সারাংশ")) {
    return QUESTION_TYPES.SUMMARY
  }
  if (lower === "essence" || lower.includes("essence") || lower.includes("সারমর্ম")) {
    return QUESTION_TYPES.ESSENCE
  }
  if (lower === "email" || lower === "e-mail" || lower.includes("email") || lower.includes("e-mail") || lower.includes("ইমেইল") || lower.includes("ই-মেইল")) {
    return QUESTION_TYPES.EMAIL
  }
  if (lower === "dialogue" || lower === "dialog" || lower.includes("dialogue") || lower.includes("dialog") || lower.includes("সংলাপ") || lower.includes("ডায়ালগ") || lower.includes("ডায়ালগ")) {
    return QUESTION_TYPES.DIALOGUE
  }
  if (lower === "application" || lower.includes("application") || lower.includes("দরখাস্ত") || lower.includes("আবেদন")) {
    return QUESTION_TYPES.APPLICATION
  }
  if (lower === "letter" || lower.includes("letter") || lower.includes("চিঠি") || lower.includes("পত্র")) {
    return QUESTION_TYPES.LETTER
  }
  if (
    lower === "poem question" ||
    lower === "poem_question" ||
    lower.includes("poem question") ||
    lower.includes("poem_question") ||
    lower.includes("questions from poems") ||
    lower.includes("from poems") ||
    lower.includes("from the poems") ||
    lower.includes("কবিতার প্রশ্ন") ||
    lower.includes("কবিতা প্রশ্ন")
  ) {
    return QUESTION_TYPES.POEM_QUESTION
  }
  if (
    lower === "story question" ||
    lower === "story_question" ||
    lower.includes("story question") ||
    lower.includes("story_question") ||
    lower.includes("questions from stories") ||
    lower.includes("from stories") ||
    lower.includes("from the stories") ||
    lower.includes("গল্পের প্রশ্ন") ||
    lower.includes("গল্প প্রশ্ন")
  ) {
    return QUESTION_TYPES.STORY_QUESTION
  }
  if (
    lower === "story" ||
    lower === "completing story" ||
    lower === "completing_story" ||
    lower === "story writing" ||
    lower.includes("completing story") ||
    lower.includes("completing_story") ||
    lower.includes("story writing") ||
    lower.includes("story") ||
    lower.includes("গল্প লিখন") ||
    lower.includes("অসমাপ্ত গল্প") ||
    lower.includes("গল্প")
  ) {
    return QUESTION_TYPES.STORY
  }
  if (lower === "poem" || lower.includes("poem") || lower.includes("কবিতা")) {
    return QUESTION_TYPES.POEM
  }
  if (lower === "parts of speech" || lower === "parts_of_speech" || lower.includes("parts of speech") || lower.includes("পদ নির্ণয়") || lower.includes("পদ নির্নয়")) {
    return QUESTION_TYPES.PARTS_OF_SPEECH
  }
  if (
    lower === "fill in the blanks with clues" ||
    lower.includes("fill in the blanks with clues") ||
    lower.includes("with clues") ||
    lower.includes("words from the box") ||
    lower.includes("from the box") ||
    lower.includes("cloze test with clues") ||
    lower.includes("gap filling with clues") ||
    lower.includes("শূন্যস্থান পূরণ (ক্লুসহ)") ||
    lower.includes("ক্লুসহ")
  ) {
    return QUESTION_TYPES.FILL_IN_THE_BLANKS_WITH_CLUES
  }
  if (
    lower === "fill in the blanks without clues" ||
    lower.includes("fill in the blanks without clues") ||
    lower.includes("without clues") ||
    lower.includes("without clue") ||
    lower.includes("cloze test without clues") ||
    lower.includes("gap filling without clues") ||
    lower.includes("শূন্যস্থান পূরণ (ক্লু ছাড়া)") ||
    lower.includes("ক্লু ছাড়া") ||
    lower.includes("ক্লু ছাড়া")
  ) {
    return QUESTION_TYPES.FILL_IN_THE_BLANKS_WITHOUT_CLUES
  }
  if (
    lower === "right form of verbs" ||
    lower === "right form of verb" ||
    lower === "right forms of verbs" ||
    lower.includes("right form of verb") ||
    lower.includes("right forms of verb") ||
    lower.includes("correct form of verb") ||
    lower.includes("correct form of the verb") ||
    lower.includes("verbs given in the brackets") ||
    lower.includes("verbs in the bracket") ||
    lower.includes("verbs in brackets") ||
    lower.includes("ক্রিয়ার সঠিক রূপ") ||
    lower.includes("রাইট ফর্ম অফ ভার্ব")
  ) {
    return QUESTION_TYPES.RIGHT_FORM_OF_VERBS
  }
  if (
    lower === "changing sentences" ||
    lower === "changing sentence" ||
    lower === "transformation of sentences" ||
    lower === "transformation of sentence" ||
    lower.includes("changing sentence") ||
    lower.includes("change the following sentence") ||
    lower.includes("change the sentence") ||
    lower.includes("as directed in brackets") ||
    lower.includes("directed in bracket") ||
    lower.includes("directed in brackets") ||
    lower.includes("transformation of sentence") ||
    lower.includes("বাক্য রূপান্তর") ||
    lower.includes("বাক্য পরিবর্তন")
  ) {
    return QUESTION_TYPES.CHANGING_SENTENCES
  }
  if (
    lower === "tag question" ||
    lower === "tag questions" ||
    lower === "tag_question" ||
    lower === "tag_questions" ||
    lower.includes("tag question") ||
    lower.includes("ট্যাগ কোয়েশ্চন") ||
    lower.includes("ট্যাগ কোয়েশ্চন")
  ) {
    return QUESTION_TYPES.TAG_QUESTION
  }
  if (
    lower === "suffix and prefix" ||
    lower === "suffix & prefix" ||
    lower === "suffix-prefix" ||
    lower === "suffix prefix" ||
    lower === "suffix_prefix" ||
    lower === "suffixes and prefixes" ||
    lower.includes("suffix") ||
    lower.includes("prefix") ||
    lower.includes("সাফিক্স") ||
    lower.includes("প্রিফিক্স")
  ) {
    return QUESTION_TYPES.SUFFIX_PREFIX
  }
  if (
    lower === "appropriate preposition" ||
    lower === "appropriate prepositions" ||
    lower === "appropriate_preposition" ||
    lower === "preposition" ||
    lower === "prepositions" ||
    lower.includes("preposition") ||
    lower.includes("প্রিপজিশন")
  ) {
    return QUESTION_TYPES.APPROPRIATE_PREPOSITION
  }
  if (
    lower === "connector" ||
    lower === "connectors" ||
    lower === "sentence connector" ||
    lower === "sentence connectors" ||
    lower === "linking word" ||
    lower === "linking words" ||
    lower.includes("connector") ||
    lower.includes("কানেক্টর") ||
    lower.includes("বাক্য সংযোজক")
  ) {
    return QUESTION_TYPES.CONNECTOR
  }
  if (
    lower === "substitution table" ||
    lower.includes("substitution table") ||
    lower.includes("substitution") ||
    lower.includes("meaningful sentences from the following") ||
    lower.includes("প্রতিস্থাপন সারণি") ||
    lower.includes("সাবস্টিটিউশন")
  ) {
    return QUESTION_TYPES.SUBSTITUTION_TABLE
  }
  if (
    lower === "punctuation" ||
    lower === "punctuation and capitalization" ||
    lower === "punctuation and capital letters" ||
    lower === "capitalization" ||
    lower.includes("punctuation") ||
    lower.includes("capitalization") ||
    lower.includes("capital letter") ||
    lower.includes("capital letters") ||
    lower.includes("punctuation marks") ||
    lower.includes("বিরাম চিহ্ন") ||
    lower.includes("যতিচিহ্ন")
  ) {
    return QUESTION_TYPES.PUNCTUATION
  }
  if (
    lower === "short composition" ||
    lower === "composition" ||
    lower.includes("short composition") ||
    lower.includes("composition") ||
    lower.includes("কম্পোজিশন")
  ) {
    return QUESTION_TYPES.SHORT_COMPOSITION
  }
  if (
    lower === "make sentences" ||
    lower === "make sentence" ||
    lower === "sentence making" ||
    lower === "sentence formation" ||
    lower.includes("make sentence") ||
    lower.includes("sentence making") ||
    lower.includes("বাক্য গঠন") ||
    lower.includes("বাক্য রচনা") ||
    lower.includes("একটি করে বাক্য তৈরি") ||
    lower.includes("বাক্য তৈরি")
  ) {
    return QUESTION_TYPES.MAKE_SENTENCES
  }
  if (
    lower === "opposite word" ||
    lower === "opposite words" ||
    lower === "opposite_word" ||
    lower === "opposite_words" ||
    lower === "antonym" ||
    lower === "antonyms" ||
    lower.includes("opposite word") ||
    lower.includes("opposite words") ||
    lower.includes("বিপরীত শব্দ") ||
    lower.includes("বিপরীতার্থক শব্দ") ||
    lower.includes("বিপরীত শব্দ লেখো") ||
    lower.includes("বিপরীত শব্দ লিখ") ||
    lower.includes("বিপরীত")
  ) {
    return QUESTION_TYPES.OPPOSITE_WORD
  }
  if (
    lower === "juktoborno" ||
    lower === "jukto borno" ||
    lower === "jukto_borno" ||
    lower === "conjunct letters" ||
    lower.includes("juktoborno") ||
    lower.includes("jukto borno") ||
    lower.includes("যুক্তবর্ণ") ||
    lower.includes("যুক্তবর্ণ ভেঙে") ||
    lower.includes("যুক্তবর্ণ বিভাজন")
  ) {
    return QUESTION_TYPES.JUKTOBORNO
  }
  if (
    lower === "ek kothay prokash" ||
    lower === "ek kothai prokash" ||
    lower === "ek_kothay_prokash" ||
    lower === "ek_kothai_prokash" ||
    lower === "one word substitution" ||
    lower.includes("ek kothay") ||
    lower.includes("ek kothai") ||
    lower.includes("এক কথায় প্রকাশ") ||
    lower.includes("এক কথায় প্রকাশ") ||
    lower.includes("এক কথায়") ||
    lower.includes("এক কথায়")
  ) {
    return QUESTION_TYPES.EK_KOTHAY_PROKASH
  }
  if (
    lower === "number in words" ||
    lower === "numbers in words" ||
    lower === "number_in_words" ||
    lower === "numbers_in_words" ||
    lower.includes("number in word") ||
    lower.includes("numbers in word") ||
    lower.includes("কথায় লেখ") ||
    lower.includes("কথায় লেখা") ||
    lower.includes("সংখ্যা কথায়") ||
    lower.includes("সংখ্যা কথায়")
  ) {
    return QUESTION_TYPES.NUMBER_IN_WORDS
  }
  if (
    lower === "word meaning" ||
    lower === "word meanings" ||
    lower === "word_meaning" ||
    lower === "word_meanings" ||
    lower.includes("word meaning") ||
    lower.includes("word meanings") ||
    lower.includes("শব্দার্থ") ||
    lower.includes("শব্দগুলোর অর্থ") ||
    lower.includes("শব্দ অর্থ") ||
    lower.includes("অর্থ লেখো") ||
    lower.includes("অর্থ লিখ")
  ) {
    return QUESTION_TYPES.WORD_MEANING
  }
  if (
    lower === "gender change" ||
    lower === "gender transformation" ||
    lower === "gender_change" ||
    lower === "gender_transformation" ||
    lower.includes("gender change") ||
    lower.includes("gender transformation") ||
    lower.includes("লিঙ্গ পরিবর্তন") ||
    lower.includes("লিঙ্গান্তর") ||
    lower.includes("পুরুষবাচক") ||
    lower.includes("স্ত্রীবাচক")
  ) {
    return QUESTION_TYPES.GENDER_CHANGE
  }
  if (
    lower === "synonym" ||
    lower === "synonyms" ||
    lower === "synonym_word" ||
    lower === "synonym_words" ||
    lower.includes("synonym") ||
    lower.includes("synonyms") ||
    lower.includes("সমার্থক শব্দ") ||
    lower.includes("সমার্থক") ||
    lower.includes("প্রতিশব্দ")
  ) {
    return QUESTION_TYPES.SYNONYM
  }
  if (
    lower === "poem essence" ||
    lower === "poem_essence" ||
    lower.includes("poem essence") ||
    lower.includes("কবিতার মূলভাব")
  ) {
    return QUESTION_TYPES.POEM_ESSENCE
  }
  if (
    lower === "prose essence" ||
    lower === "prose_essence" ||
    lower.includes("prose essence") ||
    lower.includes("গদ্য অনুচ্ছেদের মূলভাব") ||
    lower.includes("গদ্যের মূলভাব")
  ) {
    return QUESTION_TYPES.PROSE_ESSENCE
  }
  if (
    lower === "sadhu to cholito" ||
    lower === "sadhu_to_cholito" ||
    lower === "sadhu to cholito text" ||
    lower.includes("sadhu to cholito") ||
    lower.includes("সাধুরীতি থেকে চলিত রীতি") ||
    lower.includes("সাধু থেকে চলিত") ||
    lower.includes("সাধু ও চলিত") ||
    lower.includes("ভাষারীতির পরিবর্তন")
  ) {
    return QUESTION_TYPES.SADHU_TO_CHOLITO
  }
  if (
    lower === "pod nirnoy" ||
    lower === "pod_nirnoy" ||
    lower === "pod nirnoy text" ||
    lower.includes("pod nirnoy") ||
    lower.includes("পদ নির্ণয়") ||
    lower.includes("পদ নির্ণয়")
  ) {
    return QUESTION_TYPES.POD_NIRNOY
  }
  if (
    lower === "verb tense" ||
    lower === "verb_tense" ||
    lower.includes("verb tense") ||
    lower.includes("ক্রিয়াপদের রূপ") ||
    lower.includes("ক্রিয়াপদের অতীত") ||
    lower.includes("ক্রিয়াপদের রূপ")
  ) {
    return QUESTION_TYPES.VERB_TENSE
  }
  if (
    lower === "make question" ||
    lower === "make questions" ||
    lower === "make_question" ||
    lower === "make_questions" ||
    lower === "framing questions" ||
    lower === "framing question" ||
    lower === "question formation" ||
    lower.includes("make question") ||
    lower.includes("make questions") ||
    lower.includes("framing question") ||
    lower.includes("প্রশ্ন তৈরি") ||
    lower.includes("প্রশ্নকরণ")
  ) {
    return QUESTION_TYPES.MAKE_QUESTION
  }
  if (
    lower === "form fillup" ||
    lower === "form fill up" ||
    lower === "form filling" ||
    lower === "form_fillup" ||
    lower === "form_filling" ||
    lower.includes("form fillup") ||
    lower.includes("form fill up") ||
    lower.includes("form filling") ||
    lower.includes("ফরম পূরণ") ||
    lower.includes("ফরমপুরণ")
  ) {
    return QUESTION_TYPES.FORM_FILLUP
  }

  if (
    lower === "shuddho ashuddho" ||
    lower === "shuddho_ashuddho" ||
    lower === "true false" ||
    lower === "true_false" ||
    lower.includes("shuddho ashuddho") ||
    lower.includes("শুদ্ধ অশুদ্ধ") ||
    lower.includes("শুদ্ধ-অশুদ্ধ") ||
    lower.includes("শুদ্ধ অশুদ্ধ নির্ণয়") ||
    lower.includes("সত্য মিথ্যা")
  ) {
    return QUESTION_TYPES.SHUDDHO_ASHUDDHO
  }
  if (
    lower === "dan bam milkoron" ||
    lower === "dan_bam_milkoron" ||
    lower === "dan bam" ||
    lower === "matching" ||
    lower.includes("dan bam") ||
    lower.includes("ডান-বাম মিলকরণ") ||
    lower.includes("ডান বাম মিলকরণ") ||
    lower.includes("ডান-বাম") ||
    lower.includes("ডান বাম") ||
    lower.includes("বাম-ডান") ||
    lower.includes("মিলকরণ")
  ) {
    return QUESTION_TYPES.DAN_BAM_MILKORON
  }
  if (
    lower === "math question" ||
    lower === "math questions" ||
    lower === "math_question" ||
    lower === "math" ||
    lower.includes("math question") ||
    lower.includes("গণিত প্রশ্ন") ||
    lower.includes("গণিত")
  ) {
    return QUESTION_TYPES.MATH_QUESTION
  }
  if (
    lower === "grammar question" ||
    lower === "grammar questions" ||
    lower === "grammar_question" ||
    lower === "grammar" ||
    lower.includes("grammar question") ||
    lower.includes("ব্যাকরণ প্রশ্ন") ||
    lower.includes("ব্যাকরণ")
  ) {
    return QUESTION_TYPES.GRAMMAR_QUESTION
  }
  if (
    lower === "unseen comprehension" ||
    lower === "unseen_comprehension" ||
    lower === "unseen passage" ||
    lower.includes("unseen comprehension") ||
    lower.includes("unseen_comprehension") ||
    lower.includes("unseen passage") ||
    lower.includes("অপঠিত অনুচ্ছেদ") ||
    lower.includes("আনসিন") ||
    lower.includes("আনসীন")
  ) {
    return QUESTION_TYPES.UNSEEN_COMPREHENSION
  }
  if (
    lower === "seen comprehension 1" ||
    lower === "seen_comprehension_1" ||
    lower.includes("seen comprehension 1") ||
    lower.includes("পঠিত অনুচ্ছেদ ১") ||
    lower.includes("সিন প্যাসেজ ১") ||
    lower.includes("seen passage 1")
  ) {
    return QUESTION_TYPES.SEEN_COMPREHENSION_1
  }
  if (
    lower === "seen comprehension 2" ||
    lower === "seen_comprehension_2" ||
    lower.includes("seen comprehension 2") ||
    lower.includes("পঠিত অনুচ্ছেদ ২") ||
    lower.includes("সিন প্যাসেজ ২") ||
    lower.includes("seen passage 2")
  ) {
    return QUESTION_TYPES.SEEN_COMPREHENSION_2
  }
  if (
    lower === "rearrange" ||
    lower === "re-arrange" ||
    lower === "re arrangement" ||
    lower === "re-arrangement" ||
    lower === "rearrangement" ||
    lower.includes("rearrange") ||
    lower.includes("re-arrange") ||
    lower.includes("পুনর্বিন্যাস") ||
    lower.includes("পুনর্বিন্যাসকরণ")
  ) {
    return QUESTION_TYPES.REARRANGE
  }

  return null
}


/* ──────────────────────────────────────────────────────────────────────────
   QUESTION TYPE SELECTION & ALTERNATIVE POLICIES
   ────────────────────────────────────────────────────────────────────────── */

export type QuestionSelectionMode = "SINGLE" | "MULTIPLE"

export interface QuestionTypePolicy {
  selectionMode: QuestionSelectionMode
  allowAlternative: boolean
  defaultTotalQuestions: number
  defaultRequiredCount: number
  descriptionBn: string
}

/**
 * Question types that represent a singular question slot on an exam paper
 * (e.g. Summary, Essay, Letter) where the user should not select multiple items,
 * but can optionally attach an alternative ("অথবা").
 */
export const SINGLE_QUESTION_TYPE_CODES = new Set<QuestionTypeCode>([
  QUESTION_TYPE_CODES.SUMMARY,
  QUESTION_TYPE_CODES.ESSENCE,
  QUESTION_TYPE_CODES.POEM_ESSENCE,
  QUESTION_TYPE_CODES.PROSE_ESSENCE,
  QUESTION_TYPE_CODES.THOUGHT_EXPANSION,
  QUESTION_TYPE_CODES.ESSAY,
  QUESTION_TYPE_CODES.SHORT_COMPOSITION,
  QUESTION_TYPE_CODES.LETTER,
  QUESTION_TYPE_CODES.APPLICATION,
  QUESTION_TYPE_CODES.NEWS_REPORT,
  QUESTION_TYPE_CODES.FORM_FILLUP,
  QUESTION_TYPE_CODES.FORM_FILLING,
])

export function getQuestionTypePolicy(raw?: string | null): QuestionTypePolicy {
  if (!raw) {
    return {
      selectionMode: "MULTIPLE",
      allowAlternative: false,
      defaultTotalQuestions: 1,
      defaultRequiredCount: 1,
      descriptionBn: "একাধিক প্রশ্ন নির্বাচনযোগ্য।",
    }
  }

  const normalized = normalizeQuestionTypeName(raw)
  const upperRaw = raw.trim().toUpperCase()
  const code = normalized
    ? QUESTION_TYPE_MAP[normalized]?.code
    : Object.values(QUESTION_TYPE_CODES).includes(upperRaw as QuestionTypeCode)
    ? (upperRaw as QuestionTypeCode)
    : null

  const isSingle = code
    ? SINGLE_QUESTION_TYPE_CODES.has(code)
    : Boolean(
        raw &&
          /summary|সারাংশ|সারসংক্ষেপ|essence|সারমর্ম|thought expansion|thought_expansion|amplification|ভাব-সম্প্রসারণ|ভাবসম্প্রসারণ|essay|রচনা|composition|letter|চিঠি|পত্র|application|আবেদন|দরখাস্ত|news report|প্রতিবেদন|form fill|ফরম পূরণ/i.test(
            raw
          )
      )

  if (isSingle) {
    return {
      selectionMode: "SINGLE",
      allowAlternative: true,
      defaultTotalQuestions: 1,
      defaultRequiredCount: 1,
      descriptionBn: "একক প্রশ্ন হিসেবে যুক্ত হবে (বিকল্প/অথবা যোগ করা যাবে)।",
    }
  }

  return {
    selectionMode: "MULTIPLE",
    allowAlternative: false,
    defaultTotalQuestions: 1,
    defaultRequiredCount: 1,
    descriptionBn: "একাধিক প্রশ্ন নির্বাচনযোগ্য।",
  }
}

export function isSingleQuestionType(raw?: string | null): boolean {
  return getQuestionTypePolicy(raw).selectionMode === "SINGLE"
}

/**
 * Resolves both Bengali and English names for a question type from any raw input or code.
 */
export function resolveQuestionTypeBilingualNames(raw: {
  nameBn?: string | null
  nameEn?: string | null
  label?: string | null
  code?: string | null
}): { nameBn: string; nameEn: string } {
  let nameBn = (raw.nameBn && raw.nameBn.trim()) || ""
  let nameEn = (raw.nameEn && raw.nameEn.trim()) || ""
  const label = (raw.label && raw.label.trim()) || ""

  const isNameBnBengali = Boolean(nameBn && /[\u0980-\u09FF]/.test(nameBn))
  const isLabelBengali = Boolean(label && /[\u0980-\u09FF]/.test(label))

  const probeCandidates = [
    nameEn,
    !isNameBnBengali ? nameBn : null,
    !isLabelBengali ? label : null,
    raw.code,
    isNameBnBengali ? nameBn : null,
    isLabelBengali ? label : null,
  ].filter(Boolean) as string[]

  let canonicalEntry: (typeof QUESTION_TYPE_MAP)[keyof typeof QUESTION_TYPE_MAP] | null = null
  for (const candidate of probeCandidates) {
    const norm = normalizeQuestionTypeName(candidate)
    if (norm && QUESTION_TYPE_MAP[norm]) {
      canonicalEntry = QUESTION_TYPE_MAP[norm]
      break
    }
  }

  if (canonicalEntry) {
    if (!nameBn || !isNameBnBengali) {
      nameBn = canonicalEntry.nameBn
    }
    if (!nameEn) {
      nameEn = canonicalEntry.nameEn
    }
  }

  if (!nameBn) {
    nameBn = isLabelBengali ? label : (nameEn || label || "")
  }
  if (!nameEn) {
    nameEn = (!isLabelBengali && label) ? label : (nameBn || "")
  }

  return { nameBn, nameEn }
}

/**
 * Returns the proper display name of a question type according to subject language.
 * If isEnglish is true, returns the English name.
 * If isEnglish is false, returns the Bengali name.
 */
export function getQuestionTypeDisplayName(
  raw: {
    nameBn?: string | null
    nameEn?: string | null
    label?: string | null
    code?: string | null
  },
  isEnglish: boolean
): string {
  const resolved = resolveQuestionTypeBilingualNames(raw)
  if (isEnglish) {
    return resolved.nameEn || resolved.nameBn || raw.label || raw.nameEn || raw.nameBn || ""
  }
  return resolved.nameBn || resolved.nameEn || raw.label || raw.nameBn || raw.nameEn || ""
}

