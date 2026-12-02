import { QUESTION_TYPE_CODES } from "../constants/question-type"
import { resolveDistCategory, type DistCategoryInput } from "../helpers/resolve-dist-category"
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
}

export interface OmrQrPayload {
  /** Layout specification version */
  v: typeof OMR_SHEET_VERSION
  /** Question paper ID (or "standalone" / "preview-mode") */
  p: string
  /** Active MCQ question count */
  n: number
  /** Column count (2, 3, or 4) */
  c: 2 | 3 | 4
  /** Number of Roll/ID digit columns (0 or 6) */
  r: 0 | 6
  /** Whether Set Code bubbles are enabled (0 or 1) */
  s: 0 | 1
}

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const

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

export function buildOmrQrPayload(params: {
  paperId?: string | null
  mcqCount: number
  columns: 2 | 3 | 4
  includeRollNumber: boolean
  includeSetCode: boolean
}): OmrQrPayload {
  return {
    v: OMR_SHEET_VERSION,
    p: params.paperId?.trim() || "preview-mode",
    n: clampOmrMcqCount(params.mcqCount, params.columns),
    c: params.columns,
    r: params.includeRollNumber ? 6 : 0,
    s: params.includeSetCode ? 1 : 0,
  }
}

export function encodeOmrQrPayload(payload: OmrQrPayload): string {
  // Compact pipe format (~39 chars -> QR v2/v3 with 74% larger modules than JSON)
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
      return {
        v: OMR_SHEET_VERSION,
        p: parts[1]?.trim() || "unknown",
        n,
        c,
        r: Number(parts[4]) === 0 ? 0 : 6,
        s: Number(parts[5]) === 1 ? 1 : 0,
      }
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
          label: BENGALI_DIGITS[num]!,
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
      const qNum = qIdx + 1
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

function roundMm(val: number): number {
  return Math.round(val * 100) / 100
}

export interface PaperMcqSummary {
  placedMcqs: number
  plannedMcqs: number
  effectiveMcqs: number
  hasAnyMcqSetup: boolean
}

/**
 * Counts placed primary MCQs and planned MCQ distribution targets on a QuestionPaper
 * so both OMRBlock and OMRSettingsCard stay in sync.
 */
export function getPaperMcqSummary(
  paper:
    | {
        questions?: Array<{ mcqId?: string | null; parentQuestionId?: string | null }> | null
        subjects?: Array<{
          distributions?: Array<DistCategoryInput & { questionCount?: number | null }> | null
        }> | null
      }
    | null
    | undefined,
): PaperMcqSummary {
  const placedMcqs = (paper?.questions || []).filter(
    (q) => Boolean(q?.mcqId) && !q?.parentQuestionId,
  ).length

  const plannedMcqs = (paper?.subjects || []).reduce((sum, sub) => {
    const distSum = (sub?.distributions || []).reduce((dAcc, dist) => {
      const cat = resolveDistCategory(dist)
      return cat === QUESTION_TYPE_CODES.MCQ ? dAcc + (Number(dist?.questionCount) || 0) : dAcc
    }, 0)
    return sum + distSum
  }, 0)

  const effectiveMcqs = placedMcqs > 0 ? placedMcqs : plannedMcqs > 0 ? plannedMcqs : 40

  return {
    placedMcqs,
    plannedMcqs,
    effectiveMcqs,
    hasAnyMcqSetup: placedMcqs > 0 || plannedMcqs > 0,
  }
}
