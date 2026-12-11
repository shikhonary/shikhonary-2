import { resolve } from "node:path";
import { readFileSync, existsSync } from "node:fs";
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

interface RawUnseenSubQuestion {
  groupNumber?: number;
  groupTitle?: string | null;
  itemLabel?: string | null;
  orderIndex?: number;
  type?: string;
  question: string;
  options?: unknown;
  answer?: string | null;
  answers?: string[];
  explanation?: string | null;
  marks?: number;
}

interface RawUnseenItem {
  title?: string | null;
  instruction?: string | null;
  passage: string;
  reference?: string[];
  source?: string | null;
  session?: string | null;
  difficulty?: string;
  popularityCount?: number;
  totalMarks?: number | null;
  questions?: RawUnseenSubQuestion[];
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

function cleanOptions(opts: unknown, qType: string): unknown {
  if (qType === "INFORMATION_TRANSFER" && opts && typeof opts === "object" && !Array.isArray(opts)) {
    const table = opts as { headers?: unknown[]; rows?: unknown[][] };
    return {
      headers: Array.isArray(table.headers)
        ? table.headers.map((h) => stripCitations(String(h ?? "")))
        : [],
      rows: Array.isArray(table.rows)
        ? table.rows.map((row) =>
            Array.isArray(row)
              ? row.map((cell) => stripCitations(String(cell ?? "")))
              : []
          )
        : [],
    };
  }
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

function parseJsonSafe(raw: string, filePath: string): RawUnseenItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.items) ? parsed.items : [];
  } catch (err) {
    throw new Error(`Invalid JSON in ${filePath}: ${(err as Error).message}`);
  }
}

async function resolveUnseenQuestionTypeId(): Promise<string> {
  let qt = await prisma.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Unseen Comprehension", mode: "insensitive" } },
        { nameEn: { equals: "Unseen Passage", mode: "insensitive" } },
        { label: { contains: "UNSEEN_COMPREHENSION", mode: "insensitive" } },
        { nameBn: { contains: "আনসিন" } },
      ],
      isActive: true,
    },
    select: { id: true },
  });

  if (!qt) {
    qt = await prisma.questionType.create({
      data: {
        nameEn: "Unseen Comprehension",
        nameBn: "আনসিন কম্প্রিহেনশন",
        label: "UNSEEN_COMPREHENSION",
        mark: 15,
        position: 31,
        descriptionEn: "Unseen Passage (Information Transfer & Summary / True-False)",
        descriptionBn: "আনসিন প্যাসেজ (ইনফরমেশন ট্রান্সফার ও সারাংশ)",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    });
  }

  return qt.id;
}

async function main() {
  const inputPathArg = process.argv[2] || "scratch/raw-data/test-unseen.json";
  const subjectIdArg = process.argv[3] || DEFAULT_SUBJECT_ID;
  const filePath = resolve(WORKSPACE_ROOT, inputPathArg);

  if (!existsSync(filePath)) {
    throw new Error(`Input file not found: ${filePath}`);
  }

  const rawText = readFileSync(filePath, "utf8");
  const items = parseJsonSafe(rawText, filePath);

  if (items.length === 0) {
    console.log("No unseen items found in JSON.");
    return;
  }

  const targetSubject = await prisma.academicSubject.findUnique({
    where: { id: subjectIdArg },
    include: {
      classSubjects: { include: { academicClass: { select: { nameEn: true } } } },
    },
  });

  if (!targetSubject) {
    throw new Error(`Target subject not found: ${subjectIdArg}`);
  }

  const questionTypeId = await resolveUnseenQuestionTypeId();
  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");

  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      UnseenComprehension + UnseenComprehensionQuestion`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`SOURCE / SESSION:  ${DEFAULT_SOURCE} / ${DEFAULT_SESSION}`);
  console.log(`UNSEENS IN FILE:   ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.unseenComprehension.findMany({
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
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const rawSource = raw.source ? stripCitations(raw.source) : "";
    const source = !rawSource || rawSource === "সহায়ক সংকলন" ? DEFAULT_SOURCE : rawSource;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;

    if (!passage) {
      console.warn(`[Item ${i + 1}] Skipping item with empty passage.`);
      continue;
    }

    const subQuestions = (raw.questions || []).map((q, idx) => {
      const qType = (q.type || "INFORMATION_TRANSFER").toUpperCase();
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
        options: cleanOptions(q.options, qType) as any,
        answer: q.answer ? stripCitations(String(q.answer)) : null,
        answers: Array.isArray(q.answers)
          ? q.answers.map((a) => stripCitations(String(a))).filter(Boolean)
          : [],
        explanation: q.explanation ? stripCitations(String(q.explanation)) : null,
        marks: q.marks ?? 1.0,
      };
    });

    totalSubQuestions += subQuestions.length;

    const existing = existingMap.get(passage);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.$transaction(async (tx) => {
        await tx.unseenComprehensionQuestion.deleteMany({
          where: { unseenComprehensionId: existing.id },
        });
        await tx.unseenComprehension.update({
          where: { id: existing.id },
          data: {
            title,
            instruction,
            reference: mergedRefs,
            source: existing.source || source,
            session: existing.session || session,
            difficulty,
            totalMarks: raw.totalMarks ?? existing.totalMarks,
            questionTypeId,
            questions: {
              create: subQuestions,
            },
          },
        });
      });
      updatedCount++;
    } else {
      const created = await prisma.unseenComprehension.create({
        data: {
          title,
          instruction,
          passage,
          reference,
          source,
          session,
          difficulty,
          popularityCount,
          totalMarks: raw.totalMarks ?? null,
          subjectId: targetSubject.id,
          academicChapterId: null,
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

  const allInDb = await prisma.unseenComprehension.findMany({
    where: { subjectId: targetSubject.id },
    include: {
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
  console.log(`📊 Total UnseenComprehensions now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeCount}\n`);

  for (const u of allInDb) {
    const typeBreakdown: Record<string, number> = {};
    for (const q of u.questions) {
      typeBreakdown[q.type] = (typeBreakdown[q.type] || 0) + 1;
    }
    console.log(
      `- "${u.title || "(no title)"}" | Qs: ${u.questions.length} ${JSON.stringify(typeBreakdown)} | Refs: ${JSON.stringify(u.reference)}`
    );
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding UnseenComprehension:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
