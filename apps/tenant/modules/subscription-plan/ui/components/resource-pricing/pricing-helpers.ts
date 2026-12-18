export interface QuestionTypePricingItem {
  id: string
  nameEn: string
  nameBn: string
  label?: string | null
  mark: number
  creditCost?: number
  position: number
  descriptionEn?: string | null
  descriptionBn?: string | null
}

export type PricingCategory = "all" | "creative" | "objective" | "grammar"
export type ItemCategory = Exclude<PricingCategory, "all">

export function getQuestionCategory(item: QuestionTypePricingItem): ItemCategory {
  const en = item.nameEn.toLowerCase()
  const bn = item.nameBn.toLowerCase()

  if (
    en.includes("creative") ||
    en.includes("cq") ||
    en.includes("essay") ||
    en.includes("paragraph") ||
    en.includes("letter") ||
    en.includes("application") ||
    en.includes("composition") ||
    en.includes("amplification") ||
    bn.includes("সৃজনশীল") ||
    bn.includes("রচনা") ||
    bn.includes("অনুচ্ছেদ") ||
    bn.includes("চিঠি") ||
    bn.includes("দরখাস্ত") ||
    bn.includes("ভাব-সম্প্রসারণ")
  ) {
    return "creative"
  }

  if (
    en.includes("grammar") ||
    en.includes("parts of speech") ||
    en.includes("punctuation") ||
    en.includes("verb") ||
    en.includes("tense") ||
    en.includes("synonym") ||
    en.includes("shuddho") ||
    bn.includes("ব্যাকরণ") ||
    bn.includes("বিরাম চিহ্ন") ||
    bn.includes("পদ")
  ) {
    return "grammar"
  }

  return "objective"
}

export function getCategoryLabel(cat: PricingCategory): string {
  switch (cat) {
    case "all":
      return "সব"
    case "creative":
      return "সৃজনশীল"
    case "grammar":
      return "ব্যাকরণ"
    case "objective":
      return "নৈর্ব্যক্তিক"
  }
}

export interface SelectedEstimateRow {
  item: QuestionTypePricingItem
  count: number
  unitCost: number
  subtotal: number
}

export function computeEstimate(
  questionTypes: QuestionTypePricingItem[],
  counts: Record<string, number>
): {
  rows: SelectedEstimateRow[]
  totalQuestions: number
  totalCredits: number
} {
  const rows: SelectedEstimateRow[] = []
  let totalQuestions = 0
  let totalCredits = 0

  for (const [id, count] of Object.entries(counts)) {
    if (count <= 0) continue
    const item = questionTypes.find((q) => q.id === id)
    if (!item) continue
    const unitCost = item.creditCost ?? 1
    const subtotal = count * unitCost
    rows.push({ item, count, unitCost, subtotal })
    totalQuestions += count
    totalCredits += subtotal
  }

  return { rows, totalQuestions, totalCredits }
}
