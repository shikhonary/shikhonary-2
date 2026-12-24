import { BD_LOCATION_NAMES_BN, BD_LOCATION_NAMES_EN } from "./bd-locations"

export type ReferenceCategory =
  | "BOARD"
  | "CADET"
  | "SCHOOL"
  | "TEST_EXAM"
  | "TEXTBOOK"
  | "OTHER"

export interface ReferenceCategoryConfig {
  key: ReferenceCategory
  labelBn: string
  labelEn: string
  icon: string
  order: number
}

export const REFERENCE_CATEGORIES: Record<ReferenceCategory, ReferenceCategoryConfig> = {
  BOARD: {
    key: "BOARD",
    labelBn: "বোর্ড প্রশ্ন",
    labelEn: "Board Exams",
    icon: "🏛️",
    order: 1,
  },
  CADET: {
    key: "CADET",
    labelBn: "ক্যাডেট কলেজ",
    labelEn: "Cadet Colleges",
    icon: "🎖️",
    order: 2,
  },
  SCHOOL: {
    key: "SCHOOL",
    labelBn: "শীর্ষস্থানীয় বিদ্যালয় ও কলেজ",
    labelEn: "Top Schools & Colleges",
    icon: "🏫",
    order: 3,
  },
  TEST_EXAM: {
    key: "TEST_EXAM",
    labelBn: "নির্বাচনী পরীক্ষা (নি. প.)",
    labelEn: "Test Examinations",
    icon: "📝",
    order: 4,
  },
  TEXTBOOK: {
    key: "TEXTBOOK",
    labelBn: "বোর্ড বই / পাঠ্যবই",
    labelEn: "Textbook / Board Book",
    icon: "📖",
    order: 5,
  },
  OTHER: {
    key: "OTHER",
    labelBn: "অন্যান্য রেফারেন্স",
    labelEn: "Other References",
    icon: "📌",
    order: 6,
  },
}

/**
 * Automatically classifies educational references into logical categories
 * for curriculum tagging, filtering, and grouped selection dropdowns.
 */
export function categorizeReference(ref: string | null | undefined): ReferenceCategory {
  if (!ref || typeof ref !== "string") return "OTHER"
  const trimmed = ref.trim()

  // 1. Board Book / Textbook
  if (/বোর্ড\s*বই|পাঠ্যবই|textbook/i.test(trimmed)) {
    return "TEXTBOOK"
  }

  // 2. Cadet Colleges
  if (/ক্যাডেট\s*কলেজ|cadet\s*college/i.test(trimmed)) {
    return "CADET"
  }

  // 3. Board Exams (e.g. ঢা. বো. ২০, য. বো. ১৬, চ. বো. ২৩, ঢাকা বোর্ড, Board 2024, etc.)
  if (
    /(?:ঢা|রা|কু|য|চ|ব|সি|দি|মা|কা|ম)\.\s*বো\./.test(trimmed) ||
    /বোর্ড\s*(?:পরীক্ষা|[০-৯\d]{2,4})?/i.test(trimmed) ||
    /\b(?:Dhaka|Rajshahi|Comilla|Jessore|Chittagong|Barisal|Sylhet|Dinajpur|Mymensingh|Madrasah|Technical)\s*Board\b/i.test(trimmed) ||
    /\bBoard\s*[\d]{2,4}\b/i.test(trimmed)
  ) {
    return "BOARD"
  }

  // 4. Test Exams & Model Tests (e.g. নি. প. ২০২৫, নির্বাচনী পরীক্ষা, মডেল টেস্ট)
  if (/নি\.\s*প\.|নির্বাচনী|মডেল\s*টেস্ট|টেস্ট\s*পরীক্ষা|প্রাক-নির্বাচনী/i.test(trimmed)) {
    return "TEST_EXAM"
  }

  // 5. Top Schools, Colleges, Academies & Institutes
  if (/স্কুল|হাইস্কুল|বিদ্যালয়|বিদ্যালয়|বিদ্যানিকেতন|বিদ্যাপীঠ|নিকেতন|একাডেমি|একাডেমী|ইনস্টিটিউট|ইনস্টিটিউশন|মাদ্রাসা|মাদরাসা|কলেজ|জিলা|School|College|High School|Academy|Institute|Institution|ল্যাবরেটরি|ল্যাবরেটরী|ক্যান্টনমেন্ট|পাবলিক|মডেল/i.test(trimmed)) {
    return "SCHOOL"
  }

  return "OTHER"
}

export interface NormalizeReferenceOptions {
  /** Board display format: "short" ("ব. বো. ২৬") or "full" ("বরিশাল বোর্ড ২০২৬"). Default: "short". */
  boardStyle?: "short" | "full"
  /** Year format: "short" (2-digit "২৬") or "full" (4-digit "২০২৬"). Defaults to "full" when boardStyle is "full", else "short". */
  yearStyle?: "short" | "full"
  /**
   * How to handle trailing addresses/cities on school/college references:
   * - "keep-district" (default, Option B): rejoins split district/area tokens into
   *   a single tag ("বীণাপাণি সরকারি বালিকা উচ্চ বিদ্যালয়, গোপালগঞ্জ"), dropping only
   *   location words already present in the school name itself.
   * - "smart": strips trailing city/address from unique institution names while
   *   keeping city/branch for ambiguous multi-branch institutions.
   * - "always": strips everything after the first comma.
   * - "never": preserves the address as-is.
   */
  stripSchoolAddress?: "keep-district" | "smart" | "always" | "never"
}

const BN_TO_EN_DIGITS: Record<string, string> = {
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
}
const EN_TO_BN_DIGITS: Record<string, string> = {
  "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪",
  "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯",
}

function toEnDigits(str: string): string {
  return str.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
}

function toBnDigits(str: string): string {
  return str.replace(/[0-9]/g, (d) => EN_TO_BN_DIGITS[d] || d)
}

function normalizeYearTokenToBn4(rawYear: string): string {
  const en = toEnDigits(rawYear.replace(/['’\-]/g, "").trim())
  if (/^\d{4}$/.test(en)) return toBnDigits(en)
  // Fix 3-digit OCR typo like "২১৬" -> "2016"
  if (/^2\d{2}$/.test(en)) return toBnDigits(`20${en.slice(1)}`)
  if (/^\d{2}$/.test(en)) {
    const num = parseInt(en, 10)
    const century = num >= 70 ? "19" : "20"
    return toBnDigits(`${century}${en}`)
  }
  return toBnDigits(en)
}

function formatYearBn(rawYear: string, yearStyle: "short" | "full"): string {
  const bn4 = normalizeYearTokenToBn4(rawYear)
  if (yearStyle === "short" && bn4.length === 4) {
    return bn4.slice(2)
  }
  return bn4
}

interface BoardDefinition {
  short: string
  full: string
  /** Matches standalone board token (without "বো." / "বোর্ড") */
  tokenPattern: RegExp
  /** Matches full board reference prefix at start of a string */
  pattern: RegExp
}

const BOARD_DEFINITIONS: BoardDefinition[] = [
  {
    short: "ঢা. বো.",
    full: "ঢাকা বোর্ড",
    tokenPattern: /^(?:ঢা\.?|ঢ\.?|ঢাকা|Dhaka)$/i,
    pattern: /^(?:(?:ঢা|ঢ)\.?\s*বো\.?|ঢাকা[\s\-]*বোর্ড(?:ের)?|Dhaka[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "রা. বো.",
    full: "রাজশাহী বোর্ড",
    tokenPattern: /^(?:রা\.?|র\.?|রি\.?|রু\.?|রাজশাহী|Rajshahi)$/i,
    pattern: /^(?:(?:রা|র|রি|রু)\.?\s*বো\.?|রাজশাহী[\s\-]*বোর্ড(?:ের)?|Rajshahi[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "কু. বো.",
    full: "কুমিল্লা বোর্ড",
    tokenPattern: /^(?:কু\.?|কুমিল্লা|Comilla|Cumilla)$/i,
    pattern: /^(?:কু\.?\s*বো\.?|কুমিল্লা[\s\-]*বোর্ড(?:ের)?|(?:Comilla|Cumilla)[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "য. বো.",
    full: "যশোর বোর্ড",
    tokenPattern: /^(?:য\.?|যি\.?|যশোর|Jessore|Jashore)$/i,
    pattern: /^(?:(?:য|যি)\.?\s*বো\.?|যশোর[\s\-]*বোর্ড(?:ের)?|(?:Jessore|Jashore)[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "চ. বো.",
    full: "চট্টগ্রাম বোর্ড",
    tokenPattern: /^(?:চ\.?|চি\.?|চা\.?|চু\.?|চট্টগ্রাম|Chittagong|Chattogram)$/i,
    pattern: /^(?:(?:চ|চি|চা|চু)\.?\s*বো\.?|চট্টগ্রাম[\s\-]*বোর্ড(?:ের)?|(?:Chittagong|Chattogram)[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "ব. বো.",
    full: "বরিশাল বোর্ড",
    tokenPattern: /^(?:ব\.?|বি\.?|বা\.?|বু\.?|বরিশাল|Barisal|Barishal)$/i,
    pattern: /^(?:(?:ব|বি|বা|বু)\.?\s*বো\.?|বরিশাল[\s\-]*বোর্ড(?:ের)?|(?:Barisal|Barishal)[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "সি. বো.",
    full: "সিলেট বোর্ড",
    tokenPattern: /^(?:সি\.?|স\.?|সিলেট|Sylhet)$/i,
    pattern: /^(?:(?:সি|স)\.?\s*বো\.?|সিলেট[\s\-]*বোর্ড(?:ের)?|Sylhet[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "দি. বো.",
    full: "দিনাজপুর বোর্ড",
    tokenPattern: /^(?:দি\.?|দ\.?|দা\.?|দিনাজপুর|Dinajpur)$/i,
    pattern: /^(?:(?:দি|দ|দা)\.?\s*বো\.?|দিনাজপুর[\s\-]*বোর্ড(?:ের)?|Dinajpur[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "ম. বো.",
    full: "ময়মনসিংহ বোর্ড",
    tokenPattern: /^(?:ম\.?|মি\.?|ম[য়য]়?মনসিংহ|Mymensingh)$/i,
    pattern: /^(?:(?:ম|মি)\.?\s*(?:বো|রো)\.?|ম[য়য]়?মনসিংহ[\s\-]*বোর্ড(?:ের)?|Mymensingh[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "মা. বো.",
    full: "মাদ্রাসা বোর্ড",
    tokenPattern: /^(?:মা\.?|মাদ্?রাসা|Madrasah?)$/i,
    pattern: /^(?:মা\.?\s*বো\.?|মাদ্?রাসা[\s\-]*বোর্ড(?:ের)?|Madrasah?[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "কা. বো.",
    full: "কারিগরি বোর্ড",
    tokenPattern: /^(?:কা\.?|কারিগরি|Technical)$/i,
    pattern: /^(?:কা\.?\s*বো\.?|কারিগরি[\s\-]*বোর্ড(?:ের)?|Technical[\s\-]*Board)(?:\s*পরীক্ষা)?/i,
  },
  {
    short: "সকল বোর্ড",
    full: "সকল বোর্ড",
    tokenPattern: /^(?:সকল|সম্মিলিত|All)$/i,
    pattern: /^(?:সকল\.?\s*(?:বোর্ড(?:ের)?|বো\.?)(?:\s*র্ড)?|সম্মিলিত[\s\-]*বোর্ড(?:ের)?|All[\s\-]*Boards?)(?:\s*পরীক্ষা)?/i,
  },
]

/** Hallucinated / non-existent board prefixes from OCR/AI extraction */
const INVALID_BOARD_PATTERN =
  /^(?:(?:হ|ছ|ঘ|উ|হু|ই)\.?\s*বো\.?|হবিগঞ্জ\s*বোর্ড|রংপুর\s*বোর্ড|বগু[ড়ড]়?া\s*বোর্ড)/i

function findBoardByToken(token: string): BoardDefinition | undefined {
  const cleaned = token
    .normalize("NFC")
    .replace(/\s*(?:বো|রো)\.?$/i, "")
    .replace(/\s*বোর্ড(?:ের)?$/i, "")
    .replace(/[\s\-]*Board$/i, "")
    .trim()
  if (!cleaned) return undefined
  return BOARD_DEFINITIONS.find((b) => b.tokenPattern.test(cleaned))
}

function extractFormattedYears(text: string, yearStyle: "short" | "full"): string[] {
  const yearTokens = text.match(
    /['’\-]?(?:(?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2}|[২2][০-৯\d]{2}|[০-৯\d]{2})(?![০-৯\d])/g
  )
  if (!yearTokens || yearTokens.length === 0) return []
  return Array.from(new Set(yearTokens.map((y) => formatYearBn(y, yearStyle))))
}

function hasOnlyYearsAndSeparators(text: string): boolean {
  const leftover = text
    .replace(/['’\-]?(?:(?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2}|[২2][০-৯\d]{2}|[০-৯\d]{2})/g, "")
    .replace(/[\s,;\/ও&\-–—'’()]+/g, "")
  return leftover.length === 0
}

function isKnownLocationName(name: string): boolean {
  const norm = name.normalize("NFC").trim()
  if (!norm) return false
  return BD_LOCATION_NAMES_BN.has(norm) || BD_LOCATION_NAMES_EN.has(norm.toLowerCase())
}

/**
 * Detects whether a standalone reference array element is actually a Bangladesh
 * Division/District/Upazila/neighborhood fragment split off from a preceding
 * school reference (e.g. "গোপালগঞ্জ", "উল্লাপাড়া", "তেজগাঁও ঢাকা", "ঢাকা ২০২৫").
 */
function parseStandaloneLocationToken(
  raw: string | null | undefined,
): { location: string; year?: string } | null {
  if (!raw || typeof raw !== "string") return null
  const cleaned = raw
    .normalize("NFC")
    .replace(/^[\[\(]+|[\]\)]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!cleaned) return null

  const yearMatch = cleaned.match(
    /(?:\s+|,\s*)['’\-]?((?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2})$/
  )
  const base = yearMatch ? cleaned.slice(0, yearMatch.index).trim() : cleaned
  const year = yearMatch ? formatYearBn(yearMatch[1]!, "full") : undefined
  if (!base) return null

  if (isKnownLocationName(base)) {
    return { location: base, year }
  }

  // Handle two space-separated locations without comma (e.g. "তেজগাঁও ঢাকা")
  const words = base.split(" ").filter(Boolean)
  if (
    words.length === 2 &&
    isKnownLocationName(words[0]!) &&
    isKnownLocationName(words[1]!)
  ) {
    return { location: `${words[0]!}, ${words[1]!}`, year }
  }

  return null
}

/**
 * Institutions whose name alone is ambiguous across Bangladesh without a city,
 * district, or branch qualifier (e.g., "ক্যান্টনমেন্ট পাবলিক স্কুল ও কলেজ, রংপুর").
 */
const AMBIGUOUS_INSTITUTION_PATTERN =
  /ক্যান্টনমেন্ট\s*পাবলিক|বিএএফ\s*শাহীন|বি\.?\s*এ\.?\s*এফ\.?\s*শাহীন|নৌবাহিনী|গভর্নমেন্ট\s*ল্যাবরেটরি|গভ\.?\s*ল্যাবরেটরি|পুলিশ\s*লাইন্স?|আইডি[য়য]়?াল\s*স্কুল|আদর্শ\s*উচ্চ\s*বিদ্যাল|সরকারি\s*বালিকা\s*উচ্চ\s*বিদ্যাল|সরকারি\s*বালক\s*উচ্চ\s*বিদ্যাল|সরকারি\s*উচ্চ\s*বিদ্যাল|সরকারি\s*পাইলট|সরকারি\s*মডেল|সরকারি\s*কলেজ|Cantonment\s*Public|BAF\s*Shaheen|Navy\s*(?:School|College)|Government\s*Laboratory|Police\s*Lines|Ideal\s*School/i

/**
 * Identifies references that are actually source types, curriculum classifications,
 * cognitive domains, or broken/orphan fragments rather than valid references.
 */
export function isIgnoredReference(ref: string | null | undefined): boolean {
  if (!ref || typeof ref !== "string") return true
  const trimmed = ref.normalize("NFC").replace(/\s+/g, " ").trim()
  if (!trimmed) return true

  // 1. Source compilation / Guide books
  if (/সহায়ক\s*সংকলন|সহায়ক\s*সংকলন/i.test(trimmed)) return true
  if (/^(?:গাইড\s*বুক|বৃত্তি\s*সহায়িকা|বৃত্তি\s*সহায়িকা|মডেল\s*টেস্ট\s*সংকলন)$/i.test(trimmed)) return true

  // 2. Cognitive domains / Bloom's taxonomy
  if (/^(?:জ্ঞান|অনুধাবন|প্রয়োগ|প্রয়োগ|উচ্চতর\s*দক্ষতা)$/i.test(trimmed)) return true

  // 3. Pure digits or single stray punctuation (e.g. "3", "25")
  if (/^[০-৯\d\s.,\-–—'"’‘()]+$/.test(trimmed)) return true

  // 4. Orphan city/district/upazila fragment when evaluated standalone (not rejoined to a preceding school)
  if (parseStandaloneLocationToken(trimmed) !== null) return true

  return false
}

/**
 * Expands and normalizes a single raw reference string into 0, 1, or multiple
 * clean atomic tags (e.g. "ঢা. বো. রা. বো., দি. বো. ২২, ২০" ->
 * ["ঢা. বো. ২২", "ঢা. বো. ২০", "রা. বো. ২২", "রা. বো. ২০", "দি. বো. ২২", "দি. বো. ২০"]).
 */
export function expandAndNormalizeReference(
  ref: string | null | undefined,
  options: NormalizeReferenceOptions = {},
): string[] {
  if (!ref || typeof ref !== "string") return []
  const {
    boardStyle = "short",
    yearStyle = boardStyle === "full" ? "full" : "short",
    stripSchoolAddress = "keep-district",
  } = options

  // Strip surrounding brackets/quotes, trailing "(Modified", "(কর্মশালা", etc., and normalize Unicode NFC
  const cleaned = ref
    .normalize("NFC")
    .replace(/\(\s*Modified\s*\)?/gi, "")
    .replace(/\(\s*কর্মশালা\s*\)?/gi, "")
    .replace(/\b(বো\.|বোর্ড)\s+র্ড\b/g, "$1")
    .replace(/(বো\.|বোর্ড)\s+র্ড(?=\s|$)/g, "$1")
    .replace(/^[\[\(]+|[\]\)]+$/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .trim()

  if (isIgnoredReference(cleaned)) return []
  if (INVALID_BOARD_PATTERN.test(cleaned)) return []

  // Skip schools that happen to contain "বোর্ড" (e.g. "ক্যান্টনমেন্ট বোর্ড হাই স্কুল", "শিক্ষাবোর্ড মডেল কলেজ")
  const isBoardNamedSchool =
    /ক্যান্টনমেন্ট\s*বোর্ড|শিক্ষা\s*বোর্ড.*(?:কলেজ|স্কুল|বিদ্যাল)/i.test(cleaned)

  // 0. Institutional board label: "মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, যশোর ২০২৪"
  if (!isBoardNamedSchool) {
    const eduBoardMatch = cleaned.match(
      /^মাধ্যমিক\s*ও\s*উচ্চ\s*মাধ্যমিক\s*শিক্ষা\s*বোর্ড(?:,\s*([^\s০-৯\d]+))?(.*)$/i
    )
    if (eduBoardMatch) {
      const boardCity = eduBoardMatch[1]?.trim()
      const rest = eduBoardMatch[2]?.trim() || ""
      if (boardCity) {
        const board = findBoardByToken(boardCity)
        if (board) {
          const label = boardStyle === "full" ? board.full.normalize("NFC") : board.short.normalize("NFC")
          const years = extractFormattedYears(rest, yearStyle)
          return years.length > 0 ? years.map((y) => `${label} ${y}`) : [label]
        }
      }
      return []
    }
  }

  // 1a. Group-by-Year Token-Stream Parser for multi-board / multi-year / board+school strings
  if (!isBoardNamedSchool && /(?:বো\.|রো\.|বোর্ড|Board)/i.test(cleaned)) {
    // Insert commas where adjacent boards were concatenated without commas:
    // e.g. "ঢা. বো. রা. বো." -> "ঢা. বো., রা. বো."
    // e.g. "সি. ব. বো. ২০২৩" -> "সি., ব. বো. ২০২৩"
    // e.g. "য. রা. ২১" -> "য., রা. ২১"
    const separated = cleaned
      .replace(/\s*\/\s*/g, ", ")
      .replace(/((?:বো|রো)\.)\s+(?=[ঢরকযচবসদমধভখগনপফ])/g, "$1, ")
      .replace(/((?:ঢা|ঢ|রা|র|কু|য|যি|চ|চি|চা|ব|বি|বা|সি|স|দি|দ|ম|মি|মা|কা)\.)\s+(?=(?:ঢা|ঢ|রা|র|কু|য|যি|চ|চি|চা|ব|বি|বা|সি|স|দি|দ|ম|মি|মা|কা)\.)/g, "$1, ")
      // Handle "দি. বো. ১৯ যশোর সরকারি বালিকা উচ্চ বিদ্যালয়" (board + year followed by space + school)
      .replace(/((?:বো|রো)\.\s*['’\-]?[০-৯\d]{2,4})\s+(?=[অ-হA-Za-z])/g, "$1, ")

    const segments = separated
      .split(/\s*(?:,|;|\sও\s|\s&\s)\s*/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (segments.length >= 2) {
      const expanded: string[] = []
      let currentBoards: BoardDefinition[] = []
      let lastGroupHadYears = false
      const trailingNonBoardSegments: string[] = []
      let foundAnyBoard = false

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]!

        // Once we hit a non-board segment (e.g. a school name), collect the rest as a school ref
        if (trailingNonBoardSegments.length > 0) {
          trailingNonBoardSegments.push(seg)
          continue
        }

        // Ignore hallucinated board tokens inside a multi-board list (e.g. "হ. বো. ১৯")
        if (INVALID_BOARD_PATTERN.test(seg)) {
          continue
        }

        // Try matching board prefix + optional year(s)
        let matchedBoard: BoardDefinition | undefined
        let segRest = ""
        for (const b of BOARD_DEFINITIONS) {
          const m = seg.match(b.pattern)
          if (m) {
            matchedBoard = b
            segRest = seg.slice(m[0].length).trim()
            break
          }
        }

        if (matchedBoard && (!segRest || hasOnlyYearsAndSeparators(segRest))) {
          foundAnyBoard = true
          if (lastGroupHadYears) {
            currentBoards = []
            lastGroupHadYears = false
          }
          currentBoards.push(matchedBoard)

          const segYears = extractFormattedYears(segRest, yearStyle)
          if (segYears.length > 0) {
            for (const b of currentBoards) {
              const label = boardStyle === "full" ? b.full.normalize("NFC") : b.short.normalize("NFC")
              for (const y of segYears) {
                expanded.push(`${label} ${y}`)
              }
            }
            lastGroupHadYears = true
          }
          continue
        }

        // Try bare board token (e.g. "ঢা." or "ময়মনসিংহ")
        const bareBoard = findBoardByToken(seg)
        if (bareBoard) {
          foundAnyBoard = true
          if (lastGroupHadYears) {
            currentBoards = []
            lastGroupHadYears = false
          }
          currentBoards.push(bareBoard)
          continue
        }

        // Try standalone year(s) attached to the current board group (e.g. "২২, ২০")
        if (currentBoards.length > 0 && hasOnlyYearsAndSeparators(seg)) {
          const segYears = extractFormattedYears(seg, yearStyle)
          if (segYears.length > 0) {
            for (const b of currentBoards) {
              const label = boardStyle === "full" ? b.full.normalize("NFC") : b.short.normalize("NFC")
              for (const y of segYears) {
                expanded.push(`${label} ${y}`)
              }
            }
            lastGroupHadYears = true
            continue
          }
        }

        // Otherwise this starts a non-board trailing ref (e.g. school name + city)
        if (foundAnyBoard) {
          trailingNonBoardSegments.push(seg)
        } else {
          // First segment wasn't a board -> bail out of multi-board parsing
          foundAnyBoard = false
          break
        }
      }

      if (foundAnyBoard) {
        // Flush any remaining boards that had no year
        if (!lastGroupHadYears && currentBoards.length > 0) {
          for (const b of currentBoards) {
            const label = boardStyle === "full" ? b.full.normalize("NFC") : b.short.normalize("NFC")
            expanded.push(label)
          }
        }

        // Normalize any trailing school ref (e.g. "বিএএফ শাহীন কলেজ, কুর্মিটোলা, ঢাকা")
        if (trailingNonBoardSegments.length > 0) {
          const trailingRaw = trailingNonBoardSegments.join(", ")
          expanded.push(...expandAndNormalizeReference(trailingRaw, options))
        }

        if (expanded.length > 0) {
          return expanded
        }
      }
    }
  }

  // 1b. Single Board Exam with 0, 1, or multiple years (e.g. "ম. বো. ২৬", "ব. বো. ২০২০, ২০১৯", "Chattogram-Board 2022 & 2020")
  if (!isBoardNamedSchool) {
    for (const board of BOARD_DEFINITIONS) {
      const match = cleaned.match(board.pattern)
      if (match) {
        const rest = cleaned.slice(match[0].length).trim()
        const label = boardStyle === "full" ? board.full.normalize("NFC") : board.short.normalize("NFC")

        if (!rest) return [label]

        if (hasOnlyYearsAndSeparators(rest)) {
          const years = extractFormattedYears(rest, yearStyle)
          if (years.length > 0) {
            return years.map((y) => `${label} ${y}`)
          }
        }

        return [`${label} ${toBnDigits(rest)}`]
      }
    }
  }

  // 2. Test Exams ("নি. প. ২৫", "নি.প. ২০২৫", "নি. প. '২৫", "নির্বাচনী পরীক্ষা ২০২৫")
  const testExamMatch = cleaned.match(
    /^(?:নি\.?\s*প\.?|নির্বাচনী(?:\s*পরীক্ষা)?)\s*['’\-–—]?\s*(.+)$/i
  )
  if (testExamMatch && hasOnlyYearsAndSeparators(testExamMatch[1]!)) {
    const years = extractFormattedYears(testExamMatch[1]!, yearStyle)
    if (years.length > 0) {
      const label = boardStyle === "full" ? "নির্বাচনী পরীক্ষা" : "নি. প."
      return years.map((y) => `${label} ${y}`)
    }
  }

  // 3. Primary Education Completion Exam ("প্রা.শি.স.প. '১৯", "প্রা.শি.স.প.-২০১৮", "প্রা.শি.স.প. '১৯, '১৮")
  const pecMatch = cleaned.match(
    /^(?:প্রা\.?\s*শি\.?\s*স\.?(?:\s*প\.?)?)\s*['’\-–—]?\s*(.+)$/i
  )
  if (pecMatch && hasOnlyYearsAndSeparators(pecMatch[1]!)) {
    const years = extractFormattedYears(pecMatch[1]!, yearStyle)
    if (years.length > 0) {
      const label = boardStyle === "full" ? "প্রাথমিক শিক্ষা সমাপনী পরীক্ষা" : "প্রা.শি.স.প."
      return years.map((y) => `${label} ${y}`)
    }
  }

  // 4. School / College / Cadet College normalization & smart address stripping
  const category = isBoardNamedSchool ? "SCHOOL" : categorizeReference(cleaned)
  if (category === "SCHOOL" || category === "CADET") {
    let working = cleaned
    let trailingYear = ""
    const trailingYearMatch = working.match(/[\s,]+['’\-]?((?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2})$/)
    if (trailingYearMatch) {
      trailingYear = formatYearBn(trailingYearMatch[1]!, "full")
      working = working.slice(0, trailingYearMatch.index).trim()
    }

    if (stripSchoolAddress !== "never" && working.includes(",")) {
      const parts = working
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean)

      if (parts.length >= 2) {
        const schoolName = parts[0]!

        if (stripSchoolAddress === "always") {
          working = schoolName
        } else if (stripSchoolAddress === "keep-district") {
          // Option B: Keep rejoined district/area in one clean tag, removing only
          // redundant location tokens already contained inside `schoolName`
          const seenLocs = new Set<string>()
          const keptLocs: string[] = []
          for (const loc of parts.slice(1)) {
            if (!loc || seenLocs.has(loc)) continue
            seenLocs.add(loc)
            if (schoolName.includes(loc)) continue
            keptLocs.push(loc)
          }
          working = keptLocs.length > 0 ? `${schoolName}, ${keptLocs.join(", ")}` : schoolName
        } else {
          const isAmbiguous =
            category === "SCHOOL" && AMBIGUOUS_INSTITUTION_PATTERN.test(schoolName)

          if (isAmbiguous) {
            const lastPart = parts[parts.length - 1]!
            if (parts.length >= 3) {
              working = `${schoolName}, ${parts[1]!}`
            } else if (schoolName.includes(lastPart)) {
              working = schoolName
            } else {
              working = `${schoolName}, ${lastPart}`
            }
          } else {
            working = schoolName
          }
        }
      }
    }

    return [trailingYear ? `${working} ${trailingYear}` : working]
  }

  return [cleaned]
}

/**
 * Normalizes a single question reference string into a clean, canonical format.
 * If the input expands into multiple tags, joins them with ", ".
 */
export function normalizeReference(
  ref: string | null | undefined,
  options: NormalizeReferenceOptions = {},
): string | null {
  const expanded = expandAndNormalizeReference(ref, options)
  if (expanded.length === 0) return null
  return expanded.join(", ")
}

/**
 * Rejoins adjacent comma-split `[school, district]` or `[school, upazila, district]`
 * elements, then expands, normalizes, filters ignored/orphan entries, and deduplicates.
 */
export function normalizeReferences(
  refs: ReadonlyArray<string | null | undefined> | null | undefined,
  options: NormalizeReferenceOptions = {},
): string[] {
  if (!Array.isArray(refs) || refs.length === 0) return []

  // Step 1: Rejoin adjacent [SCHOOL | CADET, standaloneLocation, (optional 2nd location)]
  const rejoined: string[] = []
  for (let i = 0; i < refs.length; i++) {
    const rawCur = refs[i]
    if (!rawCur || typeof rawCur !== "string") continue
    let cur = rawCur.normalize("NFC").replace(/\s+/g, " ").trim()
    if (!cur) continue

    const isBoardSchool =
      /ক্যান্টনমেন্ট\s*বোর্ড|শিক্ষা\s*বোর্ড.*(?:কলেজ|স্কুল|বিদ্যাল)/i.test(cur)
    const cat = isBoardSchool ? "SCHOOL" : categorizeReference(cur)
    const alreadyHasTrailingYear =
      /[\s,]+['’\-]?(?:(?:19|20)\d{2}|(?:১৯|২০)[০-৯]{2})$/.test(cur)

    if ((cat === "SCHOOL" || cat === "CADET") && !alreadyHasTrailingYear) {
      const next1 = i + 1 < refs.length ? parseStandaloneLocationToken(refs[i + 1]) : null
      if (next1) {
        cur = `${cur}, ${next1.location}`
        i += 1
        if (next1.year) {
          cur = `${cur} ${next1.year}`
        } else {
          const next2 = i + 1 < refs.length ? parseStandaloneLocationToken(refs[i + 1]) : null
          if (next2) {
            cur = `${cur}, ${next2.location}`
            if (next2.year) cur = `${cur} ${next2.year}`
            i += 1
          }
        }
      }
    }

    rejoined.push(cur)
  }

  // Step 2: Expand, normalize, and deduplicate
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of rejoined) {
    const expanded = expandAndNormalizeReference(raw, options)
    for (const item of expanded) {
      if (!seen.has(item)) {
        seen.add(item)
        result.push(item)
      }
    }
  }

  return result
}

/**
 * Sanitizes an incoming `reference` array on question create/update/import/seed:
 * - Strips `"বোর্ড বই"` / `"বোর্ড বইয়ের নমুনা প্রশ্ন ও উত্তর"` (which belong in `source`, not `reference`)
 * - Strips noisy placeholders like `"বোর্ড পরীক্ষা ২০১১"`
 * - Rejoins adjacent `[school, district]` pairs (Option B: `keep-district`)
 * - Splits & normalizes all boards/PEC/test-exams into atomic 2-digit tags (`"ব. বো. ২৬"`).
 */
export function sanitizeQuestionReferences(
  refs: ReadonlyArray<string | null | undefined> | null | undefined,
  options?: NormalizeReferenceOptions,
): string[] {
  if (!Array.isArray(refs) || refs.length === 0) return []
  const filtered = refs.filter((r) => {
    if (!r || typeof r !== "string") return false
    const t = r.normalize("NFC").trim()
    if (!t) return false
    if (t.includes("বোর্ড বই")) return false
    if (t === "বোর্ড পরীক্ষা ২০১১") return false
    return true
  })
  return normalizeReferences(filtered, {
    boardStyle: "short",
    stripSchoolAddress: "keep-district",
    ...options,
  })
}

/**
 * Resolves the `source` field when seeding/creating/updating/importing a question:
 * If `refs` contained `"বোর্ড বই"` (or `"বোর্ড বইয়ের নমুনা প্রশ্ন ও উত্তর"`), automatically
 * promotes `source` to `"বোর্ড বই"`; otherwise preserves `fallbackSource`.
 */
export function resolveSanitizedQuestionSource<TSource extends string | null | undefined>(
  refs: ReadonlyArray<string | null | undefined> | null | undefined,
  fallbackSource: TSource,
): TSource | "বোর্ড বই" {
  if (Array.isArray(refs)) {
    for (const r of refs) {
      if (typeof r === "string" && r.normalize("NFC").includes("বোর্ড বই")) {
        return "বোর্ড বই"
      }
    }
  }
  return fallbackSource
}

export function sanitizeQuestionReferenceAndSource<TSource extends string | null | undefined>(input: {
  reference?: ReadonlyArray<string | null | undefined> | null
  source?: TSource
  options?: NormalizeReferenceOptions
}): {
  reference: string[]
  source: TSource | "বোর্ড বই"
} {
  return {
    reference: sanitizeQuestionReferences(input.reference, input.options),
    source: resolveSanitizedQuestionSource(input.reference, input.source as TSource),
  }
}

/**
 * Returns the full human-readable label for a reference (ideal for hover tooltips).
 * Example: "ম. বো. ২৬" -> "ময়মনসিংহ বোর্ড ২০২৬", "নি. প. ২৫" -> "নির্বাচনী পরীক্ষা ২০২৫".
 */
export function formatReferenceTooltip(ref: string | null | undefined): string {
  if (!ref) return ""
  if (
    ref === "BOARD_ALL" ||
    ref === "BOARD_NO_YEAR" ||
    ref === "SCHOOL_ALL" ||
    ref === "CADET_ALL" ||
    ref === "OTHER_EXAM_ALL" ||
    ref.startsWith("BOARD_YEAR:")
  ) {
    return formatReferenceFilterLabel(ref)
  }
  return normalizeReference(ref, { boardStyle: "full", yearStyle: "full", stripSchoolAddress: "keep-district" }) || ref
}

const ALL_CANONICAL_BOARD_SHORTS = BOARD_DEFINITIONS.map((b) => b.short.normalize("NFC"))

const ALL_CANONICAL_BOARD_REFS: string[] = (() => {
  const list: string[] = [...ALL_CANONICAL_BOARD_SHORTS]
  for (let yr = 1990; yr <= 2035; yr++) {
    const yr4Bn = toBnDigits(String(yr))
    const yr2Bn = yr4Bn.slice(2)
    for (const short of ALL_CANONICAL_BOARD_SHORTS) {
      list.push(`${short} ${yr2Bn}`)
      list.push(`${short} ${yr4Bn}`)
    }
  }
  return list
})()

/**
 * Builds a Prisma `StringNullableListFilter` (`{ has }` or `{ hasSome }`) for a
 * board/reference filter value, supporting aggregate presets:
 * - `"BOARD_ALL"` -> all canonical board references across all years
 * - `"BOARD_YEAR:২০২৬"` -> all 12 boards for that specific year
 * - `"BOARD_NO_YEAR"` -> year-less board tags ("ঢা. বো.", "য. বো.", ...)
 * - Any single reference string -> `{ has: value }`
 */
export function buildBoardReferenceFilter(
  filterValue: string,
): { has: string } | { hasSome: string[] } {
  const trimmed = filterValue.normalize("NFC").trim()

  if (trimmed === "BOARD_ALL") {
    return { hasSome: ALL_CANONICAL_BOARD_REFS }
  }

  if (trimmed === "BOARD_NO_YEAR") {
    return { hasSome: ALL_CANONICAL_BOARD_SHORTS }
  }

  if (trimmed.startsWith("BOARD_YEAR:")) {
    const rawYr = trimmed.slice("BOARD_YEAR:".length).trim()
    const yr4 = formatYearBn(rawYr, "full")
    const yr2 = formatYearBn(rawYr, "short")
    const candidates: string[] = []
    for (const short of ALL_CANONICAL_BOARD_SHORTS) {
      candidates.push(`${short} ${yr2}`)
      if (yr4 !== yr2) {
        candidates.push(`${short} ${yr4}`)
      }
    }
    return { hasSome: candidates }
  }

  return { has: trimmed }
}

/**
 * Human-readable Bengali display label for any reference filter value
 * (including `BOARD_ALL`, `BOARD_YEAR:২০২৬`, `BOARD_NO_YEAR`, `SCHOOL_ALL`).
 */
export function formatReferenceFilterLabel(value: string | null | undefined): string {
  if (!value || value === "All") return "সকল প্রশ্ন / রেফারেন্স"
  if (value === "BOARD_ALL") return "সকল বোর্ড প্রশ্ন"
  if (value === "BOARD_NO_YEAR") return "বোর্ড প্রশ্ন (সাল ছাড়া)"
  if (value === "CADET_ALL") return "ক্যাডেট কলেজ"
  if (value === "SCHOOL_ALL") return "স্কুল ও কলেজ"
  if (value === "OTHER_EXAM_ALL") return "নির্বাচনী ও অন্যান্য"
  if (value.startsWith("BOARD_YEAR:")) {
    const yr = value.slice("BOARD_YEAR:".length).trim()
    return `বোর্ড প্রশ্ন ${yr}`
  }
  return value
}

/**
 * Extracts normalized 4-digit Bengali year from references
 * (e.g. "নি. প. ২০২৫" -> "২০২৫", "য. বো. ১৬" -> "২০১৬", "চ. বো. ২৩" -> "২০২৩").
 */
export function extractReferenceYear(ref: string | null | undefined): string | null {
  if (!ref || typeof ref !== "string") return null
  const trimmed = ref.normalize("NFC").trim()

  // Match 4-digit full year: 2020-2029 or ২০০০-২০৯৯
  const fullYrMatch = trimmed.match(/(?:20\d{2}|[২][০][০-৯]{2})/)
  if (fullYrMatch) {
    const raw = fullYrMatch[0]!
    return raw.replace(/[0-9]/g, (d) => EN_TO_BN_DIGITS[d] || d)
  }

  // Match 2-digit board/test/PEC year suffix: e.g. "য. বো. ১৬", "চ. বো. ২৩", "নি. প. '২৫", "Board 22"
  const shortMatch = trimmed.match(/(?:বো\.|Board|নি\.?\s*প\.?|প্রা\.?\s*শি\.?\s*স\.?(?:\s*প\.?)?)\s*['’\-]?\s*([০-৯\d]{2})(?![০-৯\d])/i)
  if (shortMatch) {
    const digits = shortMatch[1]!
    const enDigits = digits.replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
    const fullEn = `20${enDigits}`
    return fullEn.replace(/[0-9]/g, (d) => EN_TO_BN_DIGITS[d] || d)
  }

  return null
}

