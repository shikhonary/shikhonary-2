import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { dirname, extname, join, relative, resolve } from "node:path"
import sharp from "sharp"

type ProcessMode = "auto" | "diagram" | "photo"
type OutputFormat = "webp" | "jpeg" | "png"

const SUPPORTED_INPUT_EXTS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".bmp",
  ".tif",
  ".tiff",
])

function getArgValue(prefix: string): string | undefined {
  const match = process.argv.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length).trim() : undefined
}

function collectImages(dir: string, recursive: boolean): string[] {
  const results: string[] = []
  const entries = readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (recursive) {
        results.push(...collectImages(full, recursive))
      }
    } else if (entry.isFile()) {
      const ext = extname(entry.name).toLowerCase()
      if (SUPPORTED_INPUT_EXTS.has(ext)) {
        results.push(full)
      }
    }
  }
  return results.sort()
}

/**
 * Heuristic to detect whether a scanned image is a B&W/monochrome textbook diagram
 * (even with yellowish/greyish paper tint) vs a colorful photo/illustration.
 */
async function detectImageMode(filePath: string): Promise<"diagram" | "photo"> {
  const { data, info } = await sharp(filePath)
    .rotate()
    .resize(96, 96, { fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  if (info.channels < 3) return "diagram"

  const pixelCount = info.width * info.height
  let colorfulPixels = 0

  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i]!
    const g = data[i + 1]!
    const b = data[i + 2]!
    const maxC = Math.max(r, g, b)
    const minC = Math.min(r, g, b)
    const chroma = maxC - minC

    // Ignore near-white paper tint (slight yellow/grey scan cast)
    if (chroma > 28 && maxC > 40) {
      colorfulPixels++
    }
  }

  const colorfulRatio = pixelCount > 0 ? colorfulPixels / pixelCount : 0
  return colorfulRatio >= 0.06 ? "photo" : "diagram"
}

/**
 * Detects small scan skew angle (in degrees, positive = clockwise correction)
 * using dual-axis (horizontal + vertical) projection profile energy on ink pixels.
 */
async function detectDeskewAngle(
  grayPngBuffer: Buffer,
  maxAngle = 8,
): Promise<number> {
  const { data, info } = await sharp(grayPngBuffer)
    .resize(420, 420, { fit: "inside", withoutEnlargement: true })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height } = info
  if (width < 20 || height < 20) return 0

  // Collect dark ink pixel coordinates centered around (0, 0)
  const cx = width / 2
  const cy = height / 2
  const xs: number[] = []
  const ys: number[] = []

  // Ignore outermost 2% border to avoid scanner edge artifacts biasing skew
  const marginX = Math.max(2, Math.floor(width * 0.02))
  const marginY = Math.max(2, Math.floor(height * 0.02))

  for (let y = marginY; y < height - marginY; y++) {
    const rowOff = y * width
    for (let x = marginX; x < width - marginX; x++) {
      if (data[rowOff + x]! < 175) {
        xs.push(x - cx)
        ys.push(y - cy)
      }
    }
  }

  // Need enough ink pixels to reliably estimate skew
  if (xs.length < 80) return 0

  const diag = Math.ceil(Math.hypot(width, height)) + 4
  const offset = Math.floor(diag / 2)
  const rowCounts = new Int32Array(diag)
  const colCounts = new Int32Array(diag)

  const scoreAngle = (deg: number): number => {
    const rad = (deg * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    rowCounts.fill(0)
    colCounts.fill(0)

    for (let i = 0; i < xs.length; i++) {
      const x = xs[i]!
      const y = ys[i]!
      const rx = Math.round(x * cos - y * sin) + offset
      const ry = Math.round(x * sin + y * cos) + offset
      if (ry >= 0 && ry < diag) rowCounts[ry] = (rowCounts[ry] ?? 0) + 1
      if (rx >= 0 && rx < diag) colCounts[rx] = (colCounts[rx] ?? 0) + 1
    }

    let energy = 0
    for (let i = 0; i < diag; i++) {
      const r = rowCounts[i]!
      const c = colCounts[i]!
      if (r > 0) energy += r * r
      if (c > 0) energy += c * c
    }
    return energy
  }

  const zeroScore = scoreAngle(0)
  let bestAngle = 0
  let bestScore = zeroScore

  // Coarse search: 0.5 degree steps
  for (let deg = -maxAngle; deg <= maxAngle + 1e-6; deg += 0.5) {
    const s = scoreAngle(deg)
    if (s > bestScore) {
      bestScore = s
      bestAngle = deg
    }
  }

  // Fine search: 0.1 degree steps around best coarse angle
  const fineStart = Math.max(-maxAngle, bestAngle - 0.6)
  const fineEnd = Math.min(maxAngle, bestAngle + 0.6)
  for (let deg = fineStart; deg <= fineEnd + 1e-6; deg += 0.1) {
    const rounded = Math.round(deg * 10) / 10
    const s = scoreAngle(rounded)
    if (s > bestScore) {
      bestScore = s
      bestAngle = rounded
    }
  }

  // Skip negligible angles or weak improvements
  if (Math.abs(bestAngle) < 0.15) return 0
  if (bestScore < zeroScore * 1.02) return 0

  return Math.round(bestAngle * 10) / 10
}

function encodeBuffer(
  pipeline: sharp.Sharp,
  format: OutputFormat,
  quality: number,
): Promise<Buffer> {
  if (format === "jpeg") {
    return pipeline.jpeg({ quality, mozjpeg: true }).toBuffer()
  }
  if (format === "png") {
    return pipeline
      .png({ compressionLevel: 9, palette: true, quality })
      .toBuffer()
  }
  return pipeline
    .webp({ quality, effort: 5, smartSubsample: true })
    .toBuffer()
}

async function processSingleImage(params: {
  inputPath: string
  mode: "diagram" | "photo"
  format: OutputFormat
  quality: number
  maxWidth: number
  maxHeight: number
  pad: number
  hardThreshold: boolean
  deskew: boolean
  maxDeskew: number
  manualRotate?: number
  maxKb?: number
}): Promise<{
  buffer: Buffer
  width: number
  height: number
  usedQuality: number
  appliedAngle: number
}> {
  const {
    inputPath,
    mode,
    format,
    quality,
    maxWidth,
    maxHeight,
    pad,
    hardThreshold,
    deskew,
    maxDeskew,
    manualRotate,
    maxKb,
  } = params

  let working = sharp(inputPath).rotate().flatten({ background: "#ffffff" })
  let appliedAngle = 0

  if (manualRotate && Math.abs(manualRotate) > 0) {
    working = working.rotate(manualRotate, { background: "#ffffff" })
    appliedAngle += manualRotate
  }

  if (mode === "diagram") {
    // Despeckle 1-2px scanner dust/pepper dots before normalization & deskew
    const preGrayBuf = await working.grayscale().median(3).normalize().png().toBuffer()

    let deskewedPipe = sharp(preGrayBuf)
    if (deskew && !manualRotate) {
      const skewAngle = await detectDeskewAngle(preGrayBuf, maxDeskew)
      if (skewAngle !== 0) {
        deskewedPipe = deskewedPipe.rotate(skewAngle, { background: "#ffffff" })
        appliedAngle += skewAngle
      }
    }

    if (hardThreshold) {
      working = deskewedPipe.threshold(185)
    } else {
      // Push light paper background (> ~200) to pure white while keeping smooth anti-aliased lines & Bengali text
      working = deskewedPipe.linear(1.45, -45).sharpen({ sigma: 0.7 })
    }
  } else {
    if (deskew && !manualRotate) {
      const preBuf = await working.png().toBuffer()
      const skewAngle = await detectDeskewAngle(preBuf, maxDeskew)
      if (skewAngle !== 0) {
        working = sharp(preBuf).rotate(skewAngle, { background: "#ffffff" })
        appliedAngle += skewAngle
      }
    }
    working = working
      .modulate({ brightness: 1.03, saturation: 1.05 })
      .sharpen({ sigma: 0.6 })
  }

  // Materialize before trim so trim operates on cleaned white background
  const cleanedBuf = await working.png().toBuffer()

  let trimmedBuf = cleanedBuf
  try {
    trimmedBuf = await sharp(cleanedBuf)
      .trim({ threshold: mode === "diagram" ? 20 : 14 })
      .png()
      .toBuffer()
  } catch {
    // Solid-color or already tightly cropped image: skip trim safely
    trimmedBuf = cleanedBuf
  }

  let finalPipe = sharp(trimmedBuf).resize({
    width: maxWidth,
    height: maxHeight,
    fit: "inside",
    withoutEnlargement: true,
  })

  if (pad > 0) {
    finalPipe = finalPipe.extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: "#ffffff",
    })
  }

  const finalBasePng = await finalPipe.png().toBuffer()
  const meta = await sharp(finalBasePng).metadata()

  let usedQuality = quality
  let outBuffer = await encodeBuffer(sharp(finalBasePng), format, usedQuality)

  if (maxKb && maxKb > 0) {
    const maxBytes = maxKb * 1024
    while (outBuffer.length > maxBytes && usedQuality > 50) {
      usedQuality = Math.max(50, usedQuality - 10)
      outBuffer = await encodeBuffer(sharp(finalBasePng), format, usedQuality)
    }
  }

  return {
    buffer: outBuffer,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    usedQuality,
    appliedAngle: Math.round(appliedAngle * 10) / 10,
  }
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

async function main() {
  const inputDirArg = getArgValue("--in=")
  const outputDirArg = getArgValue("--out=")
  const modeArg = (getArgValue("--mode=") || "auto").toLowerCase() as ProcessMode
  const rawFormatArg = (getArgValue("--format=") || "jpeg").toLowerCase()
  const formatArg = (rawFormatArg === "jpg" ? "jpeg" : rawFormatArg) as OutputFormat
  const qualityArg = Number(getArgValue("--quality=") || "82")
  const maxWidth = Number(getArgValue("--max-width=") || "1200")
  const maxHeight = Number(getArgValue("--max-height=") || "1200")
  const padArg = getArgValue("--pad=")
  const maxKbArg = getArgValue("--max-kb=")
  const manualRotateArg = getArgValue("--rotate=")
  const maxDeskew = Number(getArgValue("--max-deskew=") || "8")
  const forceDeskew = process.argv.includes("--deskew")
  const noDeskew = process.argv.includes("--no-deskew")
  const hardThreshold = process.argv.includes("--hard-threshold")
  const noRecursive = process.argv.includes("--no-recursive")
  const isDryRun = process.argv.includes("--dry-run")

  if (!inputDirArg) {
    console.error("\x1b[31m✖ Missing required flag: --in=<input_folder>\x1b[0m")
    console.error(
      "Usage: pnpm.cmd images:clean -- --in=<folder> [--out=<folder>] [--mode=auto|diagram|photo] [--format=jpeg|png|webp] [--quality=82] [--max-kb=120] [--rotate=<deg>] [--no-deskew] [--dry-run]",
    )
    process.exit(1)
  }

  if (!["auto", "diagram", "photo"].includes(modeArg)) {
    console.error(`\x1b[31m✖ Invalid --mode=${modeArg}. Use auto, diagram, or photo.\x1b[0m`)
    process.exit(1)
  }
  if (!["webp", "jpeg", "png"].includes(formatArg)) {
    console.error(`\x1b[31m✖ Invalid --format=${formatArg}. Use webp, jpeg, or png.\x1b[0m`)
    process.exit(1)
  }

  const baseCwd = process.env.INIT_CWD || process.cwd()
  const inputDir = resolve(baseCwd, inputDirArg)
  const outputDir = resolve(
    baseCwd,
    outputDirArg || `${inputDir}-cleaned`,
  )
  const maxKb = maxKbArg ? Number(maxKbArg) : undefined
  const manualRotate = manualRotateArg ? Number(manualRotateArg) : undefined

  console.log("\n\x1b[36m━━━ Batch Scanned Image Cleaner & Compressor ━━━\x1b[0m")
  console.log(`Input  : ${inputDir}`)
  console.log(`Output : ${outputDir}`)
  console.log(
    `Options: mode=${modeArg}, format=${formatArg}, quality=${qualityArg}, max=${maxWidth}x${maxHeight}${maxKb ? `, maxKb=${maxKb}` : ""}${manualRotate ? `, rotate=${manualRotate}°` : noDeskew ? ", deskew=off" : `, deskew=±${maxDeskew}°`}${hardThreshold ? ", hardThreshold" : ""}`,
  )
  console.log(`Status : \x1b[33m${isDryRun ? "DRY RUN" : "LIVE PROCESSING"}\x1b[0m\n`)

  const files = collectImages(inputDir, !noRecursive)
  if (files.length === 0) {
    console.log("No supported images (.png, .jpg, .jpeg, .webp, .bmp, .tiff) found.")
    return
  }

  const startedAt = Date.now()
  let totalInBytes = 0
  let totalOutBytes = 0
  let diagramCount = 0
  let photoCount = 0

  for (const filePath of files) {
    const relPath = relative(inputDir, filePath)
    const inSize = statSync(filePath).size
    totalInBytes += inSize

    const resolvedMode: "diagram" | "photo" =
      modeArg === "auto" ? await detectImageMode(filePath) : modeArg
    if (resolvedMode === "diagram") diagramCount++
    else photoCount++

    const pad =
      padArg !== undefined
        ? Number(padArg)
        : resolvedMode === "diagram"
          ? 14
          : 0

    const outExt = formatArg === "jpeg" ? ".jpg" : `.${formatArg}`
    const relWithoutExt = relPath.slice(0, relPath.length - extname(relPath).length)
    const outPath = join(outputDir, `${relWithoutExt}${outExt}`)

    if (isDryRun) {
      console.log(
        `  [Dry Run] [${resolvedMode.padEnd(7)}] ${relPath} (${formatKb(inSize)}) -> ${relative(outputDir, outPath)}`,
      )
      continue
    }

    const shouldDeskew = noDeskew
      ? false
      : forceDeskew || resolvedMode === "diagram"

    const { buffer, width, height, usedQuality, appliedAngle } =
      await processSingleImage({
        inputPath: filePath,
        mode: resolvedMode,
        format: formatArg,
        quality: qualityArg,
        maxWidth,
        maxHeight,
        pad,
        hardThreshold,
        deskew: shouldDeskew,
        maxDeskew,
        manualRotate,
        maxKb,
      })

    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, buffer)

    totalOutBytes += buffer.length
    const savedPct = inSize > 0 ? Math.round((1 - buffer.length / inSize) * 100) : 0
    const rotInfo =
      appliedAngle !== 0
        ? `, rot=${appliedAngle > 0 ? `+${appliedAngle}` : appliedAngle}°`
        : ""

    console.log(
      `  \x1b[32m✔\x1b[0m [${resolvedMode.padEnd(7)}] ${relPath}: ${formatKb(inSize)} → ${formatKb(buffer.length)} (${savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}, ${width}x${height}, q=${usedQuality}${rotInfo})`,
    )
  }

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2)
  console.log("\n\x1b[36m━━━ Summary ━━━\x1b[0m")
  console.log(`  Processed : ${files.length} image(s) (diagram: ${diagramCount}, photo: ${photoCount})`)
  if (!isDryRun) {
    const totalSavedPct =
      totalInBytes > 0 ? Math.round((1 - totalOutBytes / totalInBytes) * 100) : 0
    console.log(
      `  Size      : ${formatKb(totalInBytes)} → ${formatKb(totalOutBytes)} (${totalSavedPct}% saved)`,
    )
  }
  console.log(`  Time      : ${elapsedSec}s\n`)
}

main().catch((err) => {
  console.error("\x1b[31mFatal error:\x1b[0m", err)
  process.exit(1)
})
