import { config } from "dotenv"
import { resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"

// Load env from workspace root .env or package .env
config({ path: resolve(import.meta.dirname, "../../../.env") })
config({ path: resolve(import.meta.dirname, "../.env") })
config()

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("\x1b[31m✖ MAIN_DATABASE_URL or DATABASE_URL is not set in environment.\x1b[0m")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const TARGET_MODELS = [
  { name: "Mcq", key: "mcq" },
  { name: "Cq", key: "cq" },
  { name: "CS", key: "cS" },
] as const

function isClassNineOrTen(classNameBn: string, classNameEn: string): boolean {
  const combined = `${classNameBn} ${classNameEn}`.toLowerCase()
  return (
    combined.includes("nine") ||
    combined.includes("ten") ||
    combined.includes("9") ||
    combined.includes("10") ||
    combined.includes("নবম") ||
    combined.includes("দশম") ||
    combined.includes("৯") ||
    combined.includes("১০")
  )
}

function isBengaliFirstPaper(nameBn: string, nameEn: string): boolean {
  const bn = nameBn.toLowerCase()
  const en = nameEn.toLowerCase()

  const isBengali =
    bn.includes("বাংলা") || en.includes("bengali") || en.includes("bangla")
  const isFirstPaper =
    bn.includes("১ম") ||
    bn.includes("প্রথম") ||
    en.includes("1st") ||
    en.includes("first")

  return isBengali && isFirstPaper
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run")
  const subjectIdArg = process.argv.find((arg) => arg.startsWith("--subject-id="))
  const explicitSubjectId = subjectIdArg?.split("=")[1]?.trim()
  const chapterIdArg = process.argv.find((arg) => arg.startsWith("--chapter-id="))
  const explicitChapterId = chapterIdArg?.split("=")[1]?.trim()
  const excludeChapterIdArg = process.argv.find((arg) =>
    arg.startsWith("--exclude-chapter-id=")
  )
  const explicitExcludeChapterId = excludeChapterIdArg?.split("=")[1]?.trim()
  const excludeChapterPosArg = process.argv.find((arg) =>
    arg.startsWith("--exclude-chapter-pos=")
  )
  const excludeChapterPos = excludeChapterPosArg
    ? Number(excludeChapterPosArg.split("=")[1]?.trim())
    : undefined

  console.log("\n\x1b[36m━━━ Deactivate Class 9-10 Bengali 1st Paper (MCQ, CQ, CS) ━━━\x1b[0m")
  console.log(`Mode: \x1b[33m${isDryRun ? "DRY RUN (no database changes)" : "LIVE UPDATE"}\x1b[0m\n`)

  const allSubjects = await prisma.academicSubject.findMany({
    where: explicitSubjectId ? { id: explicitSubjectId } : undefined,
    include: {
      classSubjects: {
        include: {
          academicClass: true,
        },
      },
    },
  })

  const matchedSubjects = explicitSubjectId
    ? allSubjects
    : allSubjects.filter((subj) => {
        const matchesName = isBengaliFirstPaper(subj.nameBn, subj.nameEn)
        const matchesClass = subj.classSubjects.some((cs) =>
          isClassNineOrTen(cs.academicClass.nameBn, cs.academicClass.nameEn)
        )
        return matchesName && matchesClass
      })

  if (matchedSubjects.length === 0) {
    console.error(
      "\x1b[31m✖ No matching subject found for Class Nine/Ten Bengali 1st Paper.\x1b[0m"
    )
    console.error("Tip: Pass --subject-id=<id> to target a specific subject ID explicitly.")
    process.exit(1)
  }

  console.log(`Matched ${matchedSubjects.length} subject(s):`)
  for (const subj of matchedSubjects) {
    const classNames = subj.classSubjects
      .map((cs) => cs.academicClass.nameBn || cs.academicClass.nameEn)
      .join(", ")
    console.log(
      `  • [${subj.id}] ${subj.nameBn} / ${subj.nameEn} (Classes: ${classNames || "N/A"})`
    )
  }
  console.log("")

  const subjectIds = matchedSubjects.map((s) => s.id)
  const excludedChapterIds: string[] = []

  if (explicitExcludeChapterId) {
    excludedChapterIds.push(explicitExcludeChapterId)
  }

  if (excludeChapterPos !== undefined && !Number.isNaN(excludeChapterPos)) {
    const excludedChapters = await prisma.academicChapter.findMany({
      where: { subjectId: { in: subjectIds }, position: excludeChapterPos },
      select: { id: true, position: true, nameBn: true, nameEn: true },
    })
    for (const ch of excludedChapters) {
      if (!excludedChapterIds.includes(ch.id)) {
        excludedChapterIds.push(ch.id)
      }
      console.log(
        `Excluding Chapter [${ch.position}]: ${ch.nameBn || ch.nameEn} (${ch.id})`
      )
    }
    if (excludedChapters.length === 0) {
      console.error(
        `\x1b[31m✖ No chapter found at position ${excludeChapterPos} for matched subject(s).\x1b[0m`
      )
      process.exit(1)
    }
  }

  if (explicitChapterId) {
    console.log(`Target Chapter ID: ${explicitChapterId}`)
  }
  if (excludedChapterIds.length > 0 && excludeChapterPos === undefined) {
    console.log(`Excluded Chapter IDs: ${excludedChapterIds.join(", ")}`)
  }
  console.log("")

  const whereFilter: Record<string, any> = {
    subjectId: { in: subjectIds },
  }
  if (explicitChapterId) {
    whereFilter.chapterId = explicitChapterId
  } else if (excludedChapterIds.length > 0) {
    whereFilter.chapterId = { notIn: excludedChapterIds }
  }
  const summary: {
    model: string
    totalForSubject: number
    currentlyActive: number
    updatedToInactive: number
  }[] = []

  for (const { name, key } of TARGET_MODELS) {
    const delegate = (prisma as any)[key]
    if (!delegate) {
      console.warn(`\x1b[33m⚠ Delegate "${key}" not found on Prisma Client. Skipping.\x1b[0m`)
      continue
    }

    const totalForSubject = await delegate.count({
      where: whereFilter,
    })
    const currentlyActive = await delegate.count({
      where: { ...whereFilter, isActive: true },
    })

    let updatedToInactive = 0
    if (currentlyActive === 0) {
      console.log(`  \x1b[90m- ${name.padEnd(6)} : ${totalForSubject} total, 0 active (nothing to update)\x1b[0m`)
    } else if (isDryRun) {
      updatedToInactive = currentlyActive
      console.log(
        `  \x1b[33m✔ ${name.padEnd(6)} : ${totalForSubject} total, ${currentlyActive} active → [Dry Run] would set ${currentlyActive} to isActive=false\x1b[0m`
      )
    } else {
      const res = await delegate.updateMany({
        where: { ...whereFilter, isActive: true },
        data: { isActive: false },
      })
      updatedToInactive = res.count
      console.log(
        `  \x1b[32m✔ ${name.padEnd(6)} : ${totalForSubject} total, ${currentlyActive} active → set ${updatedToInactive} to isActive=false\x1b[0m`
      )
    }

    summary.push({
      model: name,
      totalForSubject,
      currentlyActive,
      updatedToInactive,
    })
  }

  console.log("\n\x1b[36m━━━ Summary ━━━\x1b[0m")
  console.table(summary)
}

main()
  .catch((err) => {
    console.error("\x1b[31mFatal error:\x1b[0m", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
