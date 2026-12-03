import { getAruco4x4Matrix, type ArucoMarkerId } from "./aruco"

export interface NormalizedPoint {
  x: number
  y: number
}

export interface DetectedArucoMarker {
  id: ArucoMarkerId
  /** Clockwise normalized [0..1] corners of the detected square: [TL, TR, BR, BL] */
  corners: [NormalizedPoint, NormalizedPoint, NormalizedPoint, NormalizedPoint]
  /** Normalized [0..1] center */
  center: NormalizedPoint
  /** Hamming error (0 = exact) */
  hamming: number
  /** Grayscale contrast between light and dark cells inside the marker */
  contrast: number
}

export interface OmrFrameAnalysis {
  markers: DetectedArucoMarker[]
  detectedIds: ArucoMarkerId[]
  hasValidSpan: boolean
  allFourFound: boolean
  /** Fraction [0..1] of the frame diagonal spanned by the outermost detected markers */
  spanCoverage: number
  /** Average frame luminance [0..255] */
  brightness: number
  /** Edge sharpness metric (matches checkCanvasQuality at ~240px reference scale) */
  sharpness: number
}

interface MarkerTemplate {
  id: ArucoMarkerId
  rot: number
  mask16: number
}

function buildMarkerTemplates(): MarkerTemplate[] {
  const templates: MarkerTemplate[] = []
  const ids: ArucoMarkerId[] = [0, 1, 2, 3]

  for (const id of ids) {
    const full = getAruco4x4Matrix(id)
    // Extract inner 4x4 grid (1 = white, 0 = black)
    let grid: number[][] = []
    for (let r = 1; r <= 4; r++) {
      const row: number[] = []
      for (let c = 1; c <= 4; c++) {
        row.push(full[r]?.[c] ?? 0)
      }
      grid.push(row)
    }

    for (let rot = 0; rot < 4; rot++) {
      let mask16 = 0
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          mask16 = (mask16 << 1) | ((grid[r]?.[c] ?? 0) & 1)
        }
      }
      templates.push({ id, rot, mask16 })

      // Rotate 90deg clockwise: next[r][c] = prev[3 - c][r]
      const rotated: number[][] = []
      for (let r = 0; r < 4; r++) {
        const row: number[] = []
        for (let c = 0; c < 4; c++) {
          row.push(grid[3 - c]?.[r] ?? 0)
        }
        rotated.push(row)
      }
      grid = rotated
    }
  }

  return templates
}

const MARKER_TEMPLATES = buildMarkerTemplates()

function popcount16(v: number): number {
  let x = v & 0xffff
  let count = 0
  while (x !== 0) {
    x &= x - 1
    count++
  }
  return count
}

interface ScratchBuffers {
  capacity: number
  intCapacity: number
  gray: Uint8Array
  integral: Int32Array
  bin: Uint8Array
  visited: Uint8Array
  queue: Int32Array
}

let scratch: ScratchBuffers | null = null

function getScratch(pixelCount: number, intCount: number): ScratchBuffers {
  if (!scratch || scratch.capacity < pixelCount || scratch.intCapacity < intCount) {
    const cap = Math.max(pixelCount, scratch?.capacity ?? 0)
    const intCap = Math.max(intCount, scratch?.intCapacity ?? 0)
    scratch = {
      capacity: cap,
      intCapacity: intCap,
      gray: new Uint8Array(cap),
      integral: new Int32Array(intCap),
      bin: new Uint8Array(cap),
      visited: new Uint8Array(cap),
      queue: new Int32Array(cap),
    }
  }
  return scratch
}

function otsuThreshold36(values: Float32Array): number {
  let min = 255
  let max = 0
  for (let i = 0; i < 36; i++) {
    const v = values[i] ?? 0
    if (v < min) min = v
    if (v > max) max = v
  }
  if (max - min < 1) return min

  let bestThresh = (min + max) * 0.5
  let bestVar = -1

  // Try midpoints between 36 sorted/stepped levels using coarse 32-step search
  for (let step = 1; step < 32; step++) {
    const t = min + ((max - min) * step) / 32
    let w0 = 0
    let w1 = 0
    let sum0 = 0
    let sum1 = 0
    for (let i = 0; i < 36; i++) {
      const v = values[i] ?? 0
      if (v <= t) {
        w0++
        sum0 += v
      } else {
        w1++
        sum1 += v
      }
    }
    if (w0 === 0 || w1 === 0) continue
    const diff = sum0 / w0 - sum1 / w1
    const betweenVar = w0 * w1 * diff * diff
    if (betweenVar > bestVar) {
      bestVar = betweenVar
      bestThresh = t
    }
  }

  return bestThresh
}

interface Pt {
  x: number
  y: number
}

function cross(o: Pt, a: Pt, b: Pt): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
}

function extractQuadFromBoundary(bx: number[], by: number[]): [Pt, Pt, Pt, Pt] | null {
  const n = bx.length
  if (n < 8) return null

  const pts: Pt[] = new Array(n)
  for (let i = 0; i < n; i++) {
    pts[i] = { x: bx[i] ?? 0, y: by[i] ?? 0 }
  }
  pts.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y))

  // Monotone chain convex hull
  const lower: Pt[] = []
  for (let i = 0; i < n; i++) {
    const p = pts[i]!
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) {
      lower.pop()
    }
    lower.push(p)
  }
  const upper: Pt[] = []
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i]!
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) {
      upper.pop()
    }
    upper.push(p)
  }

  lower.pop()
  upper.pop()
  const hull = lower.concat(upper)
  if (hull.length < 4) return null

  // Greedily drop vertex contributing minimum triangle area until 4 vertices remain
  while (hull.length > 4) {
    let minArea = Infinity
    let dropIdx = 0
    const len = hull.length
    for (let i = 0; i < len; i++) {
      const prev = hull[(i - 1 + len) % len]!
      const curr = hull[i]!
      const next = hull[(i + 1) % len]!
      const area2 = Math.abs(cross(prev, curr, next))
      if (area2 < minArea) {
        minArea = area2
        dropIdx = i
      }
    }
    hull.splice(dropIdx, 1)
  }

  // Ensure clockwise order in image coordinates (y-down): shoelace sum < 0 is CW
  let signed = 0
  for (let i = 0; i < 4; i++) {
    const a = hull[i]!
    const b = hull[(i + 1) % 4]!
    signed += (b.x - a.x) * (b.y + a.y)
  }
  if (signed > 0) {
    hull.reverse()
  }

  // Rotate so index 0 is closest to top-left (smallest x + y)
  let tlIdx = 0
  let bestSum = Infinity
  for (let i = 0; i < 4; i++) {
    const s = hull[i]!.x + hull[i]!.y
    if (s < bestSum) {
      bestSum = s
      tlIdx = i
    }
  }

  const ordered: [Pt, Pt, Pt, Pt] = [
    hull[tlIdx]!,
    hull[(tlIdx + 1) % 4]!,
    hull[(tlIdx + 2) % 4]!,
    hull[(tlIdx + 3) % 4]!,
  ]

  // Verify quad edges & area are plausible for a square/perspective-tilted square
  let quadArea2 = 0
  let minEdge2 = Infinity
  let maxEdge2 = 0
  for (let i = 0; i < 4; i++) {
    const a = ordered[i]!
    const b = ordered[(i + 1) % 4]!
    quadArea2 += a.x * b.y - b.x * a.y
    const dx = b.x - a.x
    const dy = b.y - a.y
    const e2 = dx * dx + dy * dy
    if (e2 < minEdge2) minEdge2 = e2
    if (e2 > maxEdge2) maxEdge2 = e2
  }
  if (Math.abs(quadArea2) * 0.5 < 80) return null
  if (minEdge2 < 81 || maxEdge2 / minEdge2 > 3.6) return null

  // Push corners outward by ~0.5px from centroid to align pixel-centers to outer square edge
  const cx = (ordered[0].x + ordered[1].x + ordered[2].x + ordered[3].x) * 0.25
  const cy = (ordered[0].y + ordered[1].y + ordered[2].y + ordered[3].y) * 0.25
  for (let i = 0; i < 4; i++) {
    const p = ordered[i]!
    const dx = p.x - cx
    const dy = p.y - cy
    const dist = Math.hypot(dx, dy) || 1
    ordered[i] = {
      x: p.x + (dx / dist) * 0.5,
      y: p.y + (dy / dist) * 0.5,
    }
  }

  return ordered
}

function sampleGrayBilinear(
  gray: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
): number {
  const cx = Math.max(0, Math.min(width - 1.001, x))
  const cy = Math.max(0, Math.min(height - 1.001, y))
  const x0 = cx | 0
  const y0 = cy | 0
  const fx = cx - x0
  const fy = cy - y0
  const idx = y0 * width + x0

  const g00 = gray[idx] ?? 0
  const g10 = gray[idx + 1] ?? g00
  const g01 = gray[idx + width] ?? g00
  const g11 = gray[idx + width + 1] ?? g00

  const top = g00 + (g10 - g00) * fx
  const bot = g01 + (g11 - g01) * fx
  return top + (bot - top) * fy
}

function sampleQuadPoint(quad: [Pt, Pt, Pt, Pt], u: number, v: number): Pt {
  const [tl, tr, br, bl] = quad
  const iu = 1 - u
  const iv = 1 - v
  return {
    x: iu * iv * tl.x + u * iv * tr.x + u * v * br.x + iu * v * bl.x,
    y: iu * iv * tl.y + u * iv * tr.y + u * v * br.y + iu * v * bl.y,
  }
}

const cellValuesBuf = new Float32Array(36)

function decodeQuadAsAruco(
  gray: Uint8Array,
  width: number,
  height: number,
  quad: [Pt, Pt, Pt, Pt],
): { id: ArucoMarkerId; hamming: number; contrast: number } | null {
  const delta = 0.028

  for (let r = 0; r < 6; r++) {
    const v = (r + 0.5) / 6
    for (let c = 0; c < 6; c++) {
      const u = (c + 0.5) / 6
      const p0 = sampleQuadPoint(quad, u, v)
      const p1 = sampleQuadPoint(quad, u - delta, v)
      const p2 = sampleQuadPoint(quad, u + delta, v)
      const p3 = sampleQuadPoint(quad, u, v - delta)
      const p4 = sampleQuadPoint(quad, u, v + delta)

      const mean =
        (sampleGrayBilinear(gray, width, height, p0.x, p0.y) * 2 +
          sampleGrayBilinear(gray, width, height, p1.x, p1.y) +
          sampleGrayBilinear(gray, width, height, p2.x, p2.y) +
          sampleGrayBilinear(gray, width, height, p3.x, p3.y) +
          sampleGrayBilinear(gray, width, height, p4.x, p4.y)) /
        6

      cellValuesBuf[r * 6 + c] = mean
    }
  }

  let minCell = 255
  let maxCell = 0
  for (let i = 0; i < 36; i++) {
    const v = cellValuesBuf[i] ?? 0
    if (v < minCell) minCell = v
    if (v > maxCell) maxCell = v
  }
  const contrast = maxCell - minCell
  if (contrast < 24) return null

  const thresh = otsuThreshold36(cellValuesBuf)

  let borderDarkCount = 0
  let blackSum = 0
  let blackCount = 0
  let whiteSum = 0
  let whiteCount = 0

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const v = cellValuesBuf[r * 6 + c] ?? 0
      const isWhite = v > thresh
      if (isWhite) {
        whiteSum += v
        whiteCount++
      } else {
        blackSum += v
        blackCount++
      }
      if (r === 0 || r === 5 || c === 0 || c === 5) {
        if (!isWhite) borderDarkCount++
      }
    }
  }

  if (borderDarkCount < 18) return null
  if (blackCount === 0 || whiteCount === 0) return null
  if (whiteSum / whiteCount - blackSum / blackCount < 18) return null

  let innerMask = 0
  for (let r = 1; r <= 4; r++) {
    for (let c = 1; c <= 4; c++) {
      const isWhite = (cellValuesBuf[r * 6 + c] ?? 0) > thresh ? 1 : 0
      innerMask = (innerMask << 1) | isWhite
    }
  }

  let bestId: ArucoMarkerId | null = null
  let bestHamming = 99

  for (const tpl of MARKER_TEMPLATES) {
    const h = popcount16(innerMask ^ tpl.mask16)
    if (h < bestHamming) {
      bestHamming = h
      bestId = tpl.id
      if (h === 0) break
    }
  }

  if (bestId === null) return null
  if (bestHamming === 0) {
    return { id: bestId, hamming: 0, contrast }
  }
  // Allow 1-bit recovery only when outer black border is spotless and contrast is strong
  if (bestHamming === 1 && borderDarkCount >= 19 && contrast >= 40) {
    return { id: bestId, hamming: 1, contrast }
  }

  return null
}

function runDetectionPass(
  gray: Uint8Array,
  integral: Int32Array,
  bin: Uint8Array,
  visited: Uint8Array,
  queue: Int32Array,
  width: number,
  height: number,
  radius: number,
  offsetC: number,
  found: Map<ArucoMarkerId, DetectedArucoMarker>,
): void {
  const iw = width + 1
  const n = width * height

  // Build threshold mask via O(1) per-pixel integral lookup
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius)
    const y1 = Math.min(height - 1, y + radius) + 1
    const rowOff = y * width
    const iy0 = y0 * iw
    const iy1 = y1 * iw

    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius)
      const x1 = Math.min(width - 1, x + radius) + 1
      const area = (x1 - x0) * (y1 - y0)
      const sum =
        (integral[iy1 + x1] ?? 0) -
        (integral[iy1 + x0] ?? 0) -
        (integral[iy0 + x1] ?? 0) +
        (integral[iy0 + x0] ?? 0)
      const idx = rowOff + x
      bin[idx] = (gray[idx] ?? 0) * area < sum - offsetC * area ? 1 : 0
    }
  }

  visited.fill(0, 0, n)

  const maxMarkerSize = Math.round(Math.max(width, height) * 0.25)
  const minMarkerSize = Math.max(10, Math.round(Math.min(width, height) * 0.018))
  const bx: number[] = []
  const by: number[] = []

  for (let start = 0; start < n; start++) {
    if (bin[start] === 0 || visited[start] === 1) continue

    let qHead = 0
    let qTail = 0
    queue[qTail++] = start
    visited[start] = 1

    let minX = width
    let maxX = -1
    let minY = height
    let maxY = -1
    let count = 0
    bx.length = 0
    by.length = 0

    while (qHead < qTail) {
      const idx = queue[qHead++]!
      const py = (idx / width) | 0
      const px = idx - py * width
      count++

      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py

      let isBoundary = px === 0 || px === width - 1 || py === 0 || py === height - 1

      if (px > 0) {
        const nb = idx - 1
        if (bin[nb] === 0) isBoundary = true
        else if (visited[nb] === 0) {
          visited[nb] = 1
          queue[qTail++] = nb
        }
      }
      if (px + 1 < width) {
        const nb = idx + 1
        if (bin[nb] === 0) isBoundary = true
        else if (visited[nb] === 0) {
          visited[nb] = 1
          queue[qTail++] = nb
        }
      }
      if (py > 0) {
        const nb = idx - width
        if (bin[nb] === 0) isBoundary = true
        else if (visited[nb] === 0) {
          visited[nb] = 1
          queue[qTail++] = nb
        }
      }
      if (py + 1 < height) {
        const nb = idx + width
        if (bin[nb] === 0) isBoundary = true
        else if (visited[nb] === 0) {
          visited[nb] = 1
          queue[qTail++] = nb
        }
      }

      if (isBoundary && bx.length < 4000) {
        bx.push(px)
        by.push(py)
      }
    }

    const bw = maxX - minX + 1
    const bh = maxY - minY + 1
    if (bw < minMarkerSize || bh < minMarkerSize) continue
    if (bw > maxMarkerSize || bh > maxMarkerSize) continue

    const aspect = Math.max(bw, bh) / Math.min(bw, bh)
    if (aspect > 1.85) continue

    const boxArea = bw * bh
    if (count < boxArea * 0.3 || count > boxArea * 0.94) continue

    const quad = extractQuadFromBoundary(bx, by)
    if (!quad) continue

    const decoded = decodeQuadAsAruco(gray, width, height, quad)
    if (!decoded) continue

    const existing = found.get(decoded.id)
    if (
      existing &&
      (existing.hamming < decoded.hamming ||
        (existing.hamming === decoded.hamming && existing.contrast >= decoded.contrast))
    ) {
      continue
    }

    const normCorners: [NormalizedPoint, NormalizedPoint, NormalizedPoint, NormalizedPoint] = [
      { x: quad[0].x / width, y: quad[0].y / height },
      { x: quad[1].x / width, y: quad[1].y / height },
      { x: quad[2].x / width, y: quad[2].y / height },
      { x: quad[3].x / width, y: quad[3].y / height },
    ]
    const cx =
      (normCorners[0].x + normCorners[1].x + normCorners[2].x + normCorners[3].x) * 0.25
    const cy =
      (normCorners[0].y + normCorners[1].y + normCorners[2].y + normCorners[3].y) * 0.25

    found.set(decoded.id, {
      id: decoded.id,
      corners: normCorners,
      center: { x: cx, y: cy },
      hamming: decoded.hamming,
      contrast: decoded.contrast,
    })
  }
}

export function analyzeOmrCameraFrame(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): OmrFrameAnalysis {
  if (width < 32 || height < 32 || rgba.length < width * height * 4) {
    return {
      markers: [],
      detectedIds: [],
      hasValidSpan: false,
      allFourFound: false,
      spanCoverage: 0,
      brightness: 0,
      sharpness: 0,
    }
  }

  const n = width * height
  const iw = width + 1
  const ih = height + 1
  const buf = getScratch(n, iw * ih)
  const { gray, integral, bin, visited, queue } = buf

  let lumSum = 0
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const r = rgba[i] ?? 0
    const g = rgba[i + 1] ?? 0
    const b = rgba[i + 2] ?? 0
    const y = (r * 77 + g * 150 + b * 29) >> 8
    gray[p] = y
    lumSum += y
  }
  const brightness = lumSum / n

  // Sharpness sampled at ~240px reference resolution (matches checkCanvasQuality threshold)
  const step = Math.max(1, Math.round(width / 240))
  let edgeSum = 0
  let edgeCount = 0
  for (let y = step; y < height - step; y += step) {
    const row = y * width
    for (let x = step; x < width - step; x += step) {
      const idx = row + x
      const lap = Math.abs(
        4 * (gray[idx] ?? 0) -
          (gray[idx - step] ?? 0) -
          (gray[idx + step] ?? 0) -
          (gray[idx - step * width] ?? 0) -
          (gray[idx + step * width] ?? 0),
      )
      edgeSum += lap
      edgeCount++
    }
  }
  const sharpness = edgeCount > 0 ? edgeSum / edgeCount : 0

  // 2D Integral image
  integral.fill(0, 0, iw)
  for (let y = 0; y < height; y++) {
    let rowSum = 0
    const gRow = y * width
    const iPrev = y * iw
    const iCurr = (y + 1) * iw
    integral[iCurr] = 0
    for (let x = 0; x < width; x++) {
      rowSum += gray[gRow + x] ?? 0
      integral[iCurr + x + 1] = (integral[iPrev + x + 1] ?? 0) + rowSum
    }
  }

  const radius = Math.max(9, Math.round(Math.max(width, height) * 0.024))
  const found = new Map<ArucoMarkerId, DetectedArucoMarker>()

  runDetectionPass(gray, integral, bin, visited, queue, width, height, radius, 8, found)

  // Low-contrast fallback pass reusing the same integral image
  if (found.size < 4) {
    runDetectionPass(gray, integral, bin, visited, queue, width, height, radius, 4, found)
  }

  const markers = Array.from(found.values()).sort((a, b) => a.id - b.id)

  let maxDist = 0
  for (let i = 0; i < markers.length; i++) {
    for (let j = i + 1; j < markers.length; j++) {
      const d = Math.hypot(
        markers[i]!.center.x - markers[j]!.center.x,
        markers[i]!.center.y - markers[j]!.center.y,
      )
      if (d > maxDist) maxDist = d
    }
  }
  const spanCoverage = maxDist / Math.SQRT2

  const detectedIds = markers.map((m) => m.id)
  const idSet = new Set(detectedIds)
  const hasValidSpan =
    (idSet.size >= 3 || (idSet.has(0) && idSet.has(2)) || (idSet.has(1) && idSet.has(3))) &&
    spanCoverage >= 0.22
  const allFourFound = idSet.size === 4 && spanCoverage >= 0.25

  return {
    markers,
    detectedIds,
    hasValidSpan,
    allFourFound,
    spanCoverage,
    brightness,
    sharpness,
  }
}
