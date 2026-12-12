import { QUESTION_TYPE_CODES, QUESTION_TYPE_MAP } from "@workspace/utils";

const BLOCK_TYPE_TO_CATEGORY: Record<string, string> = {
  "question-mcq": QUESTION_TYPE_CODES.MCQ,
  "question-correct-answer": QUESTION_TYPE_CODES.MCQ,
  "question-cq": QUESTION_TYPE_CODES.CQ,
  "question-cs": QUESTION_TYPE_CODES.CS,
  "question-pbq": QUESTION_TYPE_CODES.PBQ,
  "question-short": QUESTION_TYPE_CODES.SA,
  "question-paragraph": QUESTION_TYPE_CODES.PARAGRAPH,
  "question-essence": QUESTION_TYPE_CODES.ESSENCE,
  "question-poem": QUESTION_TYPE_CODES.POEM,
  "question-summary": QUESTION_TYPE_CODES.SUMMARY,
  "question-amplification": QUESTION_TYPE_CODES.THOUGHT_EXPANSION,
  "question-letter": QUESTION_TYPE_CODES.LETTER,
  "question-application": QUESTION_TYPE_CODES.APPLICATION,
  "question-email": QUESTION_TYPE_CODES.EMAIL,
  "question-news-report": QUESTION_TYPE_CODES.NEWS_REPORT,
  "question-essay": QUESTION_TYPE_CODES.ESSAY,
  "question-poem-essence": QUESTION_TYPE_CODES.POEM_ESSENCE,
  "question-form-fillup": QUESTION_TYPE_CODES.FORM_FILLUP,
  "question-prose-essence": QUESTION_TYPE_CODES.PROSE_ESSENCE,
  "question-number-in-words": QUESTION_TYPE_CODES.NUMBER_IN_WORDS,
  "question-word-meaning": QUESTION_TYPE_CODES.WORD_MEANING,
  "question-make-sentence": QUESTION_TYPE_CODES.MAKE_SENTENCES,
  "question-make-question": QUESTION_TYPE_CODES.MAKE_QUESTION,
  "question-opposite-word": QUESTION_TYPE_CODES.OPPOSITE_WORD,
  "question-gender-change": QUESTION_TYPE_CODES.GENDER_CHANGE,
  "question-juktoborno": QUESTION_TYPE_CODES.JUKTOBORNO,
  "question-ek-kothay-prokash": QUESTION_TYPE_CODES.EK_KOTHAY_PROKASH,
  "question-synonym": QUESTION_TYPE_CODES.SYNONYM,
  "question-sadhu-to-cholito": QUESTION_TYPE_CODES.SADHU_TO_CHOLITO,
  "question-pod-nirnoy": QUESTION_TYPE_CODES.POD_NIRNOY,
  "question-verb-tense": QUESTION_TYPE_CODES.VERB_TENSE,
  "question-parts-of-speech": QUESTION_TYPE_CODES.PARTS_OF_SPEECH,
  "question-right-form-of-verb": QUESTION_TYPE_CODES.RIGHT_FORM_OF_VERBS,
  "question-changing-sentence": QUESTION_TYPE_CODES.CHANGING_SENTENCES,
  "question-tag-question": QUESTION_TYPE_CODES.TAG_QUESTION,
  "question-suffix-prefix": QUESTION_TYPE_CODES.SUFFIX_PREFIX,
  "question-appropriate-preposition": QUESTION_TYPE_CODES.APPROPRIATE_PREPOSITION,
  "question-connector": QUESTION_TYPE_CODES.CONNECTOR,
  "question-fill-in-the-blanks-with-clues": QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITH_CLUES,
  "question-fill-in-the-blanks-without-clues": QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITHOUT_CLUES,
  "question-substitution-table": QUESTION_TYPE_CODES.SUBSTITUTION_TABLE,
  "question-punctuation": QUESTION_TYPE_CODES.PUNCTUATION,
  "question-short-composition": QUESTION_TYPE_CODES.SHORT_COMPOSITION,
  "question-descriptive-question": QUESTION_TYPE_CODES.DESCRIPTIVE_QUESTION,
  "question-short-question": QUESTION_TYPE_CODES.SHORT_QUESTION,
  "question-shuddho-ashuddho": QUESTION_TYPE_CODES.SHUDDHO_ASHUDDHO,
  "question-dan-bam-milkoron": QUESTION_TYPE_CODES.DAN_BAM_MILKORON,
  "question-rearrange": QUESTION_TYPE_CODES.REARRANGE,
  "question-math-question": QUESTION_TYPE_CODES.MATH_QUESTION,
  "question-grammar-question": QUESTION_TYPE_CODES.GRAMMAR_QUESTION,
  "question-unseen-comprehension": QUESTION_TYPE_CODES.UNSEEN_COMPREHENSION,
  "question-poem-question": QUESTION_TYPE_CODES.POEM_QUESTION,
  "question-story-question": QUESTION_TYPE_CODES.STORY_QUESTION,
  "question-story": QUESTION_TYPE_CODES.STORY,
  "question-dialogue": QUESTION_TYPE_CODES.DIALOGUE,
};

const BLOCK_TYPES_WITHOUT_ALTERNATIVE = new Set<string>([
  "question-mcq",
  "question-correct-answer",
  "question-cs",
  "question-short",
  "question-paragraph",
  "question-essay",
  "question-amplification",
  "question-seen-comprehension",
  "question-unseen-comprehension",
]);

export const supportsAlternativeForBlockType = (type: string): boolean => {
  return type.startsWith("question-") && !BLOCK_TYPES_WITHOUT_ALTERNATIVE.has(type);
};

export const getQuestionCategoryFromBlockType = (type: string, data?: any): string => {
  if (type === "question-seen-comprehension") {
    return data?.comprehensionType || QUESTION_TYPE_CODES.SEEN_COMPREHENSION_1;
  }
  return BLOCK_TYPE_TO_CATEGORY[type] || data?.category || type.replace("question-", "").replace(/-/g, "_").toUpperCase();
};

const CODE_TO_BENGALI_NAME: Record<string, string> = Object.values(QUESTION_TYPE_MAP).reduce(
  (acc, def) => {
    acc[def.code] = def.nameBn;
    return acc;
  },
  {} as Record<string, string>
);

export const getQuestionTypeBengaliName = (category: string): string => {
  switch (category) {
    case "MCQ": return "বহুনির্বাচনি প্রশ্ন";
    case "CQ": return "সৃজনশীল প্রশ্ন";
    case "CS": return "কেস স্টাডি / সিনারিও প্রশ্ন";
    case "SHORT":
    case "SA": return "সংক্ষিপ্ত উত্তর প্রশ্ন";
    case "PARAGRAPH": return "অনুচ্ছেদ (Paragraph)";
    case "ESSAY": return "প্রবন্ধ / রচনা";
    case "SUMMARY": return "সারাংশ / সারমর্ম";
    case "ESSENCE": return "ভাবসম্প্রসারণ / মূলভাব";
    case "THOUGHT_EXPANSION": return "ভাবসম্প্রসারণ";
    case "LETTER": return "চিঠি / পত্র লিখন";
    case "APPLICATION": return "আবেদনপত্র";
    case "NEWS_REPORT": return "সংবাদ প্রতিবেদন";
    case "DAN_BAM_MILKORON": return "ডান-বাম মিলকরণ";
    case "REARRANGE": return "পুনর্বিন্যাস (Rearrange)";
    default: return CODE_TO_BENGALI_NAME[category] || "প্রশ্ন";
  }
};
