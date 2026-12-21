import { toBengaliDigits } from "./bengali"

export type SpellingEntityType =
  | "MCQ"
  | "CQ"
  | "CS"
  | "SHORT_ANSWER"
  | "PARAGRAPH"
  | "LETTER"
  | "APPLICATION"
  | "SUMMARY"
  | "ESSENCE"
  | "THOUGHT_EXPANSION"
  | "NEWS_REPORT"
  | "ESSAY"
  | "SEEN_COMPREHENSION"
  | "UNSEEN_COMPREHENSION"
  | "SUBSTITUTION_TABLE"
  | "REARRANGE"
  | "POEM_QUESTION"
  | "STORY_QUESTION"
  | "STORY"
  | "DIALOGUE"
  | "SHORT_COMPOSITION"
  | "EMAIL"
  | "RIGHT_FORM_OF_VERB"
  | "CHANGING_SENTENCE"
  | "FILL_IN_THE_BLANKS_WITH_CLUES"
  | "PUNCTUATION"
  | "TAG_QUESTION"
  | "SUFFIX_PREFIX"
  | "APPROPRIATE_PREPOSITION"
  | "CONNECTOR"
export type SpellingFixTarget = "MAIN" | "CQ_ANSWER" | "ATTACHMENT" | "SUB_QUESTION"

export interface SpellingFixItem {
  target: SpellingFixTarget
  attachmentId?: string
  field: string
  arrayIndex?: number
  original: string
  suggested: string
  reason: string
  confidence: "HIGH" | "MEDIUM"
}

export interface SpellingSuggestionPayload {
  source: "ANTIGRAVITY" | "ANTIGRAVITY_AI" | "DICTIONARY_RULE"
  model: SpellingEntityType
  notes?: string[]
  fixes: SpellingFixItem[]
}

/**
 * High-confidence, context-independent Bengali typo stems/words.
 * `exact: true` matches whole Bengali words only; `exact: false` also matches inflected suffixes (e.g., ঝারবাতির -> ঝাড়বাতির).
 */
export const BENGALI_COMMON_TYPOS: ReadonlyArray<{
  wrong: string
  right: string
  exact?: boolean
}> = [
  { wrong: "বিদ্রুপ", right: "বিদ্রূপ", exact: true },
  { wrong: "অবগুণ্ঠনবর্তী", right: "অবগুণ্ঠনবতী", exact: false },
  { wrong: "ঝারবাতি", right: "ঝাড়বাতি", exact: false },
  { wrong: "খ্যাঁকশিয়াল", right: "খেঁকশিয়াল", exact: false },
  { wrong: "খ্যাঁকশিয়াল", right: "খেঁকশিয়াল", exact: false },
  { wrong: "আমোদ-প্রম্রাদ", right: "আমোদ-প্রমোদ", exact: false },
  { wrong: "শাখাপুলো", right: "শাখাগুলো", exact: false },
  { wrong: "পুরষ্কার", right: "পুরস্কার", exact: false },
  { wrong: "আবিস্কার", right: "আবিষ্কার", exact: false },
  { wrong: "পরিস্কার", right: "পরিষ্কার", exact: false },
  { wrong: "তিরষ্কার", right: "তিরস্কার", exact: false },
  { wrong: "নমষ্কার", right: "নমস্কার", exact: false },
  { wrong: "বহিস্কার", right: "বহিষ্কার", exact: false },
  { wrong: "সহযোগীতা", right: "সহযোগিতা", exact: false },
  { wrong: "প্রতিযোগীতা", right: "প্রতিযোগিতা", exact: false },
  { wrong: "উপযোগীতা", right: "উপযোগিতা", exact: false },
  { wrong: "সান্তনা", right: "সান্ত্বনা", exact: false },
  { wrong: "দ্বন্দ", right: "দ্বন্দ্ব", exact: true },
  { wrong: "উচ্ছাস", right: "উচ্ছ্বাস", exact: false },
  { wrong: "জ্বাজল্যমান", right: "জাজ্বল্যমান", exact: true },
  { wrong: "সন্নাসী", right: "সন্ন্যাসী", exact: false },
  { wrong: "মুহুর্ত", right: "মুহূর্ত", exact: false },
]

const PROTECTED_SEGMENT_REGEX =
  /\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\n])+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|https?:\/\/[^\s)]+|<[^>]+>/g

/**
 * Masks KaTeX/LaTeX math blocks, URLs, and HTML tags so deterministic text checks
 * never mutate formulas, links, or markup.
 */
export function maskProtectedSegments(text: string): {
  masked: string
  restore: (value: string) => string
} {
  const segments: string[] = []
  const masked = text.replace(PROTECTED_SEGMENT_REGEX, (match) => {
    const token = `__PROTECTED_SEG_${segments.length}__`
    segments.push(match)
    return token
  })

  return {
    masked,
    restore: (value: string) =>
      value.replace(/__PROTECTED_SEG_(\d+)__/g, (_m, idx) => {
        const segment = segments[Number(idx)]
        return segment !== undefined ? segment : _m
      }),
  }
}

/**
 * Checks if a text string has unmatched KaTeX/LaTeX delimiters ($ or \(...\)).
 */
export function detectUnmatchedMathDelimiters(text: string): boolean {
  if (!text) return false

  // Remove escaped \$ first
  const withoutEscaped = text.replace(/\\\$/g, "")
  // Remove complete $$...$$ blocks
  const withoutDisplay = withoutEscaped.replace(/\$\$[\s\S]*?\$\$/g, "")
  if (withoutDisplay.includes("$$")) return true

  // Remove complete inline $...$ LaTeX blocks first so digits inside formulas (e.g. $25\text{ বছর}$, ভিটামিন-$B_১$) stay balanced
  const withoutInlineMath = withoutDisplay.replace(/\$[^$\n]+?\$/g, "")

  // Ignore remaining standalone currency/symbol '$', Bengali/English currency amounts ('৭৬০$', '$500', '১,২০০$'), or identifier tokens like 'ab$c', '$var'
  const withoutStandaloneDollar = withoutInlineMath
    .replace(/(^|\s)[A-Za-z0-9_\u09E6-\u09EF,.]*\$[A-Za-z0-9_\u09E6-\u09EF,.]*(?=$|\s|[,;।?])/g, "$1")
    .replace(/([\u09E6-\u09EF0-9])\$/g, "$1")
    .replace(/\$([\u09E6-\u09EF0-9])/g, "$1")

  // Count remaining inline $ delimiters
  const singleDollarCount = (withoutStandaloneDollar.match(/\$/g) || []).length
  if (singleDollarCount % 2 !== 0) return true

  // Check \( and \) balance
  const openParen = (withoutDisplay.match(/\\\(/g) || []).length
  const closeParen = (withoutDisplay.match(/\\\)/g) || []).length
  if (openParen !== closeParen) return true

  return false
}

/**
 * Performs safe mechanical Bengali normalization (NFC, broken nuktas, zero-width artifacts,
 * extra spaces, and dari/comma spacing) while preserving math blocks, URLs, and tags.
 */
export function normalizeBengaliTextSafely(
  text: string,
  options?: { includeCanonicalNfc?: boolean },
): {
  normalized: string
  reasons: string[]
} {
  if (!text) return { normalized: text, reasons: [] }

  const includeCanonicalNfc = options?.includeCanonicalNfc ?? false
  const reasons: string[] = []
  const { masked, restore } = maskProtectedSegments(text)
  let current = masked

  // 1. Optional Unicode NFC normalization (canonically equivalent nukta forms look identical)
  if (includeCanonicalNfc) {
    const nfc = current.normalize("NFC")
    if (nfc !== current) {
      reasons.push("Unicode NFC নরম্যালাইজেশন")
      current = nfc
    }
  }

  // 2. Remove stray zero-width spaces / BOM / duplicate ZWNJ
  const cleanedZw = current
    .replace(/[\u200B\uFEFF]/g, "")
    .replace(/\u200C{2,}/g, "\u200C")
  if (cleanedZw !== current) {
    reasons.push("অদৃশ্য জিরো-উইডথ ক্যারেক্টার অপসারণ")
    current = cleanedZw
  }

  // 3. Collapse repeated horizontal spaces/tabs between words (preserving line breaks & leading code indentation)
  const collapsedSpaces = current.replace(/(?<=\S)[ \t]{2,}/g, " ")
  if (collapsedSpaces !== current) {
    reasons.push("অতিরিক্ত স্পেস সংশোধন")
    current = collapsedSpaces
  }

  // 4. Remove stray space before dari (।) and ensure space after dari before letters
  const fixedDari = current
    .replace(/[ \t]+।/g, "।")
    .replace(/।([\u0980-\u09FFA-Za-z])/g, "। $1")
  if (fixedDari !== current) {
    reasons.push("দাঁড়ি (।) এর আগে/পরের স্পেস সংশোধন")
    current = fixedDari
  }

  // 5. Remove accidental duplicate parenthetical word, e.g. "মোসাহেব (মোসাহেব)" -> "মোসাহেব"
  const fixedDupParen = current.replace(
    /([\u0980-\u09FF]{2,})[ \t]*\(\1\)/g,
    "$1",
  )
  if (fixedDupParen !== current) {
    reasons.push("বন্ধনীর ভেতর পুনরাবৃত্ত শব্দ অপসারণ")
    current = fixedDupParen
  }

  // 6. Apply high-confidence Bengali typo dictionary
  const matchedTypos: string[] = []
  for (const entry of BENGALI_COMMON_TYPOS) {
    if (!current.includes(entry.wrong)) continue
    const pattern = entry.exact
      ? new RegExp(`(?<![\\u0980-\\u09FF])${entry.wrong}(?![\\u0980-\\u09FF])`, "g")
      : new RegExp(`(?<![\\u0980-\\u09FF])${entry.wrong}`, "g")
    const next = current.replace(pattern, entry.right)
    if (next !== current) {
      matchedTypos.push(`'${entry.wrong}' → '${entry.right}'`)
      current = next
    }
  }
  if (matchedTypos.length > 0) {
    reasons.push(`প্রমিত বানান সংশোধন (${matchedTypos.join(", ")})`)
  }

  const restored = restore(current)
  return {
    normalized: restored,
    reasons,
  }
}

const STANDARD_ROMAN_COMBOS = [
  "i ও ii",
  "i ও iii",
  "ii ও iii",
  "i, ii ও iii",
] as const

/**
 * Deterministic structural validation for MCQ options (duplicate options, standard roman combo typos).
 */
export function inspectMcqOptionsStructure(options: string[]): {
  fixes: SpellingFixItem[]
  notes: string[]
} {
  const fixes: SpellingFixItem[] = []
  const notes: string[] = []
  if (options.length < 2) return { fixes, notes }

  const normalizedOpts = options.map((o) => o.trim().replace(/\s+/g, " "))
  const seen = new Map<string, number>()
  const duplicateIndices: number[] = []

  normalizedOpts.forEach((opt, idx) => {
    if (seen.has(opt)) {
      duplicateIndices.push(idx)
    } else {
      seen.set(opt, idx)
    }
  })

  if (duplicateIndices.length === 0) return { fixes, notes }

  // If this is a 4-option Roman numeral combination MCQ where 3 standard combos exist and 1 is duplicated, auto-suggest the missing one
  if (options.length === 4 && duplicateIndices.length === 1) {
    const presentStandard = STANDARD_ROMAN_COMBOS.filter((c) =>
      normalizedOpts.includes(c),
    )
    const missingStandard = STANDARD_ROMAN_COMBOS.filter(
      (c) => !normalizedOpts.includes(c),
    )
    const dupIdx = duplicateIndices[0]!
    if (presentStandard.length === 3 && missingStandard.length === 1) {
      fixes.push({
        target: "MAIN",
        field: "options",
        arrayIndex: dupIdx,
        original: options[dupIdx]!,
        suggested: missingStandard[0]!,
        reason: `ডুপ্লিকেট অপশন '${options[dupIdx]}' সংশোধন করে অনুপস্থিত '${missingStandard[0]}' বসানো হয়েছে`,
        confidence: "HIGH",
      })
      return { fixes, notes }
    }
  }

  for (const dupIdx of duplicateIndices) {
    notes.push(
      `options[${dupIdx}]: ডুপ্লিকেট অপশন '${options[dupIdx]}' পাওয়া গেছে`,
    )
  }
  return { fixes, notes }
}

const VISUAL_ATTACHMENT_TYPES = new Set([
  "image",
  "diagram",
  "chart",
  "graph",
  "figure",
  "icon",
])

const EXPLICIT_IMAGE_LABEL_REGEX =
  /^\s*\[?\s*(?:চিত্র|ছবি|প্রতিকৃতি|ডায়াগ্রাম|ডায়াগ্রাম|প্রবাহচিত্র|ফ্লোচার্ট|flowchart|গ্রাফ|মানচিত্র|নকশা|রেখাচিত্র|ভেনচিত্র|পাইচিত্র|স্তম্ভলেখ)\s*(?:[-–—]?\s*[১-৯০-৯]+)?\s*[:ঃ\]]/im

const IMPLICIT_IMAGE_CONTENT_CUES_REGEX =
  /(?:ছবিতে\s+দেখা\s+যাচ্ছে|চিত্রে\s+দেখা\s+যাচ্ছে|উপরের\s+চিত্রে|নিচের\s+চিত্রে|পাশের\s+চিত্রে|ছবির\s+বর্ণনা|চিত্রের\s+বর্ণনা|প্রবাহচিত্র|তীরচিহ্নযুক্ত|ফ্লোচার্ট|flowchart|ভেনচিত্র|পাইচিত্র|স্তম্ভলেখ|রেখাচিত্র|প্রতিকৃতি|\[(?:চিত্র|ছবি|প্রতিকৃতি|ডায়াগ্রাম|ডায়াগ্রাম|প্রবাহচিত্র|গ্রাফ|মানচিত্র)[^\]]*\])/i

const STEM_REFERENCES_IMAGE_REGEX =
  /(?:উদ্দীপকের\s+(?:ছবি|চিত্রটি|চিত্রে|চিত্রের|চিত্রগুলো)|নিচের\s+(?:ছবি|চিত্রটি|চিত্রে|চিত্রের)|পাশের\s+(?:ছবি|চিত্রটি|চিত্রে|চিত্রের)|প্রদত্ত\s+(?:ছবি|চিত্রটি|চিত্রে|চিত্রের)|চিত্রে\s+প্রদর্শিত|চিত্র\s*[-–—]\s*[১-৯০-৯])/

export interface AttachmentLikeForImageCheck {
  id: string
  type?: string | null
  url?: string | null
  content?: string | null
  caption?: string | null
  bottomContent?: string | null
}

/**
 * Detects cases where a question or its PASSAGE/TEXT attachment describes an image/diagram
 * even though no IMAGE/DIAGRAM attachment (with URL) exists on the question.
 */
export function detectImplicitImageAttachmentIssues(params: {
  stems: Array<string | null | undefined>
  attachments: AttachmentLikeForImageCheck[]
}): {
  notes: string[]
  explicitConvertIds: string[]
} {
  const notes: string[] = []
  const explicitConvertIds: string[] = []

  const hasVisualAttachment = params.attachments.some((att) => {
    const t = (att.type || "").toLowerCase()
    const hasUrl = Boolean(att.url && att.url.trim() && att.url !== "text-context")
    return VISUAL_ATTACHMENT_TYPES.has(t) || hasUrl
  })

  for (let idx = 0; idx < params.attachments.length; idx++) {
    const att = params.attachments[idx]!
    const t = (att.type || "").toLowerCase()
    const hasUrl = Boolean(att.url && att.url.trim() && att.url !== "text-context")

    if (VISUAL_ATTACHMENT_TYPES.has(t)) {
      if (!hasUrl) {
        const capPreview = att.caption?.trim()
          ? ` (${att.caption.trim().slice(0, 80)})`
          : ""
        notes.push(
          `att[${idx}] (${att.type || "IMAGE"}): চিত্র/ডায়াগ্রাম সংযুক্তিতে কোনো ছবির URL আপলোড করা নেই${capPreview} — ছবি আপলোড প্রয়োজন`,
        )
      }
      continue
    }

    if (hasUrl) continue

    const combined = [att.caption, att.content, att.bottomContent]
      .filter(Boolean)
      .join("\n")
    if (!combined.trim()) continue

    if (EXPLICIT_IMAGE_LABEL_REGEX.test(combined)) {
      explicitConvertIds.push(att.id)
      notes.push(
        `att[${idx}] (${att.type || "TEXT"}): লেখাটি সরাসরি চিত্র/ছবি/ডায়াগ্রাম নির্দেশ করছে, কিন্তু attachment type IMAGE নয় এবং কোনো ছবি আপলোড করা নেই`,
      )
    } else if (!hasVisualAttachment && IMPLICIT_IMAGE_CONTENT_CUES_REGEX.test(combined)) {
      notes.push(
        `att[${idx}] (${att.type || "TEXT"}): সংযুক্তির বর্ণনায় চিত্র/ছবির ইঙ্গিত রয়েছে, কিন্তু কোনো IMAGE সংযুক্তি নেই — ইমেজ অ্যাটাচমেন্ট প্রয়োজন কি না যাচাই করুন`,
      )
    }
  }

  if (!hasVisualAttachment) {
    const combinedStems = params.stems.filter(Boolean).join("\n")
    if (combinedStems && STEM_REFERENCES_IMAGE_REGEX.test(combinedStems)) {
      notes.push(
        "প্রশ্নে চিত্র/ছবির উল্লেখ আছে কিন্তু এই প্রশ্নে কোনো IMAGE/DIAGRAM সংযুক্তি নেই — মিসিং ইমেজ যাচাই প্রয়োজন",
      )
    }
  }

  return { notes, explicitConvertIds }
}

/**
 * Returns a human-readable Bengali label for a question field path.
 */
export function formatSpellingFieldLabel(
  field: string,
  target?: SpellingFixTarget,
  arrayIndex?: number,
): string {
  if (target === "ATTACHMENT") {
    if (field === "content") return "সংযুক্তি (উদ্দীপক/অনুচ্ছেদ)"
    if (field === "caption") return "সংযুক্তি ক্যাপশন"
    if (field === "bottomContent") return "সংযুক্তি নিচের অংশ"
    return `সংযুক্তি (${field})`
  }

  if (target === "CQ_ANSWER") {
    switch (field) {
      case "answerA":
        return "ক এর উত্তর"
      case "answerB":
        return "খ এর উত্তর"
      case "answerC":
        return "গ এর উত্তর"
      case "answerD":
        return "ঘ এর উত্তর"
      case "explanation":
        return "উত্তর ব্যাখ্যা"
      default:
        return field
    }
  }

  switch (field) {
    case "question":
      return "প্রশ্ন"
    case "options":
      return `অপশন ${toBengaliDigits((arrayIndex ?? 0) + 1)}`
    case "statements":
      return `বিবৃতি ${toBengaliDigits((arrayIndex ?? 0) + 1)}`
    case "answer":
      return "উত্তর"
    case "explanation":
      return "ব্যাখ্যা"
    case "context":
      return "উদ্দীপক"
    case "questionA":
      return "ক প্রশ্ন"
    case "questionB":
      return "খ প্রশ্ন"
    case "questionC":
      return "গ প্রশ্ন"
    case "questionD":
      return "ঘ প্রশ্ন"
    default:
      return field
  }
}
