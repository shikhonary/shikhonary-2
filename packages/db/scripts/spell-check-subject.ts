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
  table?: { headers?: string[]; rows?: string[][] } | null
  /** Flattened indexed table strings: e.g. "h.0", "r.0.1" */
  tableMap?: Record<string, string>
}

interface CompactSubQuestionMapItem {
  id: string
  type: string
  groupTitle: string | null
  question: string
  options: any
  /** Flattened indexed strings for options/table cells: e.g. "o.0", "h.1", "c.0.2" */
  optMap: Record<string, string>
  answer: string | null
  answers: string[]
  explanation: string | null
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
  subQuestions?: CompactSubQuestionMapItem[]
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

function flattenSubQuestionOptions(optionsJson: any): Record<string, string> {
  const map: Record<string, string> = {}
  if (!optionsJson) return map
  if (Array.isArray(optionsJson)) {
    optionsJson.forEach((item, idx) => {
      if (typeof item === "string") {
        map[`o.${idx}`] = item
      } else if (item && typeof item === "object" && typeof item.text === "string") {
        map[`o.${idx}`] = item.text
      }
    })
  } else if (typeof optionsJson === "object") {
    if (Array.isArray(optionsJson.headers)) {
      optionsJson.headers.forEach((h: any, idx: number) => {
        if (typeof h === "string") map[`h.${idx}`] = h
      })
    }
    if (Array.isArray(optionsJson.rows)) {
      optionsJson.rows.forEach((row: any, rIdx: number) => {
        if (Array.isArray(row)) {
          row.forEach((cell: any, cIdx: number) => {
            if (typeof cell === "string") map[`c.${rIdx}.${cIdx}`] = cell
          })
        }
      })
    }
  }
  return map
}

function makeFieldStateKey(
  target: SpellingFixTarget,
  field: string,
  arrayIndex?: number,
  attachmentId?: string,
): string {
  if (target === "ATTACHMENT") return `ATT:${attachmentId}:${field}`
  if (target === "SUB_QUESTION") {
    return typeof arrayIndex === "number"
      ? `SQ:${attachmentId}:${field}:${arrayIndex}`
      : `SQ:${attachmentId}:${field}`
  }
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
    if (field.startsWith("table:")) {
      raw = att?.tableMap?.[field.slice(6)] ?? ""
    } else {
      raw = (att?.[field as "content" | "caption" | "bottomContent"] ?? "")
    }
  } else if (target === "SUB_QUESTION") {
    const sq = rec.subQuestions?.find((q) => q.id === attachmentId)
    if (sq) {
      if (field === "answers" && typeof arrayIndex === "number") {
        raw = sq.answers[arrayIndex] ?? ""
      } else if (field.startsWith("opt:")) {
        const key = field.slice(4)
        raw = sq.optMap[key] ?? ""
      } else {
        raw = (sq[field as "groupTitle" | "question" | "answer" | "explanation"] ?? "")
      }
    }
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

  // Attachment: att.0.c / att.0.content / att.0.cap / att.0.bc / att.0.h.0 / att.0.r.0.1 / att.0.c.0.1
  const attTableHeaderMatch = p.match(/^att\.(\d+)\.h(?:\.|\[)(\d+)\]?$/)
  if (attTableHeaderMatch) {
    const attIdx = Number(attTableHeaderMatch[1])
    const att = rec.attachments[attIdx]
    if (!att) {
      throw new Error(`r=${rec.r} (${rec.entityId}): attachment index ${attIdx} not found`)
    }
    const colIdx = Number(attTableHeaderMatch[2])
    return { target: "ATTACHMENT", attachmentId: att.id, field: `table:h.${colIdx}` }
  }
  const attTableCellMatch = p.match(/^att\.(\d+)\.(?:r|c)\.(\d+)\.(\d+)$/)
  if (attTableCellMatch) {
    const attIdx = Number(attTableCellMatch[1])
    const att = rec.attachments[attIdx]
    if (!att) {
      throw new Error(`r=${rec.r} (${rec.entityId}): attachment index ${attIdx} not found`)
    }
    const rIdx = Number(attTableCellMatch[2])
    const cIdx = Number(attTableCellMatch[3])
    return { target: "ATTACHMENT", attachmentId: att.id, field: `table:r.${rIdx}.${cIdx}` }
  }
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

  // SubQuestion: sq.0.q / sq.0.gt / sq.0.a / sq.0.e / sq.0.ans.1 / sq.0.o.2 / sq.0.h.1 / sq.0.c.0.2
  const sqMatch = p.match(/^sq\.(\d+)\.(.+)$/)
  if (sqMatch) {
    const sqIdx = Number(sqMatch[1])
    const sq = rec.subQuestions?.[sqIdx]
    if (!sq) {
      throw new Error(`r=${rec.r} (${rec.entityId}): subQuestion index ${sqIdx} not found`)
    }
    const rest = sqMatch[2]!
    if (rest === "gt" || rest === "groupTitle") return { target: "SUB_QUESTION", attachmentId: sq.id, field: "groupTitle" }
    if (rest === "q" || rest === "question") return { target: "SUB_QUESTION", attachmentId: sq.id, field: "question" }
    if (rest === "a" || rest === "answer") return { target: "SUB_QUESTION", attachmentId: sq.id, field: "answer" }
    if (rest === "e" || rest === "explanation") return { target: "SUB_QUESTION", attachmentId: sq.id, field: "explanation" }
    const ansMatch = rest.match(/^(?:ans|answers)(?:\.|\[)(\d+)\]?$/)
    if (ansMatch) {
      const idx = Number(ansMatch[1])
      if (idx < 0 || idx >= sq.answers.length) {
        throw new Error(`r=${rec.r} (${rec.entityId}): sq.${sqIdx}.answers[${idx}] out of bounds`)
      }
      return { target: "SUB_QUESTION", attachmentId: sq.id, field: "answers", arrayIndex: idx }
    }
    if (rest in sq.optMap) {
      return { target: "SUB_QUESTION", attachmentId: sq.id, field: `opt:${rest}` }
    }
    throw new Error(`r=${rec.r} (${rec.entityId}): unknown subQuestion field '${rest}'`)
  }

  // Array: o.0 / s.1 / qs.0 / cA.0 / cB.0 / cC.0 / ans.0 / w.0 / cl.0
  const arrMatch = p.match(/^(o|options|s|statements|qs|questions|cA|columnA|cB|columnB|cC|columnC|ans|answers|w|words|cl|clues)(?:\.|\[)(\d+)\]?$/)
  if (arrMatch) {
    const rawKey = arrMatch[1]!
    const field = rawKey.startsWith("o")
      ? "options"
      : rawKey.startsWith("q")
        ? "questions"
        : rawKey === "cA" || rawKey === "columnA"
          ? "columnA"
          : rawKey === "cB" || rawKey === "columnB"
            ? "columnB"
            : rawKey === "cC" || rawKey === "columnC"
              ? "columnC"
              : rawKey.startsWith("ans")
                ? "answers"
                : rawKey === "w" || rawKey === "words"
                  ? "words"
                  : rawKey === "cl" || rawKey === "clues"
                    ? "clues"
                    : "statements"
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
    n: { target: "MAIN", field: "name" },
    name: { target: "MAIN", field: "name" },
    ti: { target: "MAIN", field: "title" },
    title: { target: "MAIN", field: "title" },
    pv: { target: "MAIN", field: "preview" },
    preview: { target: "MAIN", field: "preview" },
    p: { target: "MAIN", field: "passage" },
    passage: { target: "MAIN", field: "passage" },
    inst: { target: "MAIN", field: "instruction" },
    instruction: { target: "MAIN", field: "instruction" },
    ak: { target: "MAIN", field: "answerKey" },
    answerKey: { target: "MAIN", field: "answerKey" },
    c: { target: "MAIN", field: "content" },
    content: { target: "MAIN", field: "content" },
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
  } else if (rec.entityType === "PARAGRAPH") {
    setIfNonEmpty("n", getVal("MAIN", "name"))
    if (rec.rawArrays.questions?.length) {
      out.qs = rec.rawArrays.questions.map((_, i) => getVal("MAIN", "questions", i))
    }
  } else if (rec.entityType === "POEM_QUESTION" || rec.entityType === "STORY_QUESTION") {
    setIfNonEmpty("q", getVal("MAIN", "question"))
    setIfNonEmpty("a", getVal("MAIN", "answer"))
  } else if (rec.entityType === "STORY") {
    setIfNonEmpty("ti", getVal("MAIN", "title"))
    setIfNonEmpty("pv", getVal("MAIN", "preview"))
  } else if (rec.entityType === "REARRANGE") {
    if (rec.rawArrays.options?.length) {
      out.o = rec.rawArrays.options.map((_, i) => getVal("MAIN", "options", i))
    }
    setIfNonEmpty("ak", getVal("MAIN", "answerKey"))
  } else if (rec.entityType === "SUBSTITUTION_TABLE") {
    if (rec.rawArrays.columnA?.length) out.cA = rec.rawArrays.columnA.map((_, i) => getVal("MAIN", "columnA", i))
    if (rec.rawArrays.columnB?.length) out.cB = rec.rawArrays.columnB.map((_, i) => getVal("MAIN", "columnB", i))
    if (rec.rawArrays.columnC?.length) out.cC = rec.rawArrays.columnC.map((_, i) => getVal("MAIN", "columnC", i))
    if (rec.rawArrays.answers?.length) out.ans = rec.rawArrays.answers.map((_, i) => getVal("MAIN", "answers", i))
  } else if (rec.entityType === "SEEN_COMPREHENSION" || rec.entityType === "UNSEEN_COMPREHENSION") {
    setIfNonEmpty("ti", getVal("MAIN", "title"))
    setIfNonEmpty("inst", getVal("MAIN", "instruction"))
    setIfNonEmpty("p", getVal("MAIN", "passage"))
    if (rec.subQuestions?.length) {
      out.sq = rec.subQuestions.map((sq, idx) => {
        const item: Record<string, any> = { i: idx, ty: sq.type }
        const gt = getVal("SUB_QUESTION", "groupTitle", undefined, sq.id)
        const q = getVal("SUB_QUESTION", "question", undefined, sq.id)
        const a = getVal("SUB_QUESTION", "answer", undefined, sq.id)
        const e = getVal("SUB_QUESTION", "explanation", undefined, sq.id)
        if (gt && gt.trim()) item.gt = gt
        if (q && q.trim()) item.q = q
        if (Object.keys(sq.optMap).length > 0) {
          const optOut: Record<string, string> = {}
          for (const k of Object.keys(sq.optMap)) {
            optOut[k] = getVal("SUB_QUESTION", `opt:${k}`, undefined, sq.id)
          }
          item.opt = optOut
        }
        if (a && a.trim()) item.a = a
        if (sq.answers.length > 0) {
          item.ans = sq.answers.map((_, j) => getVal("SUB_QUESTION", "answers", j, sq.id))
        }
        if (e && e.trim()) item.e = e
        return item
      })
    }
  } else if (
    rec.entityType === "RIGHT_FORM_OF_VERB" ||
    rec.entityType === "CHANGING_SENTENCE" ||
    rec.entityType === "FILL_IN_THE_BLANKS_WITH_CLUES" ||
    rec.entityType === "PUNCTUATION" ||
    rec.entityType === "TAG_QUESTION" ||
    rec.entityType === "SUFFIX_PREFIX" ||
    rec.entityType === "APPROPRIATE_PREPOSITION" ||
    rec.entityType === "CONNECTOR"
  ) {
    setIfNonEmpty("c", getVal("MAIN", "content"))
    if (rec.rawArrays.options?.length) out.o = rec.rawArrays.options.map((_, i) => getVal("MAIN", "options", i))
    if (rec.rawArrays.words?.length) out.w = rec.rawArrays.words.map((_, i) => getVal("MAIN", "words", i))
    if (rec.rawArrays.clues?.length) out.cl = rec.rawArrays.clues.map((_, i) => getVal("MAIN", "clues", i))
    if (rec.rawArrays.answers?.length) out.ans = rec.rawArrays.answers.map((_, i) => getVal("MAIN", "answers", i))
  } else {
    setIfNonEmpty("ti", getVal("MAIN", "title"))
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
    if (att.table && (Array.isArray(att.table.headers) || Array.isArray(att.table.rows))) {
      const h = Array.isArray(att.table.headers)
        ? att.table.headers.map((_: any, hIdx: number) =>
            getVal("ATTACHMENT", `table:h.${hIdx}`, undefined, att.id),
          )
        : []
      const r = Array.isArray(att.table.rows)
        ? att.table.rows.map((row: any, rIdx: number) =>
            Array.isArray(row)
              ? row.map((_: any, cIdx: number) =>
                  getVal("ATTACHMENT", `table:r.${rIdx}.${cIdx}`, undefined, att.id),
                )
              : [],
          )
        : []
      if (h.some((x) => x.trim()) || r.some((row) => row.some((x) => x.trim()))) {
        item.tbl = { h, r }
      }
    }
    if (item.c || item.cap || item.bc || item.tbl || hasUrl || att.type.toLowerCase() !== "passage") {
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
    params.notes.push(`${params.field}: অসমাপ্ত KaTeX/LaTeX ($ বা \\() ডেলিমিটার`)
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

function flattenAttachmentTable(tableJson: any): Record<string, string> {
  const map: Record<string, string> = {}
  if (!tableJson || typeof tableJson !== "object") return map
  if (Array.isArray(tableJson.headers)) {
    tableJson.headers.forEach((h: any, idx: number) => {
      if (typeof h === "string") map[`h.${idx}`] = h
    })
  }
  if (Array.isArray(tableJson.rows)) {
    tableJson.rows.forEach((row: any, rIdx: number) => {
      if (Array.isArray(row)) {
        row.forEach((cell: any, cIdx: number) => {
          if (typeof cell === "string") map[`r.${rIdx}.${cIdx}`] = cell
        })
      }
    })
  }
  return map
}

function mapCompactAttachments(atts: any[]): CompactAttachmentMapItem[] {
  return atts.map((a) => {
    const tableMap = a.table ? flattenAttachmentTable(a.table) : undefined
    return {
      id: a.id,
      type: a.type,
      url: a.url,
      content: a.content,
      caption: a.caption,
      bottomContent: a.bottomContent,
      ...(a.table ? { table: a.table, tableMap } : {}),
    }
  })
}

function inspectAttachments(
  fixes: SpellingFixItem[],
  attachments: any[],
  notes: string[],
) {
  for (const att of attachments) {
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
    if (att.table && typeof att.table === "object") {
      const tableMap = flattenAttachmentTable(att.table)
      for (const [key, val] of Object.entries(tableMap)) {
        inspectField(fixes, {
          target: "ATTACHMENT",
          attachmentId: att.id,
          field: `table:${key}`,
          value: val,
          notes,
        })
      }
    }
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
  PARAGRAPH: new Set(["name", "questions"]),
  LETTER: new Set(["title"]),
  APPLICATION: new Set(["title"]),
  SUMMARY: new Set(["title"]),
  ESSENCE: new Set(["title"]),
  THOUGHT_EXPANSION: new Set(["title"]),
  NEWS_REPORT: new Set(["title"]),
  ESSAY: new Set(["title"]),
  DIALOGUE: new Set(["title"]),
  STORY: new Set(["title", "preview"]),
  POEM_QUESTION: new Set(["question", "answer"]),
  STORY_QUESTION: new Set(["question", "answer"]),
  REARRANGE: new Set(["options", "answerKey"]),
  SUBSTITUTION_TABLE: new Set(["columnA", "columnB", "columnC", "answers"]),
  SEEN_COMPREHENSION: new Set(["title", "instruction", "passage"]),
  UNSEEN_COMPREHENSION: new Set(["title", "instruction", "passage"]),
  SHORT_COMPOSITION: new Set(["title"]),
  EMAIL: new Set(["title"]),
  RIGHT_FORM_OF_VERB: new Set(["content", "words", "answers"]),
  CHANGING_SENTENCE: new Set(["content", "options", "answers"]),
  FILL_IN_THE_BLANKS_WITH_CLUES: new Set(["content", "options", "clues", "answers"]),
  PUNCTUATION: new Set(["content", "options", "answers"]),
  TAG_QUESTION: new Set(["options", "answers"]),
  SUFFIX_PREFIX: new Set(["content", "options", "answers"]),
  APPROPRIATE_PREPOSITION: new Set(["content", "options", "answers"]),
  CONNECTOR: new Set(["content", "options", "answers"]),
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
    const attachmentUpdates = new Map<string, Record<string, any>>()
    const attachmentTablePatches = new Map<string, Array<{ key: string; value: string }>>()
    const subQuestionUpdates = new Map<
      string,
      {
        scalars: Record<string, string>
        answers: Array<{ index: number; value: string }>
        optPatches: Array<{ key: string; value: string }>
      }
    >()

    for (const fix of fixesToApply) {
      if (fix.target === "ATTACHMENT") {
        if (fix.attachmentId && fix.field.startsWith("table:")) {
          const list = attachmentTablePatches.get(fix.attachmentId) ?? []
          list.push({ key: fix.field.slice(6), value: fix.suggested })
          attachmentTablePatches.set(fix.attachmentId, list)
        } else if (fix.attachmentId && ALLOWED_ATTACHMENT_FIELDS.has(fix.field)) {
          const existing = attachmentUpdates.get(fix.attachmentId) ?? {}
          existing[fix.field] = fix.suggested
          attachmentUpdates.set(fix.attachmentId, existing)
        }
        continue
      }

      if (fix.target === "SUB_QUESTION") {
        if (!fix.attachmentId) continue
        const bucket = subQuestionUpdates.get(fix.attachmentId) ?? {
          scalars: {},
          answers: [],
          optPatches: [],
        }
        if (fix.field === "answers" && typeof fix.arrayIndex === "number") {
          bucket.answers.push({ index: fix.arrayIndex, value: fix.suggested })
        } else if (fix.field.startsWith("opt:")) {
          bucket.optPatches.push({ key: fix.field.slice(4), value: fix.suggested })
        } else if (
          fix.field === "groupTitle" ||
          fix.field === "question" ||
          fix.field === "answer" ||
          fix.field === "explanation"
        ) {
          bucket.scalars[fix.field] = fix.suggested
        }
        subQuestionUpdates.set(fix.attachmentId, bucket)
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
        (fix.field === "options" ||
          fix.field === "statements" ||
          fix.field === "questions" ||
          fix.field === "columnA" ||
          fix.field === "columnB" ||
          fix.field === "columnC" ||
          fix.field === "answers" ||
          fix.field === "words" ||
          fix.field === "clues") &&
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

    for (const [attId, tablePatches] of attachmentTablePatches.entries()) {
      const currentAtt = await tx.questionAttachment.findUnique({
        where: { id: attId },
        select: { table: true },
      })
      if (!currentAtt?.table || typeof currentAtt.table !== "object") continue
      const cloned = JSON.parse(JSON.stringify(currentAtt.table))
      for (const tp of tablePatches) {
        if (tp.key.startsWith("h.")) {
          const idx = Number(tp.key.slice(2))
          if (Array.isArray(cloned.headers) && idx >= 0 && idx < cloned.headers.length) {
            cloned.headers[idx] = tp.value
          }
        } else if (tp.key.startsWith("r.")) {
          const [, rStr, cStr] = tp.key.split(".")
          const rIdx = Number(rStr)
          const cIdx = Number(cStr)
          if (
            Array.isArray(cloned.rows) &&
            rIdx >= 0 &&
            rIdx < cloned.rows.length &&
            Array.isArray(cloned.rows[rIdx]) &&
            cIdx >= 0 &&
            cIdx < cloned.rows[rIdx].length
          ) {
            cloned.rows[rIdx][cIdx] = tp.value
          }
        }
      }
      const existing = attachmentUpdates.get(attId) ?? {}
      existing.table = cloned
      attachmentUpdates.set(attId, existing)
    }

    for (const [attId, data] of attachmentUpdates.entries()) {
      await tx.questionAttachment.update({
        where: { id: attId },
        data,
      })
    }

    for (const [sqId, bucket] of subQuestionUpdates.entries()) {
      const sqDelegate =
        entityType === "SEEN_COMPREHENSION"
          ? tx.seenComprehensionQuestion
          : tx.unseenComprehensionQuestion
      const currentSq = await (sqDelegate as any).findUnique({
        where: { id: sqId },
        select: { options: true, answers: true },
      })
      if (!currentSq) continue
      const nextSqData: Record<string, any> = { ...bucket.scalars }
      if (bucket.answers.length > 0) {
        const nextAnswers = [...(currentSq.answers || [])]
        for (const a of bucket.answers) {
          if (a.index >= 0 && a.index < nextAnswers.length) {
            nextAnswers[a.index] = a.value
          }
        }
        nextSqData.answers = nextAnswers
      }
      if (bucket.optPatches.length > 0 && currentSq.options) {
        const cloned = JSON.parse(JSON.stringify(currentSq.options))
        for (const op of bucket.optPatches) {
          if (op.key.startsWith("o.")) {
            const idx = Number(op.key.slice(2))
            if (Array.isArray(cloned) && idx >= 0 && idx < cloned.length) {
              if (typeof cloned[idx] === "string") cloned[idx] = op.value
              else if (cloned[idx] && typeof cloned[idx] === "object") cloned[idx].text = op.value
            }
          } else if (op.key.startsWith("h.")) {
            const idx = Number(op.key.slice(2))
            if (Array.isArray(cloned?.headers) && idx >= 0 && idx < cloned.headers.length) {
              cloned.headers[idx] = op.value
            }
          } else if (op.key.startsWith("c.")) {
            const [, rStr, cStr] = op.key.split(".")
            const rIdx = Number(rStr)
            const cIdx = Number(cStr)
            if (
              Array.isArray(cloned?.rows) &&
              rIdx >= 0 &&
              rIdx < cloned.rows.length &&
              Array.isArray(cloned.rows[rIdx]) &&
              cIdx >= 0 &&
              cIdx < cloned.rows[rIdx].length
            ) {
              cloned.rows[rIdx][cIdx] = op.value
            }
          }
        }
        nextSqData.options = cloned
      }
      if (Object.keys(nextSqData).length > 0) {
        await (sqDelegate as any).update({ where: { id: sqId }, data: nextSqData })
      }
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
      } else if (entityType === "PARAGRAPH") {
        const current = await tx.paragraph.findUnique({
          where: { id: entityId },
          select: { questions: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextQuestions = [...current.questions]
          let touchedQuestions = false

          for (const upd of arrayUpdates) {
            if (
              upd.field === "questions" &&
              upd.index >= 0 &&
              upd.index < nextQuestions.length
            ) {
              nextQuestions[upd.index] = upd.value
              touchedQuestions = true
            }
          }

          if (touchedQuestions) nextData.questions = nextQuestions

          await tx.paragraph.update({
            where: { id: entityId },
            data: nextData,
          })
        }
      } else if (entityType === "REARRANGE") {
        const current = await tx.rearrange.findUnique({
          where: { id: entityId },
          select: { options: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const nextOptions = [...current.options]
          let touchedOptions = false
          for (const upd of arrayUpdates) {
            if (upd.field === "options" && upd.index >= 0 && upd.index < nextOptions.length) {
              nextOptions[upd.index] = upd.value
              touchedOptions = true
            }
          }
          if (touchedOptions) nextData.options = nextOptions
          await tx.rearrange.update({ where: { id: entityId }, data: nextData })
        }
      } else if (entityType === "SUBSTITUTION_TABLE") {
        const current = await tx.substitutionTable.findUnique({
          where: { id: entityId },
          select: { columnA: true, columnB: true, columnC: true, answers: true },
        })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const cols: Record<string, string[]> = {
            columnA: [...current.columnA],
            columnB: [...current.columnB],
            columnC: [...current.columnC],
            answers: [...current.answers],
          }
          const touched = new Set<string>()
          for (const upd of arrayUpdates) {
            const arr = cols[upd.field]
            if (arr && upd.index >= 0 && upd.index < arr.length) {
              arr[upd.index] = upd.value
              touched.add(upd.field)
            }
          }
          for (const f of touched) nextData[f] = cols[f]
          await tx.substitutionTable.update({ where: { id: entityId }, data: nextData })
        }
      } else if (
        entityType === "RIGHT_FORM_OF_VERB" ||
        entityType === "CHANGING_SENTENCE" ||
        entityType === "FILL_IN_THE_BLANKS_WITH_CLUES" ||
        entityType === "PUNCTUATION" ||
        entityType === "TAG_QUESTION" ||
        entityType === "SUFFIX_PREFIX" ||
        entityType === "APPROPRIATE_PREPOSITION" ||
        entityType === "CONNECTOR"
      ) {
        const grammarModelMap: Record<string, any> = {
          RIGHT_FORM_OF_VERB: tx.rightFormOfVerb,
          CHANGING_SENTENCE: tx.changingSentence,
          FILL_IN_THE_BLANKS_WITH_CLUES: tx.fillInTheBlanksWithClues,
          PUNCTUATION: tx.punctuation,
          TAG_QUESTION: tx.tagQuestion,
          SUFFIX_PREFIX: tx.suffixPrefix,
          APPROPRIATE_PREPOSITION: tx.appropriatePreposition,
          CONNECTOR: tx.connector,
        }
        const delegate = grammarModelMap[entityType]
        const current = await delegate.findUnique({ where: { id: entityId } })
        if (current) {
          const nextData: Record<string, any> = { ...mainScalarUpdates }
          const buckets: Record<string, string[]> = {
            options: Array.isArray(current.options) ? [...current.options] : [],
            words: Array.isArray(current.words) ? [...current.words] : [],
            clues: Array.isArray(current.clues) ? [...current.clues] : [],
            answers: Array.isArray(current.answers) ? [...current.answers] : [],
          }
          const touched = new Set<string>()
          for (const upd of arrayUpdates) {
            const arr = buckets[upd.field]
            if (arr && upd.index >= 0 && upd.index < arr.length) {
              arr[upd.index] = upd.value
              touched.add(upd.field)
            }
          }
          for (const f of touched) nextData[f] = buckets[f]
          if (Object.keys(nextData).length > 0) {
            await delegate.update({ where: { id: entityId }, data: nextData })
          }
        }
      } else {
        const scalarModelMap: Record<string, any> = {
          LETTER: tx.letter,
          APPLICATION: tx.application,
          SUMMARY: tx.summary,
          ESSENCE: tx.essence,
          THOUGHT_EXPANSION: tx.thoughtExpansion,
          NEWS_REPORT: tx.newsReport,
          ESSAY: tx.essay,
          DIALOGUE: tx.dialogue,
          STORY: tx.story,
          POEM_QUESTION: tx.poemQuestion,
          STORY_QUESTION: tx.storyQuestion,
          SEEN_COMPREHENSION: tx.seenComprehension,
          UNSEEN_COMPREHENSION: tx.unseenComprehension,
          SHORT_COMPOSITION: tx.shortComposition,
          EMAIL: tx.email,
        }
        const delegate = scalarModelMap[entityType]
        if (delegate && Object.keys(mainScalarUpdates).length > 0) {
          await delegate.update({
            where: { id: entityId },
            data: mainScalarUpdates,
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

      inspectAttachments(fixes, mcq.attachments, notes)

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
          attachments: mapCompactAttachments(mcq.attachments),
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

      inspectAttachments(fixes, cq.attachments, notes)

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
          attachments: mapCompactAttachments(cq.attachments),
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

      inspectAttachments(fixes, cs.attachments, notes)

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
          attachments: mapCompactAttachments(cs.attachments),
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

      inspectAttachments(fixes, sa.attachments, notes)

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
          attachments: mapCompactAttachments(sa.attachments),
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

  // 5. Written / Composition models (subject-level, no chapterId)
  const writtenWhere: Record<string, any> = {
    subjectId,
    deletedAt: null,
  }
  if (onlyInactive) writtenWhere.isActive = false
  const includeAllWritten = selectedModels.has("written")

  if (includeAllWritten || selectedModels.has("paragraph") || selectedModels.has("paragraphs")) {
    const paragraphs = await prisma.paragraph.findMany({
      where: writtenWhere,
      orderBy: { createdAt: "asc" },
    })

    for (const para of paragraphs) {
      if (skipReported && reportedKeySet.has(`PARAGRAPH:${para.id}`)) {
        skippedReportedCount++
        continue
      }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "name", value: para.name, notes })
      para.questions.forEach((qText, idx) =>
        inspectField(fixes, {
          target: "MAIN",
          field: "questions",
          arrayIndex: idx,
          value: qText,
          notes,
        })
      )

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "PARAGRAPH",
          entityId: para.id,
          chapterId: "",
          chapterName: "অনুচ্ছেদ",
          rawFields: { name: para.name },
          rawArrays: { questions: para.questions },
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: "PARAGRAPH",
          entityId: para.id,
          chapterId: "",
          chapterName: "অনুচ্ছেদ",
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: "PARAGRAPH",
            ...(notes.length > 0 ? { notes } : {}),
            fixes,
          },
        })
      }
    }
    console.log(`  Checked Paragraph    : ${paragraphs.length} record(s)`)
  }

  const titleWrittenConfigs: Array<{
    keys: string[]
    entityType: SpellingEntityType
    label: string
    labelBn: string
    fetch: () => Promise<Array<{ id: string; title: string }>>
  }> = [
    {
      keys: ["letter", "letters"],
      entityType: "LETTER",
      label: "Letter",
      labelBn: "চিঠি",
      fetch: () => prisma.letter.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["application", "applications"],
      entityType: "APPLICATION",
      label: "Application",
      labelBn: "আবেদনপত্র",
      fetch: () => prisma.application.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["summary", "summaries"],
      entityType: "SUMMARY",
      label: "Summary",
      labelBn: "সারাংশ",
      fetch: () => prisma.summary.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["essence", "essences"],
      entityType: "ESSENCE",
      label: "Essence",
      labelBn: "সারমর্ম",
      fetch: () => prisma.essence.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["thought-expansion", "thoughtexpansion", "thoughtexpansions"],
      entityType: "THOUGHT_EXPANSION",
      label: "ThoughtExpansion",
      labelBn: "ভাবসম্প্রসারণ",
      fetch: () => prisma.thoughtExpansion.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["news-report", "newsreport", "newsreports"],
      entityType: "NEWS_REPORT",
      label: "NewsReport",
      labelBn: "প্রতিবেদন",
      fetch: () => prisma.newsReport.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["essay", "essays"],
      entityType: "ESSAY",
      label: "Essay",
      labelBn: "প্রবন্ধ রচনা",
      fetch: () => prisma.essay.findMany({ where: writtenWhere, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
  ]

  for (const cfg of titleWrittenConfigs) {
    if (!includeAllWritten && !cfg.keys.some((k) => selectedModels.has(k))) continue
    const rows = await cfg.fetch()
    for (const row of rows) {
      if (skipReported && reportedKeySet.has(`${cfg.entityType}:${row.id}`)) {
        skippedReportedCount++
        continue
      }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "title", value: row.title, notes })

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: "",
          chapterName: cfg.labelBn,
          rawFields: { title: row.title },
          rawArrays: {},
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: "",
          chapterName: cfg.labelBn,
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: {
            source: "DICTIONARY_RULE",
            model: cfg.entityType,
            ...(notes.length > 0 ? { notes } : {}),
            fixes,
          },
        })
      }
    }
    console.log(`  Checked ${cfg.label.padEnd(13)}: ${rows.length} record(s)`)
  }

  // 6. English 1st Paper models
  const includeAllEnglish1 = selectedModels.has("english1")
  const englishWhere: Record<string, any> = {
    subjectId,
    deletedAt: null,
  }
  if (onlyInactive) englishWhere.isActive = false
  if (chapterId) {
    // Models that support academicChapterId can be chapter-scoped
    englishWhere.academicChapterId = chapterId
  }

  // Dialogue & Story
  if (includeAllEnglish1 || selectedModels.has("dialogue") || selectedModels.has("dialogues")) {
    const dialogues = await prisma.dialogue.findMany({
      where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) },
      select: { id: true, title: true },
      orderBy: { createdAt: "asc" },
    })
    for (const d of dialogues) {
      if (skipReported && reportedKeySet.has(`DIALOGUE:${d.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "title", value: d.title, notes })
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "DIALOGUE",
          entityId: d.id,
          chapterId: "",
          chapterName: "Dialogue",
          rawFields: { title: d.title },
          rawArrays: {},
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: "DIALOGUE",
          entityId: d.id,
          chapterId: "",
          chapterName: "Dialogue",
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: "DIALOGUE", ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked Dialogue     : ${dialogues.length} record(s)`)
  }

  if (includeAllEnglish1 || selectedModels.has("story") || selectedModels.has("stories")) {
    const stories = await prisma.story.findMany({
      where: englishWhere,
      select: { id: true, title: true, preview: true, academicChapterId: true },
      orderBy: { createdAt: "asc" },
    })
    for (const st of stories) {
      if (skipReported && reportedKeySet.has(`STORY:${st.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "title", value: st.title, notes })
      inspectField(fixes, { target: "MAIN", field: "preview", value: st.preview, notes })
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "STORY",
          entityId: st.id,
          chapterId: st.academicChapterId ?? "",
          chapterName: "Story",
          rawFields: { title: st.title, preview: st.preview },
          rawArrays: {},
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: "STORY",
          entityId: st.id,
          chapterId: st.academicChapterId ?? "",
          chapterName: "Story",
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: "STORY", ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked Story        : ${stories.length} record(s)`)
  }

  // PoemQuestion & StoryQuestion
  const qaConfigs: Array<{
    keys: string[]
    entityType: "POEM_QUESTION" | "STORY_QUESTION"
    label: string
    fetch: () => Promise<Array<{ id: string; question: string; answer: string | null; academicChapterId: string | null }>>
  }> = [
    {
      keys: ["poem-question", "poemquestion", "poemquestions"],
      entityType: "POEM_QUESTION",
      label: "PoemQuestion",
      fetch: () => prisma.poemQuestion.findMany({ where: englishWhere, select: { id: true, question: true, answer: true, academicChapterId: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["story-question", "storyquestion", "storyquestions"],
      entityType: "STORY_QUESTION",
      label: "StoryQuestion",
      fetch: () => prisma.storyQuestion.findMany({ where: englishWhere, select: { id: true, question: true, answer: true, academicChapterId: true }, orderBy: { createdAt: "asc" } }),
    },
  ]

  for (const cfg of qaConfigs) {
    if (!includeAllEnglish1 && !cfg.keys.some((k) => selectedModels.has(k))) continue
    const rows = await cfg.fetch()
    for (const row of rows) {
      if (skipReported && reportedKeySet.has(`${cfg.entityType}:${row.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "question", value: row.question, notes })
      inspectField(fixes, { target: "MAIN", field: "answer", value: row.answer, notes })
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: row.academicChapterId ?? "",
          chapterName: cfg.label,
          rawFields: { question: row.question, answer: row.answer },
          rawArrays: {},
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: row.academicChapterId ?? "",
          chapterName: cfg.label,
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: cfg.entityType, ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked ${cfg.label.padEnd(13)}: ${rows.length} record(s)`)
  }

  // Rearrange
  if (includeAllEnglish1 || selectedModels.has("rearrange") || selectedModels.has("rearranges")) {
    const rearranges = await prisma.rearrange.findMany({
      where: englishWhere,
      select: { id: true, options: true, answerKey: true, academicChapterId: true },
      orderBy: { createdAt: "asc" },
    })
    for (const rItem of rearranges) {
      if (skipReported && reportedKeySet.has(`REARRANGE:${rItem.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      rItem.options.forEach((opt, idx) =>
        inspectField(fixes, { target: "MAIN", field: "options", arrayIndex: idx, value: opt, notes })
      )
      inspectField(fixes, { target: "MAIN", field: "answerKey", value: rItem.answerKey, notes })
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "REARRANGE",
          entityId: rItem.id,
          chapterId: rItem.academicChapterId ?? "",
          chapterName: "Rearrange",
          rawFields: { answerKey: rItem.answerKey },
          rawArrays: { options: rItem.options },
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: "REARRANGE",
          entityId: rItem.id,
          chapterId: rItem.academicChapterId ?? "",
          chapterName: "Rearrange",
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: "REARRANGE", ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked Rearrange    : ${rearranges.length} record(s)`)
  }

  // SubstitutionTable
  if (includeAllEnglish1 || selectedModels.has("substitution-table") || selectedModels.has("substitutiontable") || selectedModels.has("substitutiontables")) {
    const tables = await prisma.substitutionTable.findMany({
      where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) },
      select: { id: true, columnA: true, columnB: true, columnC: true, answers: true },
      orderBy: { createdAt: "asc" },
    })
    for (const tb of tables) {
      if (skipReported && reportedKeySet.has(`SUBSTITUTION_TABLE:${tb.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      tb.columnA.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "columnA", arrayIndex: idx, value: v, notes }))
      tb.columnB.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "columnB", arrayIndex: idx, value: v, notes }))
      tb.columnC.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "columnC", arrayIndex: idx, value: v, notes }))
      tb.answers.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "answers", arrayIndex: idx, value: v, notes }))
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: "SUBSTITUTION_TABLE",
          entityId: tb.id,
          chapterId: "",
          chapterName: "SubstitutionTable",
          rawFields: {},
          rawArrays: {
            columnA: tb.columnA,
            columnB: tb.columnB,
            columnC: tb.columnC,
            answers: tb.answers,
          },
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: "SUBSTITUTION_TABLE",
          entityId: tb.id,
          chapterId: "",
          chapterName: "SubstitutionTable",
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: "SUBSTITUTION_TABLE", ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked SubstTable   : ${tables.length} record(s)`)
  }

  // SeenComprehension & UnseenComprehension
  const compConfigs: Array<{
    keys: string[]
    entityType: "SEEN_COMPREHENSION" | "UNSEEN_COMPREHENSION"
    label: string
    fetch: () => Promise<Array<{
      id: string
      title: string | null
      instruction: string | null
      passage: string
      academicChapterId: string | null
      questions: Array<{
        id: string
        type: string
        groupTitle: string | null
        question: string
        options: any
        answer: string | null
        answers: string[]
        explanation: string | null
      }>
    }>>
  }> = [
    {
      keys: ["seen", "seen-comprehension", "seencomprehension", "seencomprehensions"],
      entityType: "SEEN_COMPREHENSION",
      label: "SeenComp",
      fetch: () =>
        prisma.seenComprehension.findMany({
          where: englishWhere,
          include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
          orderBy: { createdAt: "asc" },
        }),
    },
    {
      keys: ["unseen", "unseen-comprehension", "unseencomprehension", "unseencomprehensions"],
      entityType: "UNSEEN_COMPREHENSION",
      label: "UnseenComp",
      fetch: () =>
        prisma.unseenComprehension.findMany({
          where: englishWhere,
          include: { questions: { orderBy: [{ groupNumber: "asc" }, { orderIndex: "asc" }] } },
          orderBy: { createdAt: "asc" },
        }),
    },
  ]

  for (const cfg of compConfigs) {
    if (!includeAllEnglish1 && !cfg.keys.some((k) => selectedModels.has(k))) continue
    const comps = await cfg.fetch()
    for (const cp of comps) {
      if (skipReported && reportedKeySet.has(`${cfg.entityType}:${cp.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "title", value: cp.title, notes })
      inspectField(fixes, { target: "MAIN", field: "instruction", value: cp.instruction, notes })
      inspectField(fixes, { target: "MAIN", field: "passage", value: cp.passage, notes })

      const subQMaps: CompactSubQuestionMapItem[] = cp.questions.map((sq) => {
        const optMap = flattenSubQuestionOptions(sq.options)
        inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: "groupTitle", value: sq.groupTitle, notes })
        inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: "question", value: sq.question, notes })
        inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: "answer", value: sq.answer, notes })
        inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: "explanation", value: sq.explanation, notes })
        sq.answers.forEach((ans, aIdx) =>
          inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: "answers", arrayIndex: aIdx, value: ans, notes })
        )
        for (const [oKey, oVal] of Object.entries(optMap)) {
          inspectField(fixes, { target: "SUB_QUESTION", attachmentId: sq.id, field: `opt:${oKey}`, value: oVal, notes })
        }
        return {
          id: sq.id,
          type: sq.type,
          groupTitle: sq.groupTitle,
          question: sq.question,
          options: sq.options,
          optMap,
          answer: sq.answer,
          answers: sq.answers,
          explanation: sq.explanation,
        }
      })

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: cfg.entityType,
          entityId: cp.id,
          chapterId: cp.academicChapterId ?? "",
          chapterName: cfg.label,
          rawFields: {
            title: cp.title,
            instruction: cp.instruction,
            passage: cp.passage,
          },
          rawArrays: {},
          attachments: [],
          subQuestions: subQMaps,
          preFixes: fixes,
          preNotes: notes,
        })
      }

      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: cfg.entityType,
          entityId: cp.id,
          chapterId: cp.academicChapterId ?? "",
          chapterName: cfg.label,
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: cfg.entityType, ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked ${cfg.label.padEnd(13)}: ${comps.length} record(s)`)
  }

  // 7. English 2nd Paper models
  const includeAllEnglish2 = selectedModels.has("english2")

  const simpleTitleEn2Configs: Array<{
    keys: string[]
    entityType: "SHORT_COMPOSITION" | "EMAIL"
    label: string
    fetch: () => Promise<Array<{ id: string; title: string }>>
  }> = [
    {
      keys: ["short-composition", "shortcomposition", "shortcompositions", "composition"],
      entityType: "SHORT_COMPOSITION",
      label: "ShortComp",
      fetch: () => prisma.shortComposition.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["email", "emails"],
      entityType: "EMAIL",
      label: "Email",
      fetch: () => prisma.email.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, select: { id: true, title: true }, orderBy: { createdAt: "asc" } }),
    },
  ]

  for (const cfg of simpleTitleEn2Configs) {
    if (!includeAllEnglish2 && !cfg.keys.some((k) => selectedModels.has(k))) continue
    const rows = await cfg.fetch()
    for (const row of rows) {
      if (skipReported && reportedKeySet.has(`${cfg.entityType}:${row.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      inspectField(fixes, { target: "MAIN", field: "title", value: row.title, notes })
      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: "",
          chapterName: cfg.label,
          rawFields: { title: row.title },
          rawArrays: {},
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: "",
          chapterName: cfg.label,
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: cfg.entityType, ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked ${cfg.label.padEnd(13)}: ${rows.length} record(s)`)
  }

  const grammarEn2Configs: Array<{
    keys: string[]
    entityType:
      | "RIGHT_FORM_OF_VERB"
      | "CHANGING_SENTENCE"
      | "FILL_IN_THE_BLANKS_WITH_CLUES"
      | "PUNCTUATION"
      | "TAG_QUESTION"
      | "SUFFIX_PREFIX"
      | "APPROPRIATE_PREPOSITION"
      | "CONNECTOR"
    label: string
    fetch: () => Promise<Array<{
      id: string
      content?: string | null
      options?: string[]
      words?: string[]
      clues?: string[]
      answers?: string[]
      academicChapterId?: string | null
    }>>
  }> = [
    {
      keys: ["right-form-of-verb", "rightformofverb", "rightformofverbs", "rfv"],
      entityType: "RIGHT_FORM_OF_VERB",
      label: "RightVerb",
      fetch: () => prisma.rightFormOfVerb.findMany({ where: englishWhere, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["changing-sentence", "changingsentence", "changingsentences", "csent"],
      entityType: "CHANGING_SENTENCE",
      label: "ChangingSent",
      fetch: () => prisma.changingSentence.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["fill-clues", "fillinblanks", "fillintheblankswithclues", "fill-in-the-blanks-with-clues"],
      entityType: "FILL_IN_THE_BLANKS_WITH_CLUES",
      label: "FillClues",
      fetch: () => prisma.fillInTheBlanksWithClues.findMany({ where: englishWhere, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["punctuation", "punctuations"],
      entityType: "PUNCTUATION",
      label: "Punctuation",
      fetch: () => prisma.punctuation.findMany({ where: englishWhere, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["tag-question", "tagquestion", "tagquestions", "tag"],
      entityType: "TAG_QUESTION",
      label: "TagQuestion",
      fetch: () => prisma.tagQuestion.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["suffix-prefix", "suffixprefix", "suffixprefixes"],
      entityType: "SUFFIX_PREFIX",
      label: "SuffixPrefix",
      fetch: () => prisma.suffixPrefix.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["appropriate-preposition", "appropriatepreposition", "appropriateprepositions", "preposition"],
      entityType: "APPROPRIATE_PREPOSITION",
      label: "Prep",
      fetch: () => prisma.appropriatePreposition.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, orderBy: { createdAt: "asc" } }),
    },
    {
      keys: ["connector", "connectors"],
      entityType: "CONNECTOR",
      label: "Connector",
      fetch: () => prisma.connector.findMany({ where: { subjectId, deletedAt: null, ...(onlyInactive ? { isActive: false } : {}) }, orderBy: { createdAt: "asc" } }),
    },
  ]

  for (const cfg of grammarEn2Configs) {
    if (!includeAllEnglish2 && !cfg.keys.some((k) => selectedModels.has(k))) continue
    const rows = await cfg.fetch()
    for (const row of rows) {
      if (skipReported && reportedKeySet.has(`${cfg.entityType}:${row.id}`)) { skippedReportedCount++; continue }
      const fixes: SpellingFixItem[] = []
      const notes: string[] = []
      if (row.content) inspectField(fixes, { target: "MAIN", field: "content", value: row.content, notes })
      row.options?.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "options", arrayIndex: idx, value: v, notes }))
      row.words?.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "words", arrayIndex: idx, value: v, notes }))
      row.clues?.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "clues", arrayIndex: idx, value: v, notes }))
      row.answers?.forEach((v, idx) => inspectField(fixes, { target: "MAIN", field: "answers", arrayIndex: idx, value: v, notes }))

      if (dumpCompactPath) {
        compactMapRecords.push({
          r: compactMapRecords.length + 1,
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: row.academicChapterId ?? "",
          chapterName: cfg.label,
          rawFields: row.content !== undefined ? { content: row.content ?? null } : {},
          rawArrays: {
            ...(row.options?.length ? { options: row.options } : {}),
            ...(row.words?.length ? { words: row.words } : {}),
            ...(row.clues?.length ? { clues: row.clues } : {}),
            ...(row.answers?.length ? { answers: row.answers } : {}),
          },
          attachments: [],
          preFixes: fixes,
          preNotes: notes,
        })
      }
      if (fixes.length > 0 || notes.length > 0) {
        findings.push({
          entityType: cfg.entityType,
          entityId: row.id,
          chapterId: row.academicChapterId ?? "",
          chapterName: cfg.label,
          description: [...fixes.map((f) => `${f.field}: ${f.reason}`), ...notes].slice(0, 5).join(" | "),
          suggestedData: { source: "DICTIONARY_RULE", model: cfg.entityType, ...(notes.length > 0 ? { notes } : {}), fixes },
        })
      }
    }
    console.log(`  Checked ${cfg.label.padEnd(13)}: ${rows.length} record(s)`)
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
