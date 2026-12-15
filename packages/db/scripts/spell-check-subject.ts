import { config } from "dotenv"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"
import {
  detectImplicitImageAttachmentIssues,
  detectUnmatchedMathDelimiters,
  inspectMcqOptionsStructure,
  normalizeBengaliTextSafely,
  type SpellingEntityType,
  type SpellingFixItem,
  type SpellingFixTarget,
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

interface CompactAttachmentMapItem {
  id: string
  type: string
  url: string | null
  content: string | null
  caption: string | null
  bottomContent: string | null
}

interface CompactMapRecord {
  r: number
  entityType: SpellingEntityType
  entityId: string
  chapterId: string
  chapterName: string
  rawFields: Record<string, string | null>
  rawArrays: Record<string, string[]>
  attachments: CompactAttachmentMapItem[]
  preFixes: SpellingFixItem[]
  preNotes: string[]
}

interface CompactPatchOperation {
  /** Short or canonical field path, e.g. "q", "e", "o.2", "s.1", "qA", "aB", "att.0.c", "att.0.cap" */
  f: string
  /** Substring to find (omit if using `set`) */
  find?: string
  /** Replacement substring (used with `find`) */
  rep?: string
  /** Full field replacement (alternative to `find` + `rep` for short strings like options/answers) */
  set?: string
  /** Short Bengali reason */
  why: string
  /** Optional confidence (defaults to HIGH) */
  conf?: "HIGH" | "MEDIUM"
}

interface CompactPatchEntry {
  r: number
  desc?: string
  notes?: string[]
  patches?: CompactPatchOperation[]
}

function makeFieldStateKey(
  target: SpellingFixTarget,
  field: string,
  arrayIndex?: number,
  attachmentId?: string,
): string {
  if (target === "ATTACHMENT") return `ATT:${attachmentId}:${field}`
  if (typeof arrayIndex === "number") return `${target}:${field}:${arrayIndex}`
  return `${target}:${field}`
}

function getPostPreFixValue(
  rec: CompactMapRecord,
  target: SpellingFixTarget,
  field: string,
  arrayIndex?: number,
  attachmentId?: string,
): { raw: string; working: string } {
  let raw = ""
  if (target === "ATTACHMENT") {
    const att = rec.attachments.find((a) => a.id === attachmentId)
    raw = (att?.[field as "content" | "caption" | "bottomContent"] ?? "")
  } else if (typeof arrayIndex === "number") {
    raw = rec.rawArrays[field]?.[arrayIndex] ?? ""
  } else {
    const lookupKey = target === "CQ_ANSWER" ? `cqAnswer.${field}` : field
    raw = rec.rawFields[lookupKey] ?? ""
  }

  const pre = rec.preFixes.find(
    (fx) =>
      fx.target === target &&
      fx.field === field &&
      fx.arrayIndex === arrayIndex &&
      fx.attachmentId === attachmentId,
  )
  return { raw, working: pre ? pre.suggested : raw }
}

function resolveShortFieldPath(
  rec: CompactMapRecord,
  shortPath: string,
): {
  target: SpellingFixTarget
  field: string
  arrayIndex?: number
  attachmentId?: string
} {
  const p = shortPath.trim()

  // Attachment: att.0.c / att.0.content / att.0.cap / att.0.bc
  const attMatch = p.match(/^att\.(\d+)\.(c|content|cap|caption|bc|bottomContent)$/)
  if (attMatch) {
    const attIdx = Number(attMatch[1])
    const att = rec.attachments[attIdx]
    if (!att) {
      throw new Error(`r=${rec.r} (${rec.entityId}): attachment index ${attIdx} not found`)
    }
    const rawSub = attMatch[2]!
    const field =
      rawSub === "c"
        ? "content"
        : rawSub === "cap"
          ? "caption"
          : rawSub === "bc"
            ? "bottomContent"
            : rawSub
    return { target: "ATTACHMENT", attachmentId: att.id, field }
  }

  // Array: o.0 / options.0 / options[0] / s.1 / statements.1 / statements[1]
  const arrMatch = p.match(/^(o|options|s|statements)(?:\.|\[)(\d+)\]?$/)
  if (arrMatch) {
    const field = arrMatch[1]!.startsWith("o") ? "options" : "statements"
    const arrayIndex = Number(arrMatch[2])
    const arr = rec.rawArrays[field]
    if (!arr || arrayIndex < 0 || arrayIndex >= arr.length) {
      throw new Error(
        `r=${rec.r} (${rec.entityId}): ${field}[${arrayIndex}] out of bounds`,
      )
    }
    return { target: "MAIN", field, arrayIndex }
  }

  const scalarAliases: Record<string, { target: SpellingFixTarget; field: string }> = {
    q: { target: "MAIN", field: "question" },
    question: { target: "MAIN", field: "question" },
    a: { target: "MAIN", field: "answer" },
    answer: { target: "MAIN", field: "answer" },
    e: {
      target: rec.entityType === "CQ" ? "CQ_ANSWER" : "MAIN",
      field: "explanation",
    },
    explanation: {
      target: rec.entityType === "CQ" ? "CQ_ANSWER" : "MAIN",
      field: "explanation",
    },
    ctx: { target: "MAIN", field: "context" },
    context: { target: "MAIN", field: "context" },
    qA: { target: "MAIN", field: "questionA" },
    questionA: { target: "MAIN", field: "questionA" },
    qB: { target: "MAIN", field: "questionB" },
    questionB: { target: "MAIN", field: "questionB" },
    qC: { target: "MAIN", field: "questionC" },
    questionC: { target: "MAIN", field: "questionC" },
    qD: { target: "MAIN", field: "questionD" },
    questionD: { target: "MAIN", field: "questionD" },
    aA: { target: "CQ_ANSWER", field: "answerA" },
    answerA: { target: "CQ_ANSWER", field: "answerA" },
    aB: { target: "CQ_ANSWER", field: "answerB" },
    answerB: { target: "CQ_ANSWER", field: "answerB" },
    aC: { target: "CQ_ANSWER", field: "answerC" },
    answerC: { target: "CQ_ANSWER", field: "answerC" },
    aD: { target: "CQ_ANSWER", field: "answerD" },
    answerD: { target: "CQ_ANSWER", field: "answerD" },
  }

  const resolved = scalarAliases[p]
  if (!resolved) {
    throw new Error(`r=${rec.r} (${rec.entityId}): unsupported field alias '${p}'`)
  }
  return resolved
}

function buildCompactJsonlLine(rec: CompactMapRecord): string {
  const out: Record<string, any> = {
    r: rec.r,
    t: rec.entityType,
  }

  const getVal = (
    target: SpellingFixTarget,
    field: string,
    arrayIndex?: number,
    attachmentId?: string,
  ) => getPostPreFixValue(rec, target, field, arrayIndex, attachmentId).working

  const setIfNonEmpty = (key: string, val: string) => {
    if (val && val.trim()) out[key] = val
  }

  if (rec.entityType === "MCQ" || rec.entityType === "SHORT_ANSWER") {
    setIfNonEmpty("q", getVal("MAIN", "question"))
    if (rec.rawArrays.statements?.length) {
      out.s = rec.rawArrays.statements.map((_, i) => getVal("MAIN", "statements", i))
    }
    if (rec.rawArrays.options?.length) {
      out.o = rec.rawArrays.options.map((_, i) => getVal("MAIN", "options", i))
    }
    setIfNonEmpty("a", getVal("MAIN", "answer"))
    if (rec.entityType === "MCQ") {
      setIfNonEmpty("e", getVal("MAIN", "explanation"))
    }
  } else if (rec.entityType === "CQ") {
    setIfNonEmpty("ctx", getVal("MAIN", "context"))
    setIfNonEmpty("qA", getVal("MAIN", "questionA"))
    setIfNonEmpty("qB", getVal("MAIN", "questionB"))
    setIfNonEmpty("qC", getVal("MAIN", "questionC"))
    setIfNonEmpty("qD", getVal("MAIN", "questionD"))
    setIfNonEmpty("aA", getVal("CQ_ANSWER", "answerA"))
    setIfNonEmpty("aB", getVal("CQ_ANSWER", "answerB"))
    setIfNonEmpty("aC", getVal("CQ_ANSWER", "answerC"))
    setIfNonEmpty("aD", getVal("CQ_ANSWER", "answerD"))
    setIfNonEmpty("e", getVal("CQ_ANSWER", "explanation"))
  } else if (rec.entityType === "CS") {
    setIfNonEmpty("qA", getVal("MAIN", "questionA"))
    setIfNonEmpty("qB", getVal("MAIN", "questionB"))
  }

  const compactAtts: Array<Record<string, any>> = []
  rec.attachments.forEach((att, idx) => {
    const item: Record<string, any> = { i: idx, ty: att.type }
    const hasUrl = Boolean(att.url && att.url.trim() && att.url !== "text-context")
    if (hasUrl) item.u = 1
    const c = getVal("ATTACHMENT", "content", undefined, att.id)
    const cap = getVal("ATTACHMENT", "caption", undefined, att.id)
    const bc = getVal("ATTACHMENT", "bottomContent", undefined, att.id)
    if (c && c.trim()) item.c = c
    if (cap && cap.trim()) item.cap = cap
    if (bc && bc.trim()) item.bc = bc
    if (item.c || item.cap || item.bc || hasUrl || att.type.toLowerCase() !== "passage") {
      compactAtts.push(item)
    }
  })
  if (compactAtts.length > 0) out.att = compactAtts

  if (rec.preFixes.length > 0 || rec.preNotes.length > 0) {
    out.pre = [
      ...rec.preFixes.map((f) => `${f.field}: ${f.reason}`),
      ...rec.preNotes,
    ]
  }

  return JSON.stringify(out)
}

function compilePatchEntries(
  mapRecords: CompactMapRecord[],
  patchEntries: CompactPatchEntry[],
  includePreFixes: boolean,
): Array<{
  entityType: SpellingEntityType
  entityId: string
  description: string
  suggestedData: SpellingSuggestionPayload
}> {
  const byRef = new Map<number, CompactMapRecord>()
  for (const rec of mapRecords) byRef.set(rec.r, rec)

  const patchByRef = new Map<number, CompactPatchEntry>()
  for (const pe of patchEntries) {
    if (!byRef.has(pe.r)) {
      throw new Error(`Patch references unknown r=${pe.r}`)
    }
    const existing = patchByRef.get(pe.r)
    if (existing) {
      existing.notes = [...(existing.notes ?? []), ...(pe.notes ?? [])]
      existing.patches = [...(existing.patches ?? []), ...(pe.patches ?? [])]
      if (pe.desc && !existing.desc) existing.desc = pe.desc
    } else {
      patchByRef.set(pe.r, {
        r: pe.r,
        desc: pe.desc,
        notes: pe.notes ? [...pe.notes] : undefined,
        patches: pe.patches ? [...pe.patches] : undefined,
      })
    }
  }

  const targetRefs = new Set<number>(patchByRef.keys())
  if (includePreFixes) {
    for (const rec of mapRecords) {
      if (rec.preFixes.length > 0 || rec.preNotes.length > 0) {
        targetRefs.add(rec.r)
      }
    }
  }

  const compiled: Array<{
    entityType: SpellingEntityType
    entityId: string
    description: string
    suggestedData: SpellingSuggestionPayload
  }> = []

  for (const r of Array.from(targetRefs).sort((a, b) => a - b)) {
    const rec = byRef.get(r)!
    const pe = patchByRef.get(r)

    // Seed field states from preFixes (when includePreFixes is true)
    const fieldStates = new Map<
      string,
      {
        target: SpellingFixTarget
        attachmentId?: string
        field: string
        arrayIndex?: number
        raw: string
        working: string
        reasons: string[]
        confidence: "HIGH" | "MEDIUM"
      }
    >()

    if (includePreFixes) {
      for (const pf of rec.preFixes) {
        const key = makeFieldStateKey(
          pf.target,
          pf.field,
          pf.arrayIndex,
          pf.attachmentId,
        )
        fieldStates.set(key, {
          target: pf.target,
          attachmentId: pf.attachmentId,
          field: pf.field,
          arrayIndex: pf.arrayIndex,
          raw: pf.original,
          working: pf.suggested,
          reasons: [pf.reason],
          confidence: pf.confidence,
        })
      }
    }

    for (const op of pe?.patches ?? []) {
      const loc = resolveShortFieldPath(rec, op.f)
      const key = makeFieldStateKey(
        loc.target,
        loc.field,
        loc.arrayIndex,
        loc.attachmentId,
      )
      let state = fieldStates.get(key)
      if (!state) {
        const base = getPostPreFixValue(
          rec,
          loc.target,
          loc.field,
          loc.arrayIndex,
          loc.attachmentId,
        )
        state = {
          target: loc.target,
          attachmentId: loc.attachmentId,
          field: loc.field,
          arrayIndex: loc.arrayIndex,
          raw: base.raw,
          working: includePreFixes ? base.working : base.raw,
          reasons: [],
          confidence: op.conf ?? "HIGH",
        }
        fieldStates.set(key, state)
      }

      if (typeof op.set === "string") {
        state.working = op.set
      } else if (typeof op.find === "string" && typeof op.rep === "string") {
        if (!state.working.includes(op.find)) {
          throw new Error(
            `r=${rec.r} (${rec.entityType}:${rec.entityId}) field '${op.f}': substring not found: "${op.find}"`,
          )
        }
        state.working = state.working.replace(op.find, op.rep)
      } else {
        throw new Error(
          `r=${rec.r} (${rec.entityId}) field '${op.f}': patch must provide either 'set' or both 'find' and 'rep'`,
        )
      }

      if (op.why && !state.reasons.includes(op.why)) {
        state.reasons.push(op.why)
      }
      if (op.conf === "MEDIUM") {
        state.confidence = "MEDIUM"
      }
    }

    const fixes: SpellingFixItem[] = []
    for (const st of fieldStates.values()) {
      if (st.working !== st.raw) {
        fixes.push({
          target: st.target,
          attachmentId: st.attachmentId,
          field: st.field,
          arrayIndex: st.arrayIndex,
          original: st.raw,
          suggested: st.working,
          reason: st.reasons.join("; "),
          confidence: st.confidence,
        })
      }
    }

    const combinedNotes = [
      ...(includePreFixes ? rec.preNotes : []),
      ...(pe?.notes ?? []),
    ]

    if (fixes.length === 0 && combinedNotes.length === 0) continue

    const autoDesc = [
      ...fixes.map((f) => `${f.field}: ${f.reason}`),
      ...combinedNotes,
    ]
      .slice(0, 4)
      .join(" | ")

    compiled.push({
      entityType: rec.entityType,
      entityId: rec.entityId,
      description: pe?.desc?.trim() || autoDesc,
      suggestedData: {
        source: pe ? "ANTIGRAVITY_AI" : "DICTIONARY_RULE",
        model: rec.entityType,
        ...(combinedNotes.length > 0 ? { notes: combinedNotes } : {}),
        fixes,
      },
    })
  }

  return compiled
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

const ALLOWED_ATTACHMENT_FIELDS = new Set([
  "content",
  "caption",
  "bottomContent",
])
const ALLOWED_CQ_ANSWER_FIELDS = new Set([
  "answerA",
  "answerB",
  "answerC",
  "answerD",
  "explanation",
])
const ALLOWED_MAIN_FIELDS: Record<string, Set<string>> = {
  MCQ: new Set(["question", "answer", "explanation", "options", "statements"]),
  CQ: new Set(["context", "questionA", "questionB", "questionC", "questionD"]),
  CS: new Set(["questionA", "questionB"]),
  SHORT_ANSWER: new Set(["question", "answer", "options"]),
}

async function applyFixesDirectly(
  entityType: SpellingEntityType,
  entityId: string,
  fixesToApply: SpellingFixItem[],
  resolveOpenTypoReports: boolean,
) {
  await prisma.$transaction(async (tx) => {
    const mainScalarUpdates: Record<string, string> = {}
    const arrayUpdates: Array<{ field: string; index: number; value: string }> = []
    const cqAnswerUpdates: Record<string, string> = {}
    const attachmentUpdates = new Map<string, Record<string, string>>()

    for (const fix of fixesToApply) {
      if (fix.target === "ATTACHMENT") {
        if (fix.attachmentId && ALLOWED_ATTACHMENT_FIELDS.has(fix.field)) {
          const existing = attachmentUpdates.get(fix.attachmentId) ?? {}
          existing[fix.field] = fix.suggested
          attachmentUpdates.set(fix.attachmentId, existing)
        }
        continue
      }

      if (fix.target === "CQ_ANSWER") {
        if (ALLOWED_CQ_ANSWER_FIELDS.has(fix.field)) {
          cqAnswerUpdates[fix.field] = fix.suggested
        }
        continue
      }

      const allowedSet = ALLOWED_MAIN_FIELDS[entityType]
      if (!allowedSet || !allowedSet.has(fix.field)) continue

      if (
        (fix.field === "options" || fix.field === "statements") &&
        typeof fix.arrayIndex === "number"
      ) {
        arrayUpdates.push({
          field: fix.field,
          index: fix.arrayIndex,
          value: fix.suggested,
        })
      } else {
        mainScalarUpdates[fix.field] = fix.suggested
      }
    }

    for (const [attId, data] of attachmentUpdates.entries()) {
      await tx.questionAttachment.update({
        where: { id: attId },
        data,
      })
    }

    if (entityType === "CQ" && Object.keys(cqAnswerUpdates).length > 0) {
      await tx.cqAnswer.updateMany({
        where: { cqId: entityId },
        data: cqAnswerUpdates,
      })
    }

    if (Object.keys(mainScalarUpdates).length > 0 || arrayUpdates.length > 0) {
      if (entityType === "MCQ") {
        const current = await tx.mcq.findUnique({
          where: { id: entityId },
          select: { options: true, statements: true, answer: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextOptions = [...current.options]
          const nextStatements = [...current.statements]
          let touchedOptions = false
          let touchedStatements = false

          for (const upd of arrayUpdates) {
            if (
              upd.field === "options" &&
              upd.index >= 0 &&
              upd.index < nextOptions.length
            ) {
              const previousOpt = nextOptions[upd.index]
              nextOptions[upd.index] = upd.value
              touchedOptions = true
              if (nextData.answer === undefined && previousOpt === current.answer) {
                nextData.answer = upd.value
              }
            } else if (
              upd.field === "statements" &&
              upd.index >= 0 &&
              upd.index < nextStatements.length
            ) {
              nextStatements[upd.index] = upd.value
              touchedStatements = true
            }
          }

          if (touchedOptions) nextData.options = nextOptions
          if (touchedStatements) nextData.statements = nextStatements

          await tx.mcq.update({
            where: { id: entityId },
            data: nextData,
          })
        }
      } else if (entityType === "CQ") {
        await tx.cq.update({
          where: { id: entityId },
          data: mainScalarUpdates,
        })
      } else if (entityType === "CS") {
        await tx.cS.update({
          where: { id: entityId },
          data: mainScalarUpdates,
        })
      } else if (entityType === "SHORT_ANSWER") {
        const current = await tx.shortAnswer.findUnique({
          where: { id: entityId },
          select: { options: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextOptions = [...current.options]
          let touchedOptions = false

          for (const upd of arrayUpdates) {
            if (
              upd.field === "options" &&
              upd.index >= 0 &&
              upd.index < nextOptions.length
            ) {
              nextOptions[upd.index] = upd.value
              touchedOptions = true
            }
          }

          if (touchedOptions) nextData.options = nextOptions

          await tx.shortAnswer.update({
            where: { id: entityId },
            data: nextData,
          })
        }
      }
    }

    if (resolveOpenTypoReports) {
      await tx.questionReport.updateMany({
        where: {
          entityType,
          entityId,
          reportType: "TYPO",
          status: { in: ["PENDING", "ASSIGNED"] },
        },
        data: {
          status: "RESOLVED",
          resolvedAt: new Date(),
          resolvedNote: `অটো-ফিক্স করা হয়েছে (${fixesToApply.length}টি পরিবর্তন)`,
        },
      })
    }
  })
}

async function processAuditEntries(
  entries: Array<{
    entityType: SpellingEntityType
    entityId: string
    description: string
    suggestedData: SpellingSuggestionPayload
  }>,
  options: { isDryRun: boolean; autoFix: boolean },
) {
  let autoFixedQuestions = 0
  let autoFixedChanges = 0
  let created = 0
  let updated = 0
  const autoFixLog: Array<{
    entityType: SpellingEntityType
    entityId: string
    fixes: SpellingFixItem[]
  }> = []

  for (const entry of entries) {
    const allFixes = Array.isArray(entry.suggestedData.fixes)
      ? entry.suggestedData.fixes
      : []
    const notes = Array.isArray(entry.suggestedData.notes)
      ? entry.suggestedData.notes
      : []

    if (!options.autoFix) {
      if (options.isDryRun) {
        console.log(
          `  [Dry Run] ${entry.entityType}:${entry.entityId} -> ${allFixes.length} fix(es): ${entry.description}`,
        )
      } else {
        const res = await upsertSpellingReport(entry)
        if (res === "created") created++
        else updated++
      }
      continue
    }

    const autoFixes = allFixes.filter((f) => f.confidence === "HIGH")
    const reviewFixes = allFixes.filter((f) => f.confidence !== "HIGH")
    const needsReport = reviewFixes.length > 0 || notes.length > 0

    if (options.isDryRun) {
      if (autoFixes.length > 0) {
        console.log(
          `  [Dry Run][AUTO-FIX] ${entry.entityType}:${entry.entityId} -> ${autoFixes.length} fix(es): ${entry.description}`,
        )
        autoFixedQuestions++
        autoFixedChanges += autoFixes.length
      }
      if (needsReport) {
        console.log(
          `  [Dry Run][REPORT]   ${entry.entityType}:${entry.entityId} -> ${reviewFixes.length} fix(es), ${notes.length} note(s): ${entry.description}`,
        )
        created++
      }
      continue
    }

    if (autoFixes.length > 0) {
      await applyFixesDirectly(
        entry.entityType,
        entry.entityId,
        autoFixes,
        !needsReport,
      )
      autoFixedQuestions++
      autoFixedChanges += autoFixes.length
      autoFixLog.push({
        entityType: entry.entityType,
        entityId: entry.entityId,
        fixes: autoFixes,
      })
    }

    if (needsReport) {
      const remainingDesc =
        reviewFixes.length === 0 && notes.length > 0
          ? notes.join(" | ")
          : entry.description
      const res = await upsertSpellingReport({
        entityType: entry.entityType,
        entityId: entry.entityId,
        description: remainingDesc,
        suggestedData: {
          ...entry.suggestedData,
          fixes: reviewFixes,
        },
      })
      if (res === "created") created++
      else updated++
    }
  }

  if (!options.isDryRun && autoFixLog.length > 0) {
    const logPath = resolve(
      import.meta.dirname,
      `../../../scratch/reports/auto-fix-${Date.now()}.json`,
    )
    mkdirSync(dirname(logPath), { recursive: true })
    writeFileSync(logPath, JSON.stringify(autoFixLog, null, 2), "utf-8")
    console.log(`✔ Auto-fix audit log saved -> ${logPath}`)
  }

  return { autoFixedQuestions, autoFixedChanges, created, updated }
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
  let subjectId = getArgValue("--subject-id=")
  let chapterId = getArgValue("--chapter-id=")
  const subjectQuery = getArgValue("--subject=")
  const classQuery = getArgValue("--class=")
  const chapterQuery = getArgValue("--chapter=")
  const chapterPosArg = getArgValue("--chapter-pos=")
  const modelsArg = getArgValue("--models=") || "mcq,cq,cs,sa"
  const inputJsonPath = getArgValue("--input-json=")
  const patchJsonPath = getArgValue("--patch-json=")
  const mapJsonPath = getArgValue("--map-json=")
  const dumpJsonPath = getArgValue("--dump-json=")
  const dumpCompactPath = getArgValue("--dump-compact=")
  const onlyInactive = process.argv.includes("--only-inactive")
  const skipReported = process.argv.includes("--skip-reported")
  const noIncludePre = process.argv.includes("--no-include-pre")
  const autoFix = process.argv.includes("--auto-fix")
  const pushReports = process.argv.includes("--push-reports") || autoFix
  const listSubjects = process.argv.includes("--list-subjects")
  const listChapters = process.argv.includes("--list-chapters")
  const searchArg = getArgValue("--search=")
  const isDryRun = process.argv.includes("--dry-run") || (!pushReports && !autoFix)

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
    `Mode: \x1b[33m${
      isDryRun
        ? autoFix
          ? "DRY RUN (auto-fix preview)"
          : "DRY RUN (report only)"
        : autoFix
          ? "LIVE AUTO-FIX TYPOS (+ report only manual-review items)"
          : "LIVE PUSH TO QuestionReport"
    }\x1b[0m`
  )

  // Mode 1A: Compile compact find->replace patches against .map.json and apply/push
  if (patchJsonPath) {
    if (!mapJsonPath) {
      console.error(
        "\x1b[31m✖ --patch-json requires --map-json=<dump-compact.jsonl.map.json>\x1b[0m"
      )
      process.exit(1)
    }
    const absPatch = resolve(process.cwd(), patchJsonPath)
    const absMap = resolve(process.cwd(), mapJsonPath)
    const patchEntries = JSON.parse(readFileSync(absPatch, "utf-8")) as CompactPatchEntry[]
    const mapRecords = JSON.parse(readFileSync(absMap, "utf-8")) as CompactMapRecord[]

    if (!Array.isArray(patchEntries) || !Array.isArray(mapRecords)) {
      throw new Error("Both --patch-json and --map-json must contain JSON arrays.")
    }

    const entries = compilePatchEntries(mapRecords, patchEntries, !noIncludePre)
    const summary = await processAuditEntries(entries, { isDryRun, autoFix })

    if (autoFix) {
      console.log(
        `\n✔ ${isDryRun ? "[Dry Run] " : ""}Auto-fixed ${summary.autoFixedChanges} change(s) across ${summary.autoFixedQuestions} question(s); manual-review reports -> created: ${summary.created}, updated: ${summary.updated}.\n`,
      )
    } else {
      console.log(
        `\n✔ Compiled & processed ${entries.length} report(s) from compact patches (created: ${summary.created}, updated: ${summary.updated}).\n`,
      )
    }
    return
  }

  // Mode 1B: Push pre-computed full suggestions JSON directly into QuestionReport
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

  // Resolve --subject="<name>" (and optional --class="<name>") in one step
  if (!subjectId && subjectQuery) {
    const candidates = await prisma.academicSubject.findMany({
      where: {
        OR: [
          { nameBn: { contains: subjectQuery, mode: "insensitive" } },
          { nameEn: { contains: subjectQuery, mode: "insensitive" } },
        ],
      },
      include: {
        classSubjects: {
          include: {
            academicClass: { select: { nameBn: true, nameEn: true } },
          },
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

    if (filtered.length === 0) {
      console.error(
        `\x1b[31m✖ No subject matched --subject="${subjectQuery}"${classQuery ? ` --class="${classQuery}"` : ""}.\x1b[0m`,
      )
      process.exit(1)
    }
    if (filtered.length > 1) {
      console.error(
        `\x1b[31m✖ Multiple subjects matched "${subjectQuery}". Pass --class="..." or --subject-id=<id>:\x1b[0m`,
      )
      for (const s of filtered) {
        const cls = s.classSubjects
          .map((c) => c.academicClass.nameBn || c.academicClass.nameEn)
          .join(", ")
        console.error(`  - ${s.id} | ${s.nameBn} (${s.nameEn}) | Classes: ${cls}`)
      }
      process.exit(1)
    }
    subjectId = filtered[0]!.id
  }

  if (!subjectId) {
    console.error(
      "\x1b[31m✖ Please pass --subject-id=<id> or --subject=\"<name>\" (or --patch-json / --input-json).\x1b[0m"
    )
    process.exit(1)
  }

  // Resolve --chapter-pos=<N> or --chapter="<name>" in the same command
  if (!chapterId && (chapterPosArg || chapterQuery)) {
    const chapters = await prisma.academicChapter.findMany({
      where: {
        subjectId,
        ...(chapterPosArg ? { position: Number(chapterPosArg) } : {}),
        ...(chapterQuery
          ? {
              OR: [
                { nameBn: { contains: chapterQuery, mode: "insensitive" } },
                { nameEn: { contains: chapterQuery, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { position: "asc" },
      select: { id: true, position: true, nameBn: true, nameEn: true },
    })

    if (chapters.length === 0) {
      console.error(
        `\x1b[31m✖ No chapter matched ${chapterPosArg ? `--chapter-pos=${chapterPosArg}` : `--chapter="${chapterQuery}"`} in subject ${subjectId}.\x1b[0m`,
      )
      process.exit(1)
    }
    if (chapters.length > 1) {
      console.error(
        `\x1b[31m✖ Multiple chapters matched. Specify --chapter-pos=<N> or --chapter-id=<id>:\x1b[0m`,
      )
      for (const ch of chapters) {
        console.error(`  - [${ch.position}] ${ch.id} | ${ch.nameBn} (${ch.nameEn})`)
      }
      process.exit(1)
    }
    chapterId = chapters[0]!.id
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

  const reportedKeySet = new Set<string>()
  if (skipReported) {
    const openReports = await prisma.questionReport.findMany({
      where: {
        reportType: "TYPO",
        status: { in: ["PENDING", "ASSIGNED"] },
      },
      select: { entityType: true, entityId: true },
    })
    for (const rep of openReports) {
      reportedKeySet.add(`${rep.entityType}:${rep.entityId}`)
    }
  }

  const findings: Array<{
    entityType: SpellingEntityType
    entityId: string
    chapterId: string
    chapterName: string
    description: string
    suggestedData: SpellingSuggestionPayload
  }> = []
  const dumpedRecords: any[] = []
  const compactMapRecords: CompactMapRecord[] = []
  let skippedReportedCount = 0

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
      if (skipReported && reportedKeySet.has(`MCQ:${mcq.id}`)) {
        skippedReportedCount++
        continue
      }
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

      const optStruct = inspectMcqOptionsStructure(mcq.options)
      for (const fx of optStruct.fixes) {
        const alreadyFixedIdx = fixes.findIndex(
          (e) => e.target === "MAIN" && e.field === "options" && e.arrayIndex === fx.arrayIndex,
        )
        if (alreadyFixedIdx === -1) fixes.push(fx)
      }
      notes.push(...optStruct.notes)

      if (mcq.options.length > 0 && !mcq.options.includes(mcq.answer)) {
        const trimmedMatch = mcq.options.find(
          (o) => o.trim() === mcq.answer.trim()
        )
        if (trimmedMatch) {
          const existingAnsFix = fixes.find(
            (e) => e.target === "MAIN" && e.field === "answer",
          )
          if (!existingAnsFix) {
            fixes.push({
              target: "MAIN",
              field: "answer",
              original: mcq.answer,
              suggested: trimmedMatch,
              reason: "সঠিক উত্তরে অতিরিক্ত স্পেস (অপশনের সাথে অমিল)",
              confidence: "HIGH",
            })
          }
        } else {
          notes.push("answer: MCQ উত্তরটি প্রদত্ত অপশনগুলোর কোনোটির সাথে মিলছে না")
        }
      }

      const implicitImgMcq = detectImplicitImageAttachmentIssues({
        stems: [mcq.question, ...mcq.statements],
        attachments: mcq.attachments,
      })
      notes.push(...implicitImgMcq.notes)

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "MCQ",
          entityId: mcq.id,
          chapterId: mcq.chapterId,
          chapterName: mcq.chapter.nameBn || mcq.chapter.nameEn,
          rawFields: {
            question: mcq.question,
            answer: mcq.answer,
            explanation: mcq.explanation,
          },
          rawArrays: {
            options: mcq.options,
            statements: mcq.statements,
          },
          attachments: mcq.attachments.map((a) => ({
            id: a.id,
            type: a.type,
            url: a.url,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
          preFixes: fixes,
          preNotes: notes,
        })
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
            ...(notes.length > 0 ? { notes } : {}),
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
      if (skipReported && reportedKeySet.has(`CQ:${cq.id}`)) {
        skippedReportedCount++
        continue
      }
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

      const implicitImgCq = detectImplicitImageAttachmentIssues({
        stems: [cq.context, cq.questionA, cq.questionB, cq.questionC, cq.questionD],
        attachments: cq.attachments,
      })
      notes.push(...implicitImgCq.notes)

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "CQ",
          entityId: cq.id,
          chapterId: cq.chapterId,
          chapterName: cq.chapter.nameBn || cq.chapter.nameEn,
          rawFields: {
            context: cq.context,
            questionA: cq.questionA,
            questionB: cq.questionB,
            questionC: cq.questionC,
            questionD: cq.questionD,
            "cqAnswer.answerA": cq.answer?.answerA ?? null,
            "cqAnswer.answerB": cq.answer?.answerB ?? null,
            "cqAnswer.answerC": cq.answer?.answerC ?? null,
            "cqAnswer.answerD": cq.answer?.answerD ?? null,
            "cqAnswer.explanation": cq.answer?.explanation ?? null,
          },
          rawArrays: {},
          attachments: cq.attachments.map((a) => ({
            id: a.id,
            type: a.type,
            url: a.url,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
          preFixes: fixes,
          preNotes: notes,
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
            ...(notes.length > 0 ? { notes } : {}),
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
      if (skipReported && reportedKeySet.has(`CS:${cs.id}`)) {
        skippedReportedCount++
        continue
      }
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

      const implicitImgCs = detectImplicitImageAttachmentIssues({
        stems: [cs.questionA, cs.questionB],
        attachments: cs.attachments,
      })
      notes.push(...implicitImgCs.notes)

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "CS",
          entityId: cs.id,
          chapterId: cs.chapterId,
          chapterName: cs.chapter.nameBn || cs.chapter.nameEn,
          rawFields: {
            questionA: cs.questionA,
            questionB: cs.questionB,
          },
          rawArrays: {},
          attachments: cs.attachments.map((a) => ({
            id: a.id,
            type: a.type,
            url: a.url,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
          preFixes: fixes,
          preNotes: notes,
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
            ...(notes.length > 0 ? { notes } : {}),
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
      if (skipReported && reportedKeySet.has(`SHORT_ANSWER:${sa.id}`)) {
        skippedReportedCount++
        continue
      }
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

      const implicitImgSa = detectImplicitImageAttachmentIssues({
        stems: [sa.question],
        attachments: sa.attachments,
      })
      notes.push(...implicitImgSa.notes)

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "SHORT_ANSWER",
          entityId: sa.id,
          chapterId: sa.chapterId,
          chapterName: sa.chapter.nameBn || sa.chapter.nameEn,
          rawFields: {
            question: sa.question,
            answer: sa.answer,
          },
          rawArrays: {
            options: sa.options,
          },
          attachments: sa.attachments.map((a) => ({
            id: a.id,
            type: a.type,
            url: a.url,
            content: a.content,
            caption: a.caption,
            bottomContent: a.bottomContent,
          })),
          preFixes: fixes,
          preNotes: notes,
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
            ...(notes.length > 0 ? { notes } : {}),
            fixes,
          },
        })
      }
    }
    console.log(`  Checked ShortAnswer  : ${shortAnswers.length} record(s)`)
  }

  if (skipReported && skippedReportedCount > 0) {
    console.log(`  Skipped (open TYPO)  : ${skippedReportedCount} record(s)`)
  }

  if (dumpJsonPath) {
    const absDump = resolve(process.cwd(), dumpJsonPath)
    mkdirSync(dirname(absDump), { recursive: true })
    writeFileSync(absDump, JSON.stringify(dumpedRecords, null, 2), "utf-8")
    console.log(`\n✔ Dumped ${dumpedRecords.length} question(s) to ${absDump}`)
  }

  if (dumpCompactPath) {
    const absCompact = resolve(process.cwd(), dumpCompactPath)
    const absMap = `${absCompact}.map.json`
    mkdirSync(dirname(absCompact), { recursive: true })
    const jsonlContent = compactMapRecords
      .map((rec) => buildCompactJsonlLine(rec))
      .join("\n")
    writeFileSync(absCompact, jsonlContent, "utf-8")
    writeFileSync(absMap, JSON.stringify(compactMapRecords), "utf-8")
    console.log(
      `\n✔ Compact JSONL dumped (${compactMapRecords.length} lines, ${Buffer.byteLength(jsonlContent, "utf-8")} bytes) -> ${absCompact}`,
    )
    console.log(`✔ Reference map saved -> ${absMap}`)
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
    const summary = await processAuditEntries(findings, { isDryRun, autoFix })
    if (autoFix) {
      console.log(
        `\x1b[32m✔ Auto-fixed ${summary.autoFixedChanges} change(s) across ${summary.autoFixedQuestions} question(s); manual-review reports -> created: ${summary.created}, updated: ${summary.updated}.\x1b[0m\n`,
      )
    } else {
      console.log(
        `\x1b[32m✔ Pushed to QuestionReport (created: ${summary.created}, updated: ${summary.updated}).\x1b[0m\n`,
      )
    }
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
