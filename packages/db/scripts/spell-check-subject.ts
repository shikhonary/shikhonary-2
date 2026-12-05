import { config } from "dotenv"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"
import {
  detectUnmatchedMathDelimiters,
  normalizeBengaliTextSafely,
  type SpellingEntityType,
  type SpellingFixItem,
  type SpellingSuggestionPayload,
} from "../../utils/src/helpers/spell-check"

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

interface AuditedQuestionReport {
  entityType: SpellingEntityType
  entityId: string
  chapterId: string
  chapterName: string
  description: string
  suggestedData: SpellingSuggestionPayload
}

function getArgValue(prefix: string): string | undefined {
  const match = process.argv.find((arg) => arg.startsWith(prefix))
  return match ? match.slice(prefix.length).trim() : undefined
}

function inspectField(
  fixes: SpellingFixItem[],
  params: {
    target: SpellingFixItem["target"]
    attachmentId?: string
    field: string
    arrayIndex?: number
    value: string | null | undefined
    notes: string[]
    includeCanonicalNfc?: boolean
  }
) {
  if (!params.value || !params.value.trim()) return

  if (detectUnmatchedMathDelimiters(params.value)) {
    notes.push(`${params.field}: অসমাপ্ত KaTeX/LaTeX ($ বা \\() ডেলিমিটার`)
  }

  const { normalized, reasons } = normalizeBengaliTextSafely(params.value, {
    includeCanonicalNfc: params.includeCanonicalNfc,
  })
  if (normalized !== params.value && reasons.length > 0) {
    fixes.push({
      target: params.target,
      attachmentId: params.attachmentId,
      field: params.field,
      arrayIndex: params.arrayIndex,
      original: params.value,
      suggested: normalized,
      reason: reasons.join(", "),
      confidence: "HIGH",
    })
  }
}

async function upsertSpellingReport(item: {
  entityType: SpellingEntityType
  entityId: string
  description: string
  suggestedData: SpellingSuggestionPayload
}) {
  const existing = await prisma.questionReport.findFirst({
    where: {
      entityType: item.entityType,
      entityId: item.entityId,
      reportType: "TYPO",
      status: "PENDING",
    },
    select: { id: true },
  })

  if (existing) {
    await prisma.questionReport.update({
      where: { id: existing.id },
      data: {
        description: item.description,
        suggestedData: item.suggestedData as any,
      },
    })
    return "updated" as const
  }

  await prisma.questionReport.create({
    data: {
      entityType: item.entityType,
      entityId: item.entityId,
      reportType: "TYPO",
      description: item.description,
      suggestedData: item.suggestedData as any,
      status: "PENDING",
    },
  })
  return "created" as const
}

async function main() {
  const subjectId = getArgValue("--subject-id=")
  const chapterId = getArgValue("--chapter-id=")
  const modelsArg = getArgValue("--models=") || "mcq,cq,cs,sa"
  const inputJsonPath = getArgValue("--input-json=")
  const dumpJsonPath = getArgValue("--dump-json=")
  const onlyInactive = process.argv.includes("--only-inactive")
  const pushReports = process.argv.includes("--push-reports")
  const listSubjects = process.argv.includes("--list-subjects")
  const listChapters = process.argv.includes("--list-chapters")
  const searchArg = getArgValue("--search=")
  const isDryRun = process.argv.includes("--dry-run") || !pushReports

  console.log("\n\x1b[36m━━━ Automated Question Bank Spell-Check Audit ━━━\x1b[0m")

  if (listSubjects) {
    const subjects = await prisma.academicSubject.findMany({
      where: searchArg
        ? {
            OR: [
              { nameBn: { contains: searchArg, mode: "insensitive" } },
              { nameEn: { contains: searchArg, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        classSubjects: {
          include: {
            academicClass: { select: { nameBn: true, nameEn: true } },
          },
        },
        _count: { select: { chapters: true } },
      },
      orderBy: { nameEn: "asc" },
    })

    console.log(`\nFound ${subjects.length} subject(s):`)
    for (const s of subjects) {
      const classes = s.classSubjects
        .map((cs) => cs.academicClass.nameBn || cs.academicClass.nameEn)
        .join(", ")
      console.log(
        `  - ${s.id} | ${s.nameBn} (${s.nameEn}) | Classes: ${classes || "N/A"} | Chapters: ${s._count.chapters}`
      )
    }
    return
  }

  if (listChapters) {
    if (!subjectId) {
      console.error("\x1b[31m✖ --list-chapters requires --subject-id=<id>\x1b[0m")
      process.exit(1)
    }
    const chapters = await prisma.academicChapter.findMany({
      where: { subjectId },
      orderBy: { position: "asc" },
      select: {
        id: true,
        position: true,
        nameBn: true,
        nameEn: true,
        _count: {
          select: { mcqs: true, cqs: true, cs: true, shortAnswers: true },
        },
      },
    })
    console.log(`\nFound ${chapters.length} chapter(s) for subject ${subjectId}:`)
    for (const ch of chapters) {
      console.log(
        `  - [${ch.position}] ${ch.id} | ${ch.nameBn} (${ch.nameEn}) | MCQ:${ch._count.mcqs} CQ:${ch._count.cqs} CS:${ch._count.cs} SA:${ch._count.shortAnswers}`
      )
    }
    return
  }

  console.log(
    `Mode: \x1b[33m${pushReports ? "LIVE PUSH TO QuestionReport" : "DRY RUN (report only)"}\x1b[0m`
  )

  // Mode 1: Push pre-computed AI/Antigravity suggestions JSON directly into QuestionReport
  if (inputJsonPath) {
    const absInput = resolve(process.cwd(), inputJsonPath)
    const raw = readFileSync(absInput, "utf-8")
    const entries = JSON.parse(raw) as Array<{
      entityType: SpellingEntityType
      entityId: string
      description: string
      suggestedData: SpellingSuggestionPayload
    }>

    if (!Array.isArray(entries)) {
      throw new Error("Input JSON must be an array of report entries.")
    }

    let created = 0
    let updated = 0
    for (const entry of entries) {
      if (isDryRun) {
        console.log(
          `  [Dry Run] ${entry.entityType}:${entry.entityId} -> ${entry.suggestedData.fixes.length} fix(es): ${entry.description}`
        )
      } else {
        const res = await upsertSpellingReport(entry)
        if (res === "created") created++
        else updated++
      }
    }

    console.log(
      `\n✔ Processed ${entries.length} suggestion entries (created: ${created}, updated: ${updated}).\n`
    )
    return
  }

  if (!subjectId) {
    console.error(
      "\x1b[31m✖ Please pass --subject-id=<id> (or --input-json=<path>).\x1b[0m"
    )
    process.exit(1)
  }

  const subject = await prisma.academicSubject.findUnique({
    where: { id: subjectId },
    select: { id: true, nameBn: true, nameEn: true },
  })
  if (!subject) {
    console.error(`\x1b[31m✖ Subject not found: ${subjectId}\x1b[0m`)
    process.exit(1)
  }

  console.log(`Subject: ${subject.nameBn} / ${subject.nameEn} (${subject.id})`)
  if (chapterId) console.log(`Chapter: ${chapterId}`)
  console.log(`Models : ${modelsArg}\n`)

  const selectedModels = new Set(
    modelsArg
      .split(",")
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean)
  )

  const whereBase: Record<string, any> = {
    subjectId,
    ...(chapterId ? { chapterId } : {}),
    ...(onlyInactive ? { isActive: false } : {}),
  }

  const findings: AuditedQuestionReport[] = []
  const dumpedRecords: any[] = []

  // 1. MCQ
  if (selectedModels.has("mcq")) {
    const mcqs = await prisma.mcq.findMany({
      where: whereBase,
      include: {
        chapter: { select: { id: true, nameBn: true, nameEn: true } },
        attachments: { orderBy: { position: "asc" } },
      },
    })

    for (const mcq of mcqs) {
      if (dumpJsonPath) {
        dumpedRecords.push({
          entityType: "MCQ",
          entityId: mcq.id,
          chapterId: mcq.chapterId,
          chapterName: mcq.chapter.nameBn || mcq.chapter.nameEn,
          isMath: mcq.isMath,
          question: mcq.question,
          options: mcq.options,
          statements: mcq.statements,
          answer: mcq.answer,
          explanation: mcq.explanation,
          attachments: mcq.attachments.map((a) => ({
            id: a.id,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
        })
      }

      const fixes: SpellingFixItem[] = []
      const notes: string[] = []

      inspectField(fixes, { target: "MAIN", field: "question", value: mcq.question, notes })
      mcq.options.forEach((opt, idx) =>
        inspectField(fixes, {
          target: "MAIN",
          field: "options",
          arrayIndex: idx,
          value: opt,
          notes,
        })
      )
      mcq.statements.forEach((stmt, idx) =>
        inspectField(fixes, {
          target: "MAIN",
          field: "statements",
          arrayIndex: idx,
          value: stmt,
          notes,
        })
      )
      inspectField(fixes, { target: "MAIN", field: "answer", value: mcq.answer, notes })
      inspectField(fixes, {
        target: "MAIN",
        field: "explanation",
        value: mcq.explanation,
        notes,
      })

      for (const att of mcq.attachments) {
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "content",
          value: att.content,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "caption",
          value: att.caption,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "bottomContent",
          value: att.bottomContent,
          notes,
        })
      }

      if (mcq.options.length > 0 && !mcq.options.includes(mcq.answer)) {
        const trimmedMatch = mcq.options.find(
          (o) => o.trim() === mcq.answer.trim()
        )
        if (trimmedMatch) {
          fixes.push({
            target: "MAIN",
            field: "answer",
            original: mcq.answer,
            suggested: trimmedMatch,
            reason: "সঠিক উত্তরে অতিরিক্ত স্পেস (অপশনের সাথে অমিল)",
            confidence: "HIGH",
          })
        } else {
          notes.push("answer: MCQ উত্তরটি প্রদত্ত অপশনগুলোর কোনোটির সাথে মিলছে না")
        }
      }

      if (fixes.length > 0 || notes.length > 0) {
        const descriptionParts = [
          ...fixes.map((f) => `${f.field}: ${f.reason}`),
          ...notes,
        ]
        findings.push({
          entityType: "MCQ",
          entityId: mcq.id,
          chapterId: mcq.chapterId,
          chapterName: mcq.chapter.nameBn || mcq.chapter.nameEn,
          description: descriptionParts.slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: "MCQ",
            fixes,
          },
        })
      }
    }
    console.log(`  Checked MCQ          : ${mcqs.length} record(s)`)
  }

  // 2. CQ
  if (selectedModels.has("cq")) {
    const cqs = await prisma.cq.findMany({
      where: whereBase,
      include: {
        chapter: { select: { id: true, nameBn: true, nameEn: true } },
        answer: true,
        attachments: { orderBy: { position: "asc" } },
      },
    })

    for (const cq of cqs) {
      if (dumpJsonPath) {
        dumpedRecords.push({
          entityType: "CQ",
          entityId: cq.id,
          chapterId: cq.chapterId,
          chapterName: cq.chapter.nameBn || cq.chapter.nameEn,
          context: cq.context,
          questionA: cq.questionA,
          questionB: cq.questionB,
          questionC: cq.questionC,
          questionD: cq.questionD,
          answer: cq.answer
            ? {
                answerA: cq.answer.answerA,
                answerB: cq.answer.answerB,
                answerC: cq.answer.answerC,
                answerD: cq.answer.answerD,
                explanation: cq.answer.explanation,
              }
            : null,
          attachments: cq.attachments.map((a) => ({
            id: a.id,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
        })
      }

      const fixes: SpellingFixItem[] = []
      const notes: string[] = []

      inspectField(fixes, { target: "MAIN", field: "context", value: cq.context, notes })
      inspectField(fixes, { target: "MAIN", field: "questionA", value: cq.questionA, notes })
      inspectField(fixes, { target: "MAIN", field: "questionB", value: cq.questionB, notes })
      inspectField(fixes, { target: "MAIN", field: "questionC", value: cq.questionC, notes })
      inspectField(fixes, { target: "MAIN", field: "questionD", value: cq.questionD, notes })

      if (cq.answer) {
        inspectField(fixes, {
          target: "CQ_ANSWER",
          field: "answerA",
          value: cq.answer.answerA,
          notes,
        })
        inspectField(fixes, {
          target: "CQ_ANSWER",
          field: "answerB",
          value: cq.answer.answerB,
          notes,
        })
        inspectField(fixes, {
          target: "CQ_ANSWER",
          field: "answerC",
          value: cq.answer.answerC,
          notes,
        })
        inspectField(fixes, {
          target: "CQ_ANSWER",
          field: "answerD",
          value: cq.answer.answerD,
          notes,
        })
        inspectField(fixes, {
          target: "CQ_ANSWER",
          field: "explanation",
          value: cq.answer.explanation,
          notes,
        })
      }

      for (const att of cq.attachments) {
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "content",
          value: att.content,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "caption",
          value: att.caption,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "bottomContent",
          value: att.bottomContent,
          notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        const descriptionParts = [
          ...fixes.map((f) => `${f.field}: ${f.reason}`),
          ...notes,
        ]
        findings.push({
          entityType: "CQ",
          entityId: cq.id,
          chapterId: cq.chapterId,
          chapterName: cq.chapter.nameBn || cq.chapter.nameEn,
          description: descriptionParts.slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: "CQ",
            fixes,
          },
        })
      }
    }
    console.log(`  Checked CQ           : ${cqs.length} record(s)`)
  }

  // 3. CS
  if (selectedModels.has("cs")) {
    const csList = await prisma.cS.findMany({
      where: whereBase,
      include: {
        chapter: { select: { id: true, nameBn: true, nameEn: true } },
        attachments: { orderBy: { position: "asc" } },
      },
    })

    for (const cs of csList) {
      if (dumpJsonPath) {
        dumpedRecords.push({
          entityType: "CS",
          entityId: cs.id,
          chapterId: cs.chapterId,
          chapterName: cs.chapter.nameBn || cs.chapter.nameEn,
          questionA: cs.questionA,
          questionB: cs.questionB,
          attachments: cs.attachments.map((a) => ({
            id: a.id,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
        })
      }

      const fixes: SpellingFixItem[] = []
      const notes: string[] = []

      inspectField(fixes, { target: "MAIN", field: "questionA", value: cs.questionA, notes })
      inspectField(fixes, { target: "MAIN", field: "questionB", value: cs.questionB, notes })

      for (const att of cs.attachments) {
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "content",
          value: att.content,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "caption",
          value: att.caption,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "bottomContent",
          value: att.bottomContent,
          notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        const descriptionParts = [
          ...fixes.map((f) => `${f.field}: ${f.reason}`),
          ...notes,
        ]
        findings.push({
          entityType: "CS",
          entityId: cs.id,
          chapterId: cs.chapterId,
          chapterName: cs.chapter.nameBn || cs.chapter.nameEn,
          description: descriptionParts.slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: "CS",
            fixes,
          },
        })
      }
    }
    console.log(`  Checked CS           : ${csList.length} record(s)`)
  }

  // 4. ShortAnswer (SA)
  if (selectedModels.has("sa") || selectedModels.has("short-answer")) {
    const shortAnswers = await prisma.shortAnswer.findMany({
      where: whereBase,
      include: {
        chapter: { select: { id: true, nameBn: true, nameEn: true } },
        attachments: { orderBy: { position: "asc" } },
      },
    })

    for (const sa of shortAnswers) {
      if (dumpJsonPath) {
        dumpedRecords.push({
          entityType: "SHORT_ANSWER",
          entityId: sa.id,
          chapterId: sa.chapterId,
          chapterName: sa.chapter.nameBn || sa.chapter.nameEn,
          isMath: sa.isMath,
          question: sa.question,
          options: sa.options,
          answer: sa.answer,
          attachments: sa.attachments.map((a) => ({
            id: a.id,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
        })
      }

      const fixes: SpellingFixItem[] = []
      const notes: string[] = []

      inspectField(fixes, { target: "MAIN", field: "question", value: sa.question, notes })
      sa.options.forEach((opt, idx) =>
        inspectField(fixes, {
          target: "MAIN",
          field: "options",
          arrayIndex: idx,
          value: opt,
          notes,
        })
      )
      inspectField(fixes, { target: "MAIN", field: "answer", value: sa.answer, notes })

      for (const att of sa.attachments) {
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "content",
          value: att.content,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "caption",
          value: att.caption,
          notes,
        })
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: "bottomContent",
          value: att.bottomContent,
          notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        const descriptionParts = [
          ...fixes.map((f) => `${f.field}: ${f.reason}`),
          ...notes,
        ]
        findings.push({
          entityType: "SHORT_ANSWER",
          entityId: sa.id,
          chapterId: sa.chapterId,
          chapterName: sa.chapter.nameBn || sa.chapter.nameEn,
          description: descriptionParts.slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: "SHORT_ANSWER",
            fixes,
          },
        })
      }
    }
    console.log(`  Checked ShortAnswer  : ${shortAnswers.length} record(s)`)
  }

  if (dumpJsonPath) {
    const absDump = resolve(process.cwd(), dumpJsonPath)
    mkdirSync(dirname(absDump), { recursive: true })
    writeFileSync(absDump, JSON.stringify(dumpedRecords, null, 2), "utf-8")
    console.log(`\n✔ Dumped ${dumpedRecords.length} question(s) to ${absDump}`)
  }

  const reportOutPath = resolve(
    import.meta.dirname,
    `../../../scratch/reports/spell-audit-${subjectId}.json`
  )
  mkdirSync(dirname(reportOutPath), { recursive: true })
  writeFileSync(reportOutPath, JSON.stringify(findings, null, 2), "utf-8")

  console.log(`\nFound ${findings.length} question(s) with mechanical/delimiter/answer issues.`)
  console.log(`Report saved to: ${reportOutPath}`)

  if (pushReports && findings.length > 0) {
    let created = 0
    let updated = 0
    for (const f of findings) {
      const res = await upsertSpellingReport({
        entityType: f.entityType,
        entityId: f.entityId,
        description: f.description,
        suggestedData: f.suggestedData,
      })
      if (res === "created") created++
      else updated++
    }
    console.log(
      `\x1b[32m✔ Pushed to QuestionReport (created: ${created}, updated: ${updated}).\x1b[0m\n`
    )
  } else {
    console.log("Dry-run complete (no QuestionReport rows written).\n")
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31mFatal error:\x1b[0m", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
