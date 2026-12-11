import { resolve } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../packages/db/generated/main/client.js";

const WORKSPACE_ROOT = resolve(import.meta.dirname, "..");
config({ path: resolve(WORKSPACE_ROOT, ".env") });
config({ path: resolve(WORKSPACE_ROOT, "packages/db/.env") });
config();

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("\x1b[31m✖ MAIN_DATABASE_URL or DATABASE_URL is not set.\x1b[0m");
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEFAULT_SOURCE = "সহায়ক সংকলন";
const DEFAULT_SESSION = "2026";
const DEFAULT_SUBJECT_ID = "cmxii31qg0000tktomq6jitsc"; // English 1st Paper (Class Nine-Ten)

interface RawSeenSubQuestion {
  groupNumber?: number;
  groupTitle?: string | null;
  itemLabel?: string | null;
  orderIndex?: number;
  type?: string;
  question: string;
  options?: unknown;
  answer?: string | null;
  explanation?: string | null;
  marks?: number;
}

interface RawSeenItem {
  comprehensionType?: string;
  title?: string | null;
  instruction?: string | null;
  passage: string;
  reference?: string[];
  source?: string | null;
  session?: string | null;
  difficulty?: string;
  popularityCount?: number;
  totalMarks?: number | null;
  questions?: RawSeenSubQuestion[];
}

function stripCitations(text: string): string {
  return text
    .replace(/\[cite:\s*[^\]]*\]/gi, "")
    .replace(/\[?\bcite:\s*\d+\b\]?/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function isQuestionNoReference(ref: string): boolean {
  const trimmed = ref.trim();
  if (trimmed.startsWith("অনন্য প্রশ্ন")) return true;
  if (trimmed.startsWith("প্রশ্ন নং") || trimmed.startsWith("প্রশ্ন নম্বর") || trimmed.startsWith("প্রশ্ন")) return true;
  if (/^\[?cite:/i.test(trimmed)) return true;
  return /^(?:প্রশ্ন\s*(?:নং|নম্বর)?\s*[-:–.]?\s*[০-৯0-9]+|q(?:uestion)?\s*(?:no\.?)?\s*[-:–.]?\s*\d+)$/i.test(trimmed);
}

function normalizeReferences(rawRefs?: string[]): string[] {
  if (!rawRefs || !Array.isArray(rawRefs)) return [];

  const splitItems = rawRefs
    .flatMap((item) =>
      typeof item === "string"
        ? item.split(/[;；|]+/).map((s) => s.trim())
        : []
    )
    .filter(Boolean);

  const normalized = new Set<string>();

  for (const rawItem of splitItems) {
    const item = stripCitations(rawItem)
      .replace(/^[\[\{]|[\]\}]$/g, "")
      .replace(/\s*\|\s*প্রশ্ন\s*(?:নং|নম্বর)?\s*[-:–.]?\s*[০-৯0-9]+/gi, "")
      .replace(/,\s*প্রশ্ন\s*(?:নং|নম্বর)?\s*[-:–.]?\s*[০-৯0-9]+/gi, "")
      .trim();

    if (!item || isQuestionNoReference(item)) continue;
    normalized.add(item);
  }

  return Array.from(normalized);
}

function stripLeadingIndicator(text: string): string {
  return text
    .replace(/^(?:\([a-z0-9]+\)|[a-z]\.|[0-9]+\.|[ivxlcdm]+\.)\s+/i, "")
    .trim();
}

function cleanOptions(opts: unknown): unknown {
  if (!Array.isArray(opts)) return opts ?? [];
  return opts.map((opt) => {
    if (typeof opt === "string") return stripLeadingIndicator(stripCitations(opt));
    if (opt && typeof opt === "object") {
      const o = opt as Record<string, unknown>;
      return {
        ...o,
        text: typeof o.text === "string" ? stripLeadingIndicator(stripCitations(o.text)) : o.text,
      };
    }
    return opt;
  });
}

function parseJsonSafe(raw: string, filePath: string): RawSeenItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    console.warn("⚠ JSON parse failed, repairing trailing commas/quotes...");
    const repaired = raw
      .replace(/,\s*([\]}])/g, "$1")
      .split(/\r?\n/)
      .map((line) => {
        const m = line.match(/^(\s*"(?:passage|question|title|instruction|text|[^"]+)"\s*:\s*")(.*)(",?\s*)$/);
        if (m) {
          const inner = m[2]!;
          const escaped = inner.replace(/\\.|"/g, (s) => (s === '"' ? '\\"' : s));
          return `${m[1]}${escaped}${m[3]}`;
        }
        return line;
      })
      .join("\n");
    const parsed = JSON.parse(repaired);
    writeFileSync(filePath, JSON.stringify(parsed, null, 2), "utf-8");
    console.log("✅ Repaired and saved valid JSON back to file.\n");
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
  }
}

function matchChapterId(
  title: string | null | undefined,
  chapters: Array<{ id: string; nameEn: string; position: number }>
): string | null {
  if (!title) return null;
  const unitMatch = title.match(/Unit[\s\-–—:]*(\d+)/i);
  if (unitMatch && unitMatch[1]) {
    const unitNum = parseInt(unitMatch[1], 10);
    const byName = chapters.find((c) => new RegExp(`^Unit\\s+${unitNum}\\b`, "i").test(c.nameEn));
    if (byName) return byName.id;
    const byPos = chapters.find((c) => c.position === unitNum - 1);
    if (byPos) return byPos.id;
  }
  return null;
}

async function main() {
  const argPath = process.argv[2] || "scratch/raw-data/test-seen.json";
  const filePath = resolve(WORKSPACE_ROOT, argPath);

  if (!existsSync(filePath)) {
    console.error(`\x1b[31m✖ File not found: ${filePath}\x1b[0m`);
    process.exit(1);
  }

  const rawText = readFileSync(filePath, "utf-8");
  const items = parseJsonSafe(rawText, filePath);

  if (items.length === 0) {
    console.error("\x1b[31m✖ No items found in JSON file.\x1b[0m");
    process.exit(1);
  }

  const targetSubject = await prisma.academicSubject.findUnique({
    where: { id: DEFAULT_SUBJECT_ID },
    include: {
      classSubjects: { include: { academicClass: true } },
      chapters: { orderBy: { position: "asc" } },
    },
  });

  if (!targetSubject) {
    console.error(`\x1b[31m✖ AcademicSubject "${DEFAULT_SUBJECT_ID}" not found.\x1b[0m`);
    process.exit(1);
  }

  const qtypes = await prisma.questionType.findMany({
    where: {
      nameEn: { in: ["Seen Comprehension 1", "Seen Comprehension 2", "Seen Comprehension"], mode: "insensitive" },
    },
  });
  const qt1 = qtypes.find((q) => q.nameEn.toLowerCase() === "seen comprehension 1") || qtypes[0];
  const qt2 = qtypes.find((q) => q.nameEn.toLowerCase() === "seen comprehension 2") || qt1;

  if (!qt1) {
    console.error("\x1b[31m✖ QuestionType for Seen Comprehension not found.\x1b[0m");
    process.exit(1);
  }

  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");
  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      SeenComprehension + SeenComprehensionQuestion`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`SOURCE / SESSION:  ${DEFAULT_SOURCE} / ${DEFAULT_SESSION}`);
  console.log(`SEENS IN FILE:     ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.seenComprehension.findMany({
    where: { subjectId: targetSubject.id },
  });
  const existingMap = new Map(existingRows.map((r) => [r.passage.trim(), r]));

  let insertedCount = 0;
  let updatedCount = 0;
  let totalSubQuestions = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const title = raw.title ? stripCitations(raw.title) : null;
    const instruction = raw.instruction ? stripCitations(raw.instruction) : null;
    const passage = raw.passage ? stripCitations(raw.passage) : "";
    const reference = normalizeReferences(raw.reference);
    const comprehensionType = (raw.comprehensionType || "SEEN_COMPREHENSION_1").toUpperCase();
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const source = raw.source ? stripCitations(raw.source) : DEFAULT_SOURCE;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;
    const academicChapterId = matchChapterId(title, targetSubject.chapters);
    const questionTypeId = comprehensionType === "SEEN_COMPREHENSION_2" ? qt2!.id : qt1.id;

    if (!passage) {
      console.warn(`[Item ${i + 1}] Skipping item with empty passage.`);
      continue;
    }

    const subQuestions = (raw.questions || []).map((q, idx) => {
      const qType = (q.type || "SHORT_ANSWER").toUpperCase();
      const cleanedQuestion = stripCitations(q.question);
      return {
        groupNumber: q.groupNumber ?? 1,
        groupTitle: q.groupTitle ? stripLeadingIndicator(stripCitations(q.groupTitle)) : null,
        itemLabel: null,
        orderIndex: q.orderIndex ?? idx,
        type: qType,
        question:
          qType === "FILL_IN_THE_GAP" || qType === "FILL_IN_THE_BLANKS"
            ? cleanedQuestion
            : stripLeadingIndicator(cleanedQuestion),
        options: cleanOptions(q.options) as any,
        answer: q.answer ? stripCitations(String(q.answer)) : null,
        explanation: q.explanation ? stripCitations(String(q.explanation)) : null,
        marks: q.marks ?? 1.0,
      };
    });

    totalSubQuestions += subQuestions.length;

    const existing = existingMap.get(passage);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.$transaction(async (tx) => {
        await tx.seenComprehensionQuestion.deleteMany({
          where: { seenComprehensionId: existing.id },
        });
        await tx.seenComprehension.update({
          where: { id: existing.id },
          data: {
            title,
            instruction,
            reference: mergedRefs,
            source: existing.source || source,
            session: existing.session || session,
            comprehensionType,
            difficulty,
            academicChapterId: academicChapterId ?? existing.academicChapterId,
            questionTypeId,
            questions: {
              create: subQuestions,
            },
          },
        });
      });
      updatedCount++;
    } else {
      const created = await prisma.seenComprehension.create({
        data: {
          title,
          instruction,
          passage,
          reference,
          source,
          session,
          comprehensionType,
          difficulty,
          popularityCount,
          totalMarks: raw.totalMarks ?? null,
          subjectId: targetSubject.id,
          academicChapterId,
          questionTypeId,
          isGlobal: true,
          isActive: true,
          questions: {
            create: subQuestions,
          },
        },
      });
      existingMap.set(passage, created);
      insertedCount++;
    }
  }

  const allInDb = await prisma.seenComprehension.findMany({
    where: { subjectId: targetSubject.id },
    include: {
      academicChapter: { select: { nameEn: true } },
      questions: { select: { type: true, question: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const invalidRefsCount = allInDb.filter((r) =>
    r.reference.some((ref) => /\[?cite:/i.test(ref) || isQuestionNoReference(ref))
  ).length;
  const citeCount = allInDb.filter(
    (r) =>
      /\[?cite:/i.test(r.passage) ||
      r.questions.some((q) => /\[?cite:/i.test(q.question))
  ).length;

  console.log(`✅ Seed Finished: ${insertedCount} newly inserted, ${updatedCount} updated (Sub-questions in file: ${totalSubQuestions}).`);
  console.log(`📊 Total SeenComprehensions now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeCount}\n`);

  for (const s of allInDb) {
    const typeBreakdown: Record<string, number> = {};
    for (const q of s.questions) {
      typeBreakdown[q.type] = (typeBreakdown[q.type] || 0) + 1;
    }
    console.log(
      `- [${s.comprehensionType}] "${s.title || "(no title)"}" -> Chapter: ${s.academicChapter?.nameEn || "None"} | Qs: ${s.questions.length} ${JSON.stringify(typeBreakdown)} | Refs: ${JSON.stringify(s.reference)}`
    );
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding SeenComprehension:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
