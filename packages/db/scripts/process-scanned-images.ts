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
  maxKb?: number
}): Promise<{ buffer: Buffer; width: number; height: number; usedQuality: number }> {
  const {
    inputPath,
    mode,
    format,
    quality,
    maxWidth,
    maxHeight,
    pad,
    hardThreshold,
    maxKb,
  } = params

  let working = sharp(inputPath).rotate().flatten({ background: "#ffffff" })

  if (mode === "diagram") {
    working = working.grayscale().normalize()
    if (hardThreshold) {
      working = working.threshold(185)
    } else {
      // Push light paper background (> ~205) to pure white while keeping smooth anti-aliased lines & Bengali text
      working = working.linear(1.35, -35).sharpen({ sigma: 0.8 })
    }
  } else {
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
  }
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

async function main() {
  const inputDirArg = getArgValue("--in=")
  const outputDirArg = getArgValue("--out=")
  const modeArg = (getArgValue("--mode=") || "auto").toLowerCase() as ProcessMode
  const formatArg = (getArgValue("--format=") || "webp").toLowerCase() as OutputFormat
  const qualityArg = Number(getArgValue("--quality=") || "82")
  const maxWidth = Number(getArgValue("--max-width=") || "1200")
  const maxHeight = Number(getArgValue("--max-height=") || "1200")
  const padArg = getArgValue("--pad=")
  const maxKbArg = getArgValue("--max-kb=")
  const hardThreshold = process.argv.includes("--hard-threshold")
  const noRecursive = process.argv.includes("--no-recursive")
  const isDryRun = process.argv.includes("--dry-run")

  if (!inputDirArg) {
    console.error("\x1b[31m✖ Missing required flag: --in=<input_folder>\x1b[0m")
    console.error(
      "Usage: pnpm.cmd images:clean -- --in=<folder> [--out=<folder>] [--mode=auto|diagram|photo] [--format=webp|jpeg|png] [--quality=82] [--max-kb=120] [--dry-run]",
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

  console.log("\n\x1b[36m━━━ Batch Scanned Image Cleaner & Compressor ━━━\x1b[0m")
  console.log(`Input  : ${inputDir}`)
  console.log(`Output : ${outputDir}`)
  console.log(
    `Options: mode=${modeArg}, format=${formatArg}, quality=${qualityArg}, max=${maxWidth}x${maxHeight}${maxKb ? `, maxKb=${maxKb}` : ""}${hardThreshold ? ", hardThreshold" : ""}`,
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

    const { buffer, width, height, usedQuality } = await processSingleImage({
      inputPath: filePath,
      mode: resolvedMode,
      format: formatArg,
      quality: qualityArg,
      maxWidth,
      maxHeight,
      pad,
      hardThreshold,
      maxKb,
    })

    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, buffer)

    totalOutBytes += buffer.length
    const savedPct = inSize > 0 ? Math.round((1 - buffer.length / inSize) * 100) : 0

    console.log(
      `  \x1b[32m✔\x1b[0m [${resolvedMode.padEnd(7)}] ${relPath}: ${formatKb(inSize)} → ${formatKb(buffer.length)} (${savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}, ${width}x${height}, q=${usedQuality})`,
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
