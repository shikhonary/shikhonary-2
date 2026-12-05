import { toBengaliDigits } from "./bengali"

export type SpellingEntityType = "MCQ" | "CQ" | "CS" | "SHORT_ANSWER"
export type SpellingFixTarget = "MAIN" | "CQ_ANSWER" | "ATTACHMENT"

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
  source: "ANTIGRAVITY" | "DICTIONARY_RULE"
  model: SpellingEntityType
  fixes: SpellingFixItem[]
}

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

  // Count remaining inline $ delimiters
  const singleDollarCount = (withoutDisplay.match(/\$/g) || []).length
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

  // 3. Collapse repeated horizontal spaces/tabs (preserving line breaks)
  const collapsedSpaces = current.replace(/[ \t]{2,}/g, " ")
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

  const restored = restore(current)
  return {
    normalized: restored,
    reasons,
  }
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
