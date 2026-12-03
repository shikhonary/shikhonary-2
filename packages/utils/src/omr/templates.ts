import { QUESTION_TYPE_CODES } from "../constants/question-type"
import { resolveDistCategory, type DistCategoryInput } from "../helpers/resolve-dist-category"
import { resolvePaperSlots } from "../helpers/resolve-paper-slots"
import type { ArucoMarkerId } from "./aruco"

export const OMR_SHEET_VERSION = 2 as const

export const OMR_PAGE_A4_MM = {
  width: 210,
  height: 297,
} as const

export const OMR_OPTION_LABELS_BN = ["ক", "খ", "গ", "ঘ"] as const
export const OMR_SET_LABELS_BN = ["ক", "খ", "গ", "ঘ"] as const

export interface OmrRectMm {
  xMm: number
  yMm: number
  widthMm: number
  heightMm: number
}

export interface OmrBubbleSpec {
  cxMm: number
  cyMm: number
  radiusMm: number
  label: string
  valueIndex: number
}

export interface OmrFiducialSpec {
  id: ArucoMarkerId
  role: "TL" | "TR" | "BR" | "BL"
  xMm: number
  yMm: number
  sizeMm: number
}

export interface OmrColumnTimingSpec {
  columnIndex: number
  topBar: OmrRectMm
  rowTicks: OmrRectMm[]
}

export interface OmrQuestionRowSpec {
  questionNumber: number
  columnIndex: number
  rowInColumn: number
  labelBox: OmrRectMm
  bubbles: OmrBubbleSpec[]
}

export interface OmrRollDigitColumnSpec {
  digitIndex: number
  writeBox: OmrRectMm
  bubbles: OmrBubbleSpec[]
}

export interface OmrTemplateSpec {
  version: typeof OMR_SHEET_VERSION
  page: {
    widthMm: number
    heightMm: number
  }
  canonicalFrame: {
    originXMm: number
    originYMm: number
    widthMm: number
    heightMm: number
    pxPerMm: number
    canonicalWidthPx: number
    canonicalHeightPx: number
  }
  fiducials: [OmrFiducialSpec, OmrFiducialSpec, OmrFiducialSpec, OmrFiducialSpec]
  qrBox: {
    xMm: number
    yMm: number
    sizeMm: number
  }
  headerZone: OmrRectMm
  rollSection: {
    enabled: boolean
    box: OmrRectMm
    columns: OmrRollDigitColumnSpec[]
  }
  setCodeSection: {
    enabled: boolean
    box: OmrRectMm
    bubbles: OmrBubbleSpec[]
  }
  instructionsBox: OmrRectMm
  dividerYMm: number
  mcqSection: {
    columns: 2 | 3 | 4
    mcqCount: number
    startQuestion: number
    sheetPage: number
    totalSheetPages: number
    totalExamQuestions: number
    rowsPerColumn: number
    rowPitchMm: number
    bubbleRadiusMm: number
    zone: OmrRectMm
    timingMarks: OmrColumnTimingSpec[]
    questions: OmrQuestionRowSpec[]
  }
}

export interface OmrBuildOptions {
  mcqCount?: number
  columns?: 2 | 3 | 4
  includeRollNumber?: boolean
  includeSetCode?: boolean
  startQuestion?: number
  sheetPage?: number
  totalSheetPages?: number
  totalExamQuestions?: number
}

export interface OmrQrPayload {
  /** Layout specification version */
  v: typeof OMR_SHEET_VERSION
  /** Question paper ID (or "standalone" / "preview-mode") */
  p: string
  /** Active MCQ question count on THIS physical page */
  n: number
  /** Column count (2, 3, or 4) */
  c: 2 | 3 | 4
  /** Number of Roll/ID digit columns (0 or 6) */
  r: 0 | 6
  /** Whether Set Code bubbles are enabled (0 or 1) */
  s: 0 | 1
  /** 1-based starting question number on this page (default 1) */
  q?: number
  /** 1-based page number of multi-page sheet (default 1) */
  pg?: number
  /** Total pages in the sheet set (default 1) */
  tp?: number
  /** Total MCQ count across the entire exam */
  tot?: number
}

/**
 * Clamps requested MCQ count to a valid printable range [1, columns * 25]
 * so every bubble maintains readable spacing on a single A4 page.
 */
export function clampOmrMcqCount(mcqCount: number | undefined, columns: 2 | 3 | 4): number {
  const maxForCols = columns * 25
  if (!mcqCount || !Number.isFinite(mcqCount) || mcqCount < 1) {
    return Math.min(40, maxForCols)
  }
  return Math.max(1, Math.min(Math.floor(mcqCount), maxForCols))
}

/**
 * Clamps full-exam MCQ count (1..100, default 40) across 1 or 2 A4 pages.
 */
export function clampTotalExamMcqCount(mcqCount: number | undefined): number {
  if (!mcqCount || !Number.isFinite(mcqCount) || mcqCount < 1) {
    return 40
  }
  return Math.max(1, Math.min(Math.floor(mcqCount), 100))
}

/**
 * Ensures a column count can physically hold `pageMcqCount` questions (25/column).
 */
export function resolveOmrColumnsForCount(
  pageMcqCount: number,
  preferredColumns: 2 | 3 | 4 = 4,
): 2 | 3 | 4 {
  if (pageMcqCount <= preferredColumns * 25) {
    return preferredColumns
  }
  if (pageMcqCount <= 75) return 3
  return 4
}

/**
 * Picks a visually balanced column count for any exam's MCQ count:
 * - 1..20   -> 2 columns (up to 10 rows/col)
 * - 21..30  -> 3 columns (e.g. 25 => 9+9+7, 30 => 10+10+10)
 * - 31..100 -> 4 columns (e.g. 40 => 10x4, 100 => 2 pages of 50)
 */
export function getRecommendedOmrColumns(totalExamMcqs: number): 2 | 3 | 4 {
  const count = clampTotalExamMcqCount(totalExamMcqs)
  const perPage = count > 50 ? Math.ceil(count / 2) : count
  if (perPage <= 20) return 2
  if (perPage <= 30) return 3
  return 4
}

export function resolveEffectiveOmrColumns(
  totalExamMcqs: number,
  omrSettings?: { columns?: number | null; autoColumns?: boolean | null } | null,
): 2 | 3 | 4 {
  const auto = omrSettings?.autoColumns !== false
  const preferred: 2 | 3 | 4 =
    omrSettings?.columns === 2 || omrSettings?.columns === 3 || omrSettings?.columns === 4
      ? omrSettings.columns
      : 4
  const count = clampTotalExamMcqCount(totalExamMcqs)
  const perPage = count > 50 ? Math.ceil(count / 2) : count
  return auto
    ? getRecommendedOmrColumns(count)
    : resolveOmrColumnsForCount(perPage, preferred)
}

export function buildOmrQrPayload(params: {
  paperId?: string | null
  mcqCount: number
  columns: 2 | 3 | 4
  includeRollNumber: boolean
  includeSetCode: boolean
  startQuestion?: number
  sheetPage?: number
  totalSheetPages?: number
  totalExamQuestions?: number
}): OmrQrPayload {
  const n = clampOmrMcqCount(params.mcqCount, params.columns)
  const q = Math.max(1, Math.floor(params.startQuestion ?? 1))
  const tp = Math.max(1, Math.floor(params.totalSheetPages ?? 1))
  const pg = Math.max(1, Math.min(tp, Math.floor(params.sheetPage ?? 1)))
  const tot = Math.max(n, Math.min(100, Math.floor(params.totalExamQuestions ?? n)))

  const base: OmrQrPayload = {
    v: OMR_SHEET_VERSION,
    p: params.paperId?.trim() || "preview-mode",
    n,
    c: params.columns,
    r: params.includeRollNumber ? 6 : 0,
    s: params.includeSetCode ? 1 : 0,
  }

  if (tp > 1 || q > 1) {
    base.q = q
    base.pg = pg
    base.tp = tp
    base.tot = tot
  }

  return base
}

export function encodeOmrQrPayload(payload: OmrQrPayload): string {
  // Keep single-page QR ultra compact (6 tokens); include 4 trailing tokens only for multi-page/offset sheets
  const tp = payload.tp ?? 1
  const q = payload.q ?? 1
  if (tp > 1 || q > 1) {
    const pg = payload.pg ?? 1
    const tot = payload.tot ?? payload.n
    return `${payload.v}|${payload.p}|${payload.n}|${payload.c}|${payload.r}|${payload.s}|${q}|${pg}|${tp}|${tot}`
  }
  return `${payload.v}|${payload.p}|${payload.n}|${payload.c}|${payload.r}|${payload.s}`
}

export function decodeOmrQrPayload(raw: string): OmrQrPayload | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (trimmed.startsWith("2|") || trimmed.startsWith("1|")) {
    const parts = trimmed.split("|")
    if (parts.length >= 6) {
      const cNum = Number(parts[3])
      const c: 2 | 3 | 4 = cNum === 2 || cNum === 3 || cNum === 4 ? cNum : 4
      const nNum = Number(parts[2])
      const n = clampOmrMcqCount(Number.isFinite(nNum) ? nNum : 40, c)
      const parsed: OmrQrPayload = {
        v: OMR_SHEET_VERSION,
        p: parts[1]?.trim() || "unknown",
        n,
        c,
        r: Number(parts[4]) === 0 ? 0 : 6,
        s: Number(parts[5]) === 1 ? 1 : 0,
      }
      if (parts.length >= 10) {
        const qNum = Number(parts[6])
        const pgNum = Number(parts[7])
        const tpNum = Number(parts[8])
        const totNum = Number(parts[9])
        parsed.q = Number.isFinite(qNum) && qNum >= 1 ? Math.floor(qNum) : 1
        parsed.tp = Number.isFinite(tpNum) && tpNum >= 1 ? Math.floor(tpNum) : 1
        parsed.pg =
          Number.isFinite(pgNum) && pgNum >= 1 ? Math.min(parsed.tp, Math.floor(pgNum)) : 1
        parsed.tot =
          Number.isFinite(totNum) && totNum >= n ? Math.min(100, Math.floor(totNum)) : n
      }
      return parsed
    }
  }

  try {
    const parsed = JSON.parse(trimmed)
    if (!parsed || typeof parsed !== "object") return null
    const c = parsed.c === 2 || parsed.c === 3 || parsed.c === 4 ? parsed.c : 4
    const n = clampOmrMcqCount(typeof parsed.n === "number" ? parsed.n : 40, c)
    return {
      v: OMR_SHEET_VERSION,
      p: typeof parsed.p === "string" && parsed.p.trim() ? parsed.p : "unknown",
      n,
      c,
      r: parsed.r === 0 ? 0 : 6,
      s: parsed.s === 1 ? 1 : 0,
    }
  } catch {
    return null
  }
}

/**
 * Deterministic A4 (210mm x 297mm) OMR Sheet geometry builder.
 * Every coordinate is specified in millimeters from the top-left corner of the page
 * and maps 1:1 (10 px/mm) into the canonical 1880x2720px warped fiducial frame.
 */
export function buildOmrTemplateSpec(options: OmrBuildOptions = {}): OmrTemplateSpec {
  const columns: 2 | 3 | 4 = options.columns === 2 || options.columns === 3 || options.columns === 4 ? options.columns : 4
  const mcqCount = clampOmrMcqCount(options.mcqCount, columns)
  const startQuestion = Math.max(1, Math.floor(options.startQuestion ?? 1))
  const totalSheetPages = Math.max(1, Math.min(4, Math.floor(options.totalSheetPages ?? 1)))
  const sheetPage = Math.max(1, Math.min(totalSheetPages, Math.floor(options.sheetPage ?? 1)))
  const totalExamQuestions = Math.max(
    mcqCount,
    Math.min(100, Math.floor(options.totalExamQuestions ?? mcqCount)),
  )
  const includeRollNumber = options.includeRollNumber ?? true
  const includeSetCode = options.includeSetCode ?? false

  // Safe 11mm page inset (12mm-14mm clear at bottom-right protects against CamScanner watermark & crop)
  const fiducials: OmrTemplateSpec["fiducials"] = [
    { id: 0, role: "TL", xMm: 11, yMm: 11, sizeMm: 11 },
    { id: 1, role: "TR", xMm: 188, yMm: 11, sizeMm: 11 },
    { id: 2, role: "BR", xMm: 188, yMm: 272, sizeMm: 11 },
    { id: 3, role: "BL", xMm: 11, yMm: 272, sizeMm: 11 },
  ]

  const canonicalFrame = {
    originXMm: 11,
    originYMm: 11,
    widthMm: 188,
    heightMm: 272,
    pxPerMm: 10,
    canonicalWidthPx: 1880,
    canonicalHeightPx: 2720,
  }

  const qrBox = {
    xMm: 154,
    yMm: 11.5,
    sizeMm: 31,
  }

  const headerZone: OmrRectMm = {
    xMm: 25,
    yMm: 12,
    widthMm: 126,
    heightMm: 33,
  }

  // Roll / ID Grid (6 digits, 0..9 vertically)
  const rollBox: OmrRectMm = {
    xMm: 20,
    yMm: 47.5,
    widthMm: 78,
    heightMm: 62.5,
  }

  const rollColumns: OmrRollDigitColumnSpec[] = []
  if (includeRollNumber) {
    const startX = 29.5
    const colPitch = 11.8
    const writeY = 55
    const firstBubbleY = 66.5
    const rowPitch = 4.45
    const rollRadius = 1.85

    for (let dCol = 0; dCol < 6; dCol++) {
      const cx = roundMm(startX + dCol * colPitch)
      const bubbles: OmrBubbleSpec[] = []
      for (let num = 0; num <= 9; num++) {
        bubbles.push({
          cxMm: cx,
          cyMm: roundMm(firstBubbleY + num * rowPitch),
          radiusMm: rollRadius,
          label: String(num),
          valueIndex: num,
        })
      }
      rollColumns.push({
        digitIndex: dCol,
        writeBox: {
          xMm: roundMm(cx - 4.2),
          yMm: writeY,
          widthMm: 8.4,
          heightMm: 6.5,
        },
        bubbles,
      })
    }
  }

  // Set Code Section (right side alongside Roll, or top-left if Roll is disabled)
  const setBox: OmrRectMm = includeRollNumber
    ? { xMm: 103, yMm: 47.5, widthMm: 87, heightMm: 24 }
    : { xMm: 20, yMm: 47.5, widthMm: 82, heightMm: 24 }

  const setBubbles: OmrBubbleSpec[] = []
  if (includeSetCode) {
    const startX = setBox.xMm + 22
    const cy = setBox.yMm + 15.5
    for (let opt = 0; opt < 4; opt++) {
      setBubbles.push({
        cxMm: roundMm(startX + opt * 14.5),
        cyMm: roundMm(cy),
        radiusMm: 2.35,
        label: OMR_SET_LABELS_BN[opt]!,
        valueIndex: opt,
      })
    }
  }

  const instructionsBox: OmrRectMm = includeRollNumber
    ? {
        xMm: 103,
        yMm: includeSetCode ? 74 : 47.5,
        widthMm: 87,
        heightMm: includeSetCode ? 36 : 62.5,
      }
    : {
        xMm: includeSetCode ? 107 : 20,
        yMm: 47.5,
        widthMm: includeSetCode ? 83 : 170,
        heightMm: 24,
      }

  const hasTopIdentityPanel = includeRollNumber || includeSetCode
  const dividerYMm = includeRollNumber ? 113 : includeSetCode ? 74.5 : 47.5
  const zoneTopMm = dividerYMm + 3.5
  const zoneBottomMm = 267
  const zoneLeftMm = 16
  const zoneWidthMm = 178

  const rowsPerColumn = Math.ceil(mcqCount / columns)
  const gridHeaderOffsetMm = 10.5
  const availableGridHeightMm = zoneBottomMm - (zoneTopMm + gridHeaderOffsetMm)
  const rowPitchMm = roundMm(Math.min(11.4, availableGridHeightMm / Math.max(rowsPerColumn, 1)))
  const bubbleRadiusMm =
    rowPitchMm >= 7.0
      ? 2.45
      : roundMm(Math.max(1.85, (rowPitchMm - 1.35) / 2))

  const colSlotWidth = zoneWidthMm / columns
  const optSpacingMm = columns === 2 ? 8.0 : columns === 3 ? 7.2 : 6.6
  const labelWidthMm = 8.5
  const contentBlockWidth = labelWidthMm + 2.5 + optSpacingMm * 3 + bubbleRadiusMm * 2

  const gridStartYMm = roundMm(zoneTopMm + gridHeaderOffsetMm + rowPitchMm * 0.5)

  const timingMarks: OmrColumnTimingSpec[] = []
  const questions: OmrQuestionRowSpec[] = []

  for (let colIdx = 0; colIdx < columns; colIdx++) {
    const slotOriginX = zoneLeftMm + colIdx * colSlotWidth
    const blockLeftX = slotOriginX + (colSlotWidth - contentBlockWidth) / 2
    const firstBubbleCx = roundMm(blockLeftX + labelWidthMm + 2.5 + bubbleRadiusMm)

    // Column alignment top bar centered over first bubble (ক)
    const topBar: OmrRectMm = {
      xMm: roundMm(firstBubbleCx - 2.5),
      yMm: roundMm(zoneTopMm + 5.2),
      widthMm: 5.0,
      heightMm: 1.6,
    }

    const rowTicks: OmrRectMm[] = []
    const startQ = colIdx * rowsPerColumn
    const endQ = Math.min(startQ + rowsPerColumn, mcqCount)

    for (let qIdx = startQ; qIdx < endQ; qIdx++) {
      const rowInCol = qIdx - startQ
      const qNum = startQuestion + qIdx
      const cy = roundMm(gridStartYMm + rowInCol * rowPitchMm)

      // Timing tick on row 0 and every 5th row (5, 10, 15, ...)
      if (rowInCol === 0 || (rowInCol + 1) % 5 === 0) {
        rowTicks.push({
          xMm: roundMm(blockLeftX - 3.2),
          yMm: roundMm(cy - 0.6),
          widthMm: 2.2,
          heightMm: 1.2,
        })
      }

      const bubbles: OmrBubbleSpec[] = OMR_OPTION_LABELS_BN.map((label, optIdx) => ({
        cxMm: roundMm(firstBubbleCx + optIdx * optSpacingMm),
        cyMm: cy,
        radiusMm: bubbleRadiusMm,
        label,
        valueIndex: optIdx,
      }))

      questions.push({
        questionNumber: qNum,
        columnIndex: colIdx,
        rowInColumn: rowInCol,
        labelBox: {
          xMm: roundMm(blockLeftX),
          yMm: roundMm(cy - rowPitchMm * 0.4),
          widthMm: labelWidthMm,
          heightMm: roundMm(rowPitchMm * 0.8),
        },
        bubbles,
      })
    }

    timingMarks.push({
      columnIndex: colIdx,
      topBar,
      rowTicks,
    })
  }

  return {
    version: OMR_SHEET_VERSION,
    page: {
      widthMm: OMR_PAGE_A4_MM.width,
      heightMm: OMR_PAGE_A4_MM.height,
    },
    canonicalFrame,
    fiducials,
    qrBox,
    headerZone,
    rollSection: {
      enabled: includeRollNumber,
      box: rollBox,
      columns: rollColumns,
    },
    setCodeSection: {
      enabled: includeSetCode,
      box: setBox,
      bubbles: setBubbles,
    },
    instructionsBox,
    dividerYMm: hasTopIdentityPanel ? dividerYMm : 47.5,
    mcqSection: {
      columns,
      mcqCount,
      startQuestion,
      sheetPage,
      totalSheetPages,
      totalExamQuestions,
      rowsPerColumn,
      rowPitchMm,
      bubbleRadiusMm,
      zone: {
        xMm: zoneLeftMm,
        yMm: zoneTopMm,
        widthMm: zoneWidthMm,
        heightMm: zoneBottomMm - zoneTopMm,
      },
      timingMarks,
      questions,
    },
  }
}

/**
 * Automatically lays out 1–50 MCQ sheets on 1 A4 page and 51–100 MCQ sheets
 * cleanly across 2 A4 pages (Page 1: 1..ceil(N/2), Page 2: ceil(N/2)+1..N)
 * so every bubble maintains comfortable shading & camera-scanning geometry.
 */
export function buildOmrSheetPages(options: {
  mcqCount?: number
  columns?: 2 | 3 | 4
  includeRollNumber?: boolean
  includeSetCode?: boolean
} = {}): OmrTemplateSpec[] {
  const totalExamMcqs = clampTotalExamMcqCount(options.mcqCount)
  const preferredCols: 2 | 3 | 4 =
    options.columns === 2 || options.columns === 3 || options.columns === 4
      ? options.columns
      : 4
  const includeRollNumber = options.includeRollNumber ?? true
  const includeSetCode = options.includeSetCode ?? false

  if (totalExamMcqs <= 50) {
    const cols = resolveOmrColumnsForCount(totalExamMcqs, preferredCols)
    return [
      buildOmrTemplateSpec({
        mcqCount: totalExamMcqs,
        columns: cols,
        includeRollNumber,
        includeSetCode,
        startQuestion: 1,
        sheetPage: 1,
        totalSheetPages: 1,
        totalExamQuestions: totalExamMcqs,
      }),
    ]
  }

  const page1Count = Math.ceil(totalExamMcqs / 2)
  const page2Count = totalExamMcqs - page1Count
  const cols = resolveOmrColumnsForCount(page1Count, preferredCols)

  return [
    buildOmrTemplateSpec({
      mcqCount: page1Count,
      columns: cols,
      includeRollNumber,
      includeSetCode,
      startQuestion: 1,
      sheetPage: 1,
      totalSheetPages: 2,
      totalExamQuestions: totalExamMcqs,
    }),
    buildOmrTemplateSpec({
      mcqCount: page2Count,
      columns: cols,
      includeRollNumber,
      includeSetCode,
      startQuestion: page1Count + 1,
      sheetPage: 2,
      totalSheetPages: 2,
      totalExamQuestions: totalExamMcqs,
    }),
  ]
}

function roundMm(val: number): number {
  return Math.round(val * 100) / 100
}

export interface OmrSubjectRange {
  subjectName: string
  startQuestion: number
  endQuestion: number
  questionCount: number
  marksPerQuestion: number
  questionsToAttempt?: number | null
}

export interface PaperMcqSummary {
  placedMcqs: number
  plannedMcqs: number
  effectiveMcqs: number
  hasAnyMcqSetup: boolean
  exceedsOmrLimit: boolean
  subjectMcqCounts: Array<{ subjectName: string; count: number }>
}

/**
 * Counts placed primary MCQs and planned MCQ distribution targets on a QuestionPaper
 * (across single or multiple subjects) so both OMRBlock and OMRSettingsCard stay in sync.
 */
export function getPaperMcqSummary(
  paper:
    | {
        questions?: Array<{
          mcqId?: string | null
          parentQuestionId?: string | null
          distributionId?: string | null
        }> | null
        subjects?: Array<{
          subjectName?: string | null
          subject?: { nameBn?: string | null; nameEn?: string | null } | null
          distributions?: Array<
            DistCategoryInput & { id?: string; questionCount?: number | null }
          > | null
        }> | null
      }
    | null
    | undefined,
): PaperMcqSummary {
  const placedList = (paper?.questions || []).filter(
    (q) => Boolean(q?.mcqId) && !q?.parentQuestionId,
  )
  const placedMcqs = placedList.length

  const subjectMcqCounts: Array<{ subjectName: string; count: number }> = []
  const placedCountByDist = new Map<string, number>()
  for (const q of placedList) {
    if (q?.distributionId) {
      placedCountByDist.set(
        q.distributionId,
        (placedCountByDist.get(q.distributionId) ?? 0) + 1,
      )
    }
  }

  let plannedMcqs = 0
  for (const sub of paper?.subjects || []) {
    const label =
      sub?.subject?.nameBn?.trim() ||
      sub?.subject?.nameEn?.trim() ||
      sub?.subjectName?.trim() ||
      "বিষয়"
    let subPlanned = 0
    let subPlaced = 0
    for (const dist of sub?.distributions || []) {
      const cat = resolveDistCategory(dist)
      if (cat === QUESTION_TYPE_CODES.MCQ) {
        subPlanned += Number(dist?.questionCount) || 0
      }
      if (dist?.id) {
        subPlaced += placedCountByDist.get(dist.id) ?? 0
      }
    }
    plannedMcqs += subPlanned
    const subEff = subPlaced > 0 ? subPlaced : subPlanned
    if (subEff > 0) {
      subjectMcqCounts.push({ subjectName: label, count: subEff })
    }
  }

  const effectiveMcqs = placedMcqs > 0 ? placedMcqs : plannedMcqs > 0 ? plannedMcqs : 40

  return {
    placedMcqs,
    plannedMcqs,
    effectiveMcqs,
    hasAnyMcqSetup: placedMcqs > 0 || plannedMcqs > 0,
    exceedsOmrLimit: effectiveMcqs > 100,
    subjectMcqCounts,
  }
}

export interface OrderedPaperMcqItem {
  question: any
  globalNumber: number
  subjectId: string
  subjectName: string
  distributionId: string
  marksPerQuestion: number
  questionsToAttempt: number | null
}

/**
 * Traverses a QuestionPaper's subjects, sections, sub-sections, and distributions
 * using the exact canvas topology order (`resolvePaperSlots`) so multi-subject MCQ
 * numbering on the paper matches OMR answer-key extraction 1:1.
 */
export function resolvePaperOrderedMcqs(
  paper: any,
  options?: {
    dismissedSectionIds?: string[]
    dismissedSubSectionIds?: string[]
  },
): {
  orderedMcqs: OrderedPaperMcqItem[]
  subjectRanges: OmrSubjectRange[]
} {
  if (!paper) {
    return { orderedMcqs: [], subjectRanges: [] }
  }

  const topology = resolvePaperSlots(paper, [], options)
  const orderedMcqs: OrderedPaperMcqItem[] = []
  const subjectRanges: OmrSubjectRange[] = []
  const seenQuestionIds = new Set<string>()

  for (const resolvedSubject of topology.subjects) {
    const subject = resolvedSubject.subject
    const subjectName =
      subject?.subject?.nameBn?.trim() ||
      subject?.subject?.nameEn?.trim() ||
      subject?.subjectName?.trim() ||
      "বিষয়"
    const subjectId = String(subject?.subjectId || subject?.id || subjectName)
    const subjectDistIds = new Set<string>(
      (subject?.distributions || []).map((d: any) => String(d.id)),
    )
    const subjectSectionIds = new Set<string>(
      resolvedSubject.sections.map((s) => String(s.section.id)),
    )
    const subjectSubSectionIds = new Set<string>(
      resolvedSubject.sections.flatMap((s) =>
        s.subSections.map((sub) => String(sub.subSection.id)),
      ),
    )
    const subjectQuestions = (paper.questions || []).filter((q: any) => {
      if (!q?.mcqId || q?.parentQuestionId) return false
      if (q.distributionId) return subjectDistIds.has(String(q.distributionId))
      if (q.subSectionId && subjectSubSectionIds.has(String(q.subSectionId))) return true
      if (q.sectionId && subjectSectionIds.has(String(q.sectionId))) return true
      return false
    })

    const startQ = orderedMcqs.length + 1
    let distMarksFallback = 1
    let attemptCap: number | null = null
    const countedAttemptDists = new Set<string>()

    const consumeSlot = (slot: {
      mode: string
      dist: any
      sectionId: string | null
      subSectionId: string | null
      marksPerQuestion: number
      distTotalAttempt: number
      distTotalQuestions: number
    }) => {
      const dist = slot.dist
      if (!dist) return
      const questions = subjectQuestions
        .filter((q: any) => {
          if (seenQuestionIds.has(String(q.id))) return false
          if (String(q.distributionId) !== String(dist.id)) return false
          if (slot.mode === "SUBSECTION_SHARED" && slot.subSectionId) {
            return String(q.subSectionId) === String(slot.subSectionId)
          }
          if (slot.mode === "SUBSECTION_DEDICATED" && slot.subSectionId) {
            return (
              String(q.subSectionId) === String(slot.subSectionId) ||
              (!q.subSectionId &&
                (!slot.sectionId || String(q.sectionId) === String(slot.sectionId) || !q.sectionId))
            )
          }
          if (slot.sectionId) {
            return (
              (String(q.sectionId) === String(slot.sectionId) && !q.subSectionId) ||
              (!q.sectionId && !q.subSectionId)
            )
          }
          return true
        })
        .sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))

      const rawQMarks =
        typeof dist.marksPerQuestion === "number" && dist.marksPerQuestion > 0
          ? dist.marksPerQuestion
          : slot.marksPerQuestion || 1
      const rawAttempt =
        typeof dist.questionsToAttempt === "number" &&
        dist.questionsToAttempt > 0 &&
        dist.questionsToAttempt < Number(dist.questionCount || questions.length)
          ? dist.questionsToAttempt
          : null

      if (rawAttempt !== null && questions.length > 0 && !countedAttemptDists.has(String(dist.id))) {
        countedAttemptDists.add(String(dist.id))
        attemptCap = (attemptCap ?? 0) + rawAttempt
      }

      for (const q of questions) {
        seenQuestionIds.add(String(q.id))
        const qMarks =
          typeof q.assignedMarks === "number" && q.assignedMarks > 0
            ? q.assignedMarks
            : rawQMarks
        distMarksFallback = qMarks
        orderedMcqs.push({
          question: q,
          globalNumber: orderedMcqs.length + 1,
          subjectId,
          subjectName,
          distributionId: String(dist.id),
          marksPerQuestion: qMarks,
          questionsToAttempt: rawAttempt,
        })
      }
    }

    for (const sec of resolvedSubject.sections) {
      for (const sub of sec.subSections) {
        for (const slot of sub.slots) {
          consumeSlot(slot)
        }
      }
      for (const slot of sec.directSlots) {
        consumeSlot(slot)
      }
    }
    for (const slot of resolvedSubject.unassignedSlots) {
      consumeSlot(slot)
    }
    for (const d of subject?.distributions || []) {
      const hasOrphan = subjectQuestions.some(
        (q: any) => String(q.distributionId) === String(d.id) && !seenQuestionIds.has(String(q.id)),
      )
      if (hasOrphan) {
        const fallback = topology.findSlot({ distributionId: d.id })
        if (fallback) {
          consumeSlot({ ...fallback, mode: "DIRECT", sectionId: null, subSectionId: null })
        }
      }
    }

    const endQ = orderedMcqs.length
    if (endQ >= startQ) {
      subjectRanges.push({
        subjectName,
        startQuestion: startQ,
        endQuestion: endQ,
        questionCount: endQ - startQ + 1,
        marksPerQuestion: distMarksFallback,
        questionsToAttempt: attemptCap,
      })
    }
  }

  return { orderedMcqs, subjectRanges }
}
