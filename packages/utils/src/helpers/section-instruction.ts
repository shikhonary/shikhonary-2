import { toBengaliDigits } from "./bengali"

export const SECTION_INSTRUCTION_SUMMARY_TOKEN = "{{summary}}"
const SUMMARY_TOKEN_REGEX = /\{\{\s*(?:summary|subsection_rules)\s*\}\}/gi

const BENGALI_COUNT_WORDS: Record<number, string> = {
  1: "একটি",
  2: "দুইটি",
  3: "তিনটি",
  4: "চারটি",
  5: "পাঁচটি",
  6: "ছয়টি",
  7: "সাতটি",
  8: "আটটি",
  9: "নয়টি",
  10: "দশটি",
  11: "এগারোটি",
  12: "বারোটি",
  13: "তেরোটি",
  14: "চৌদ্দটি",
  15: "পনেরোটি",
  16: "ষোলোটি",
  17: "সতেরোটি",
  18: "আঠারোটি",
  19: "উনিশটি",
  20: "বিশটি",
}

export function formatBengaliCountWord(
  count: number,
  useWords = true
): string {
  const n = Math.max(0, Math.round(count))
  if (useWords && BENGALI_COUNT_WORDS[n]) {
    return BENGALI_COUNT_WORDS[n]!
  }
  return `${toBengaliDigits(n)}টি`
}

export interface SectionInstructionItem {
  label: string
  providedCount: number
  attemptCount: number
  isShared?: boolean
}

export interface DynamicSectionSummaryOptions {
  sharedTotalAttempt?: number
  useBengaliWords?: boolean
}

export function hasDynamicSectionSummaryToken(text?: string | null): boolean {
  if (!text) return false
  return text.search(SUMMARY_TOKEN_REGEX) !== -1
}

function joinBengaliClauses(clauses: string[]): string {
  if (clauses.length === 0) return ""
  if (clauses.length === 1) return clauses[0]!
  if (clauses.length === 2) return `${clauses[0]} এবং ${clauses[1]}`
  return `${clauses.slice(0, -1).join(", ")} এবং ${clauses[clauses.length - 1]}`
}

/**
 * Builds the dynamic Bengali sentence summarizing active sub-sections / question types
 * inside a section.
 *
 * Examples:
 * - Dedicated sub-sections (e.g. Physics):
 *   "সংক্ষিপ্ত উত্তর প্রশ্ন থেকে যেকোনো পাঁচটি প্রশ্নের উত্তর এবং সৃজনশীল প্রশ্ন থেকে যেকোনো চারটি প্রশ্নের উত্তর দিতে হবে।"
 * - Shared sub-sections (e.g. Bangla 1st Paper):
 *   "গদ্য থেকে যেকোনো দুইটি, পদ্য থেকে যেকোনো দুইটি এবং সহপাঠ থেকে যেকোনো একটি সহ মোট সাতটি প্রশ্নের উত্তর দিতে হবে।"
 */
export function buildDynamicSectionSummary(
  items: SectionInstructionItem[],
  options: DynamicSectionSummaryOptions = {}
): string {
  const { sharedTotalAttempt, useBengaliWords = true } = options
  const activeItems = items.filter(
    (item) => (item.attemptCount || 0) > 0 || (item.providedCount || 0) > 0
  )
  if (activeItems.length === 0) return ""

  const sharedItems = activeItems.filter(
    (item) => item.isShared && (item.attemptCount || 0) > 0
  )

  if (sharedItems.length > 0 && sharedItems.length === activeItems.length) {
    const clauses = sharedItems.map((item) => {
      const label = item.label.trim()
      const countText = formatBengaliCountWord(item.attemptCount, useBengaliWords)
      return label ? `${label} থেকে যেকোনো ${countText}` : `যেকোনো ${countText}`
    })
    const sumAttempts = sharedItems.reduce((sum, i) => sum + (i.attemptCount || 0), 0)
    const totalAttempt =
      sharedTotalAttempt && sharedTotalAttempt > 0 ? sharedTotalAttempt : sumAttempts
    const totalText = formatBengaliCountWord(totalAttempt, useBengaliWords)
    return `${joinBengaliClauses(clauses)} সহ মোট ${totalText} প্রশ্নের উত্তর দিতে হবে।`
  }

  const clauses = activeItems.map((item) => {
    const label = item.label.trim()
    const attempt = item.attemptCount > 0 ? item.attemptCount : item.providedCount
    const isAll = item.providedCount > 0 && attempt >= item.providedCount

    if (isAll) {
      return label ? `${label} থেকে সবগুলো প্রশ্নের উত্তর` : "সবগুলো প্রশ্নের উত্তর"
    }
    const countText = formatBengaliCountWord(attempt, useBengaliWords)
    return label
      ? `${label} থেকে যেকোনো ${countText} প্রশ্নের উত্তর`
      : `যেকোনো ${countText} প্রশ্নের উত্তর`
  })

  return `${joinBengaliClauses(clauses)} দিতে হবে।`
}

/**
 * Resolves `{{summary}}` (or `{{subsection_rules}}`) inside a section instruction template.
 */
export function resolveSectionInstructionTemplate(
  template: string,
  items: SectionInstructionItem[],
  options: DynamicSectionSummaryOptions = {}
): string {
  const summary = buildDynamicSectionSummary(items, options)
  const replaced = template.replace(SUMMARY_TOKEN_REGEX, summary)
  return replaced.replace(/\s{2,}/g, " ").replace(/\s+\]/g, "]").trim()
}
