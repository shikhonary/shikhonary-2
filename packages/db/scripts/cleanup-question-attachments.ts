import { config } from "dotenv"
import { resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"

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

function getArgValue(prefix: string): string | undefined {
  const match = process.argv.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length).trim() : undefined
}

interface SplitResult {
  part1: string
  part1Caption: string | null
  part2: string
  part2Caption: string | null
  label: string
}

const LEADING_INDICATOR_REGEX =
  /^\s*((?:দৃশ্যকল্প|ঘটনা|অংশ|স্তবক)[\s\-–—]*[১২]|(?:১ম|২(?:য়|য়))[\s\-–—]*অংশ|(?:(?:উদ্দীপক|অংশ|স্তবক)[\s\-–—]*)?\((?:i|ii)\))(?:\s*[:ঃ])?\s+([\s\S]+)$/

/**
 * Extracts a leading scenario/part indicator (e.g. "অংশ-১:", "(i)", "স্তবক-২:")
 * into `caption` and returns the remaining `content`.
 */
function extractLeadingIndicator(text: string): {
  caption: string | null
  content: string
} {
  const m = LEADING_INDICATOR_REGEX.exec(text)
  if (!m) {
    return { caption: null, content: text.trim() }
  }
  const caption = m[1]!.replace(/\s+/g, " ").trim()
  const body = m[2]!.trim()
  if (!body) {
    return { caption: null, content: text.trim() }
  }
  return { caption, content: body }
}

/**
 * Splits a PASSAGE/TEXT attachment content into 2 parts when it contains
 * both দৃশ্যকল্প-১ & দৃশ্যকল্প-২, or both ঘটনা-১ & ঘটনা-২.
 */
function detectScenarioSplit(content: string | null | undefined): SplitResult | null {
  if (!content || !content.trim()) return null

  const pairs: Array<{ label: string; first: RegExp; second: RegExp }> = [
    {
      label: "দৃশ্যকল্প-১ / দৃশ্যকল্প-২",
      first: /দৃশ্যকল্প[\s\-–—]*১/,
      second: /দৃশ্যকল্প[\s\-–—]*২/,
    },
    {
      label: "ঘটনা-১ / ঘটনা-২",
      first: /ঘটনা[\s\-–—]*১/,
      second: /ঘটনা[\s\-–—]*২/,
    },
    {
      label: "অংশ-১ / অংশ-২",
      first: /অংশ[\s\-–—]*১\s*:?/,
      second: /অংশ[\s\-–—]*২\s*:?/,
    },
    {
      label: "১ম অংশ / ২য় অংশ",
      first: /১ম[\s\-–—]*অংশ\s*:?/,
      second: /২(?:য়|য়)[\s\-–—]*অংশ\s*:?/,
    },
    {
      label: "স্তবক-১ / স্তবক-২",
      first: /স্তবক[\s\-–—]*১\s*:?/,
      second: /স্তবক[\s\-–—]*২\s*:?/,
    },
    {
      label: "(i) / (ii)",
      first: /(?:^|\s)(?:(?:উদ্দীপক|অংশ|স্তবক)[\s\-–—]*)?\(i\)(?:\s*[:ঃ]|\s+)/m,
      second: /(?:^|\n)\s*(?:(?:উদ্দীপক|অংশ|স্তবক)[\s\-–—]*)?\(ii\)(?:\s*[:ঃ]|\s+)/m,
    },
  ]

  for (const pair of pairs) {
    const m1 = pair.first.exec(content)
    const m2 = pair.second.exec(content)
    if (!m1 || !m2) continue
    if (m2.index <= m1.index) continue

    // If regex matched leading newline/whitespace before (ii), start part2 at the actual marker
    const trimmedMatch = m2[0].trimStart()
    const splitAt = m2.index + (m2[0].length - trimmedMatch.length)

    const rawPart1 = content.slice(0, splitAt).trim()
    const rawPart2 = content.slice(splitAt).trim()
    if (rawPart1 && rawPart2) {
      const ext1 = extractLeadingIndicator(rawPart1)
      const ext2 = extractLeadingIndicator(rawPart2)
      return {
        part1: ext1.content,
        part1Caption: ext1.caption,
        part2: ext2.content,
        part2Caption: ext2.caption,
        label: pair.label,
      }
    }
  }

  return null
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run")
  const allSubjects = process.argv.includes("--all-subjects")
  let subjectId = getArgValue("--subject-id=")
  const subjectQuery = getArgValue("--subject=")
  const classQuery = getArgValue("--class=")
  const chapterId = getArgValue("--chapter-id=")
  const excludeChapterIdArg = getArgValue("--exclude-chapter-id=")
  const excludeChapterPosArg = getArgValue("--exclude-chapter-pos=")

  console.log("\n\x1b[36m━━━ Question Attachment Cleanup (Table Caption & Scenario Split) ━━━\x1b[0m")
  console.log(`Mode: \x1b[33m${isDryRun ? "DRY RUN (no database changes)" : "LIVE UPDATE"}\x1b[0m\n`)

  if (!allSubjects && !subjectId && subjectQuery) {
    const candidates = await prisma.academicSubject.findMany({
      where: {
        OR: [
          { nameBn: { contains: subjectQuery, mode: "insensitive" } },
          { nameEn: { contains: subjectQuery, mode: "insensitive" } },
        ],
      },
      include: {
        classSubjects: {
          include: { academicClass: { select: { nameBn: true, nameEn: true } } },
        },
      },
    })

    const filtered = classQuery
      ? candidates.filter((s) =>
          s.classSubjects.some((cs) =>
            `${cs.academicClass.nameBn} ${cs.academicClass.nameEn}`
              .toLowerCase()
              .includes(classQuery.toLowerCase()),
          ),
        )
      : candidates

    if (filtered.length !== 1) {
      console.error(
        `\x1b[31m✖ Expected 1 subject for "${subjectQuery}", found ${filtered.length}. Pass --subject-id=<id>.\x1b[0m`,
      )
      process.exit(1)
    }
    subjectId = filtered[0]!.id
  }

  if (!allSubjects && !subjectId) {
    console.error(
      "\x1b[31m✖ Pass --subject-id=<id>, --subject=\"<name>\", or --all-subjects.\x1b[0m",
    )
    process.exit(1)
  }

  const excludedChapterIds: string[] = []
  if (excludeChapterIdArg) excludedChapterIds.push(excludeChapterIdArg)
  if (excludeChapterPosArg && subjectId) {
    const pos = Number(excludeChapterPosArg)
    const excluded = await prisma.academicChapter.findMany({
      where: { subjectId, position: pos },
      select: { id: true, position: true, nameBn: true, nameEn: true },
    })
    for (const ch of excluded) {
      if (!excludedChapterIds.includes(ch.id)) excludedChapterIds.push(ch.id)
      console.log(`Excluding Chapter [${ch.position}]: ${ch.nameBn || ch.nameEn} (${ch.id})`)
    }
  }

  const questionScope: Record<string, any> = {}
  if (subjectId) questionScope.subjectId = subjectId
  if (chapterId) {
    questionScope.chapterId = chapterId
  } else if (excludedChapterIds.length > 0) {
    questionScope.chapterId = { notIn: excludedChapterIds }
  }

  const scopeWhere =
    Object.keys(questionScope).length > 0
      ? {
          OR: [
            { mcq: questionScope },
            { cq: questionScope },
            { cs: questionScope },
            { shortAnswer: questionScope },
          ],
        }
      : {}

  // 1. Remove caption from TABLE attachments
  const tableAttachments = await prisma.questionAttachment.findMany({
    where: {
      AND: [
        scopeWhere,
        { type: { equals: "TABLE", mode: "insensitive" } },
        { caption: { not: null } },
      ],
    },
    select: { id: true, caption: true, mcqId: true, cqId: true, csId: true },
  })
  const tablesToClear = tableAttachments.filter(
    (t) => t.caption && t.caption.trim() !== "",
  )

  console.log(`\n1) TABLE attachments with non-empty caption: ${tablesToClear.length}`)
  if (!isDryRun && tablesToClear.length > 0) {
    const res = await prisma.questionAttachment.updateMany({
      where: { id: { in: tablesToClear.map((t) => t.id) } },
      data: { caption: null },
    })
    console.log(`   \x1b[32m✔ Cleared caption on ${res.count} TABLE attachment(s).\x1b[0m`)
  } else if (tablesToClear.length > 0) {
    for (const t of tablesToClear.slice(0, 5)) {
      console.log(`   [Dry Run] Would clear caption on ${t.id}: "${t.caption}"`)
    }
  }

  // 2. Split PASSAGE/TEXT attachments containing দৃশ্যকল্প-১/২ or ঘটনা-১/২
  const textAttachments = await prisma.questionAttachment.findMany({
    where: {
      AND: [
        scopeWhere,
        {
          OR: [
            { type: { equals: "PASSAGE", mode: "insensitive" } },
            { type: { equals: "TEXT", mode: "insensitive" } },
          ],
        },
        {
          OR: [
            { content: { contains: "দৃশ্যকল্প" } },
            { content: { contains: "ঘটনা" } },
            { content: { contains: "অংশ" } },
            { content: { contains: "স্তবক" } },
            { content: { contains: "(i)" } },
            { content: { contains: "১ম" } },
          ],
        },
      ],
    },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  })

  const splitTargets = textAttachments
    .map((att) => ({ att, split: detectScenarioSplit(att.content) }))
    .filter((x): x is { att: typeof textAttachments[number]; split: SplitResult } => x.split !== null)

  console.log(`\n2) PASSAGE/TEXT attachments to split into 2: ${splitTargets.length}`)
  for (const { att, split } of splitTargets) {
    console.log(
      `   • ${att.id} (${att.type}, pos=${att.position}, parent=${att.cqId || att.mcqId || att.csId || att.shortAnswerId}) [${split.label}]`,
    )
    if (isDryRun) {
      console.log(`     Part 1: ${split.part1.slice(0, 70)}...`)
      console.log(`     Part 2: ${split.part2.slice(0, 70)}...`)
      continue
    }

    const parentFilter: Record<string, string> = {}
    if (att.mcqId) parentFilter.mcqId = att.mcqId
    if (att.cqId) parentFilter.cqId = att.cqId
    if (att.csId) parentFilter.csId = att.csId
    if (att.shortAnswerId) parentFilter.shortAnswerId = att.shortAnswerId
    if (att.descriptiveQuestionId) parentFilter.descriptiveQuestionId = att.descriptiveQuestionId
    if (att.shortQuestionId) parentFilter.shortQuestionId = att.shortQuestionId

    await prisma.$transaction(async (tx) => {
      if (Object.keys(parentFilter).length > 0) {
        await tx.questionAttachment.updateMany({
          where: {
            ...parentFilter,
            position: { gt: att.position },
          },
          data: {
            position: { increment: 1 },
          },
        })
      }

      await tx.questionAttachment.update({
        where: { id: att.id },
        data: {
          caption: att.caption || split.part1Caption,
          content: split.part1,
          bottomContent: null,
        },
      })

      await tx.questionAttachment.create({
        data: {
          ...parentFilter,
          type: att.type,
          caption: split.part2Caption,
          content: split.part2,
          bottomContent: att.bottomContent,
          tableBorder: att.tableBorder,
          position: att.position + 1,
        },
      })
    })
    console.log(`     \x1b[32m✔ Split into 2 attachments (positions ${att.position} and ${att.position + 1}).\x1b[0m`)
  }

  // 3. Move any remaining leading indicators (already split or standalone) into `caption`
  const remainingPassageAtts = await prisma.questionAttachment.findMany({
    where: {
      AND: [
        scopeWhere,
        {
          OR: [
            { type: { equals: "PASSAGE", mode: "insensitive" } },
            { type: { equals: "TEXT", mode: "insensitive" } },
          ],
        },
        {
          OR: [{ caption: null }, { caption: "" }],
        },
        {
          OR: [
            { content: { contains: "দৃশ্যকল্প" } },
            { content: { contains: "ঘটনা" } },
            { content: { contains: "অংশ" } },
            { content: { contains: "স্তবক" } },
            { content: { contains: "(i)" } },
            { content: { contains: "(ii)" } },
            { content: { contains: "১ম" } },
            { content: { contains: "২য়" } },
            { content: { contains: "২য়" } },
          ],
        },
      ],
    },
    select: { id: true, position: true, content: true, cqId: true, mcqId: true, csId: true },
  })

  const captionExtracts = remainingPassageAtts
    .map((att) => {
      if (!att.content) return null
      const ext = extractLeadingIndicator(att.content)
      if (!ext.caption) return null
      return { att, caption: ext.caption, content: ext.content }
    })
    .filter((x): x is { att: typeof remainingPassageAtts[number]; caption: string; content: string } => x !== null)

  console.log(`\n3) PASSAGE/TEXT attachments to move indicator -> caption: ${captionExtracts.length}`)
  for (const item of captionExtracts) {
    if (isDryRun) {
      console.log(
        `   [Dry Run] ${item.att.id} (pos=${item.att.position}) -> caption="${item.caption}", content="${item.content.slice(0, 50)}..."`,
      )
      continue
    }
    await prisma.questionAttachment.update({
      where: { id: item.att.id },
      data: {
        caption: item.caption,
        content: item.content,
      },
    })
  }
  if (!isDryRun && captionExtracts.length > 0) {
    console.log(`   \x1b[32m✔ Updated caption & stripped indicator on ${captionExtracts.length} attachment(s).\x1b[0m`)
  }

  console.log("\nDone.\n")
}

main()
  .catch((err) => {
    console.error("\x1b[31mFatal error:\x1b[0m", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
