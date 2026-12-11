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

interface RawLiteratureItem {
  question?: string;
  answer?: string | null;
  category?: string;
  unit?: string | null;
  reference?: string[];
  source?: string | null;
  session?: string | null;
  difficulty?: string;
  popularityCount?: number;
}

function stripCitations(text: string): string {
  return text
    .replace(/\[cite:\s*[^\]]*\]/gi, "")
    .replace(/\[?\bcite:\s*\d+\b\]?/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function stripLeadingIndicator(text: string): string {
  return text
    .replace(/^(?:\([a-z0-9]+\)|[a-z]\.|[0-9]+\.|[ivxlcdm]+\.)\s+/i, "")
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

function matchChapterId(
  unitText: string | null | undefined,
  chapters: Array<{ id: string; nameEn: string; position: number }>
): string | null {
  if (!unitText) return null;
  const m = unitText.match(/\bUnit[-\s—]*(\d+)\b/i);
  if (!m) return null;
  const unitNum = Number(m[1]);
  const byName = chapters.find((ch) =>
    new RegExp(`^Unit\\s+${unitNum}\\b`, "i").test(ch.nameEn)
  );
  if (byName) return byName.id;
  const byPos = chapters.find((ch) => ch.position === unitNum - 1);
  return byPos ? byPos.id : null;
}

async function resolveLiteratureQuestionTypeId(): Promise<string> {
  let qt = await prisma.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Literature Question", mode: "insensitive" } },
        { nameEn: { equals: "Literature Questions", mode: "insensitive" } },
        { nameEn: { equals: "LITERATURE_QUESTION", mode: "insensitive" } },
        { label: { contains: "literature", mode: "insensitive" } },
        { nameBn: { contains: "সাহিত্য প্রশ্ন" } },
      ],
    },
    select: { id: true },
  });

  if (!qt) {
    qt = await prisma.questionType.create({
      data: {
        nameEn: "Literature Question",
        nameBn: "সাহিত্য প্রশ্ন (Poem & Story)",
        label: "Answer the following questions from the poems/stories of your textbook:",
        mark: 10,
        position: 32,
        descriptionEn: "Poem & Story Questions (English 1st Paper Literature)",
        descriptionBn: "কবিতা ও গল্পভিত্তিক প্রশ্ন",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    });
  }

  return qt.id;
}

async function main() {
  const argPath = process.argv[2] || "scratch/raw-data/test-literature-question.json";
  const targetSubjectId = process.argv[3] || DEFAULT_SUBJECT_ID;
  const filePath = resolve(WORKSPACE_ROOT, argPath);

  if (!existsSync(filePath)) {
    console.error(`\x1b[31m✖ File not found: ${filePath}\x1b[0m`);
    process.exit(1);
  }

  const parsed = JSON.parse(readFileSync(filePath, "utf-8"));
  const items: RawLiteratureItem[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.items)
      ? parsed.items
      : [];

  if (items.length === 0) {
    console.error("\x1b[31m✖ No items found in JSON file.\x1b[0m");
    process.exit(1);
  }

  const targetSubject = await prisma.academicSubject.findUnique({
    where: { id: targetSubjectId },
    include: {
      classSubjects: { include: { academicClass: { select: { nameEn: true } } } },
      chapters: { select: { id: true, nameEn: true, position: true }, orderBy: { position: "asc" } },
    },
  });

  if (!targetSubject) {
    console.error(`\x1b[31m✖ AcademicSubject "${targetSubjectId}" not found.\x1b[0m`);
    process.exit(1);
  }

  const questionTypeId = await resolveLiteratureQuestionTypeId();
  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");

  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      LiteratureQuestion`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`SOURCE / SESSION:  ${DEFAULT_SOURCE} / ${DEFAULT_SESSION}`);
  console.log(`ITEMS IN FILE:     ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.literatureQuestion.findMany({
    where: { subjectId: targetSubject.id },
  });
  const existingMap = new Map(
    existingRows.map((row) => [
      `${row.question.toLowerCase().trim()}||${row.academicChapterId || ""}`,
      row,
    ])
  );

  let insertedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const question = raw.question ? stripLeadingIndicator(stripCitations(raw.question)) : "";
    if (!question) {
      console.warn(`[Item ${i + 1}] Skipping item with empty question.`);
      continue;
    }

    const answer = raw.answer ? stripCitations(String(raw.answer)) : null;
    const category = (raw.category || "POEM").toUpperCase() === "STORY" ? "STORY" : "POEM";
    const academicChapterId = matchChapterId(raw.unit, targetSubject.chapters);
    const reference = normalizeReferences(raw.reference);
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const rawSource = raw.source ? stripCitations(raw.source) : "";
    const source = !rawSource || rawSource === "সহায়ক সংকলন" ? DEFAULT_SOURCE : rawSource;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;

    const key = `${question.toLowerCase().trim()}||${academicChapterId || ""}`;
    const existing = existingMap.get(key);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.literatureQuestion.update({
        where: { id: existing.id },
        data: {
          answer: answer ?? existing.answer,
          category,
          reference: mergedRefs,
          source: existing.source || source,
          session: existing.session || session,
          difficulty,
          academicChapterId: academicChapterId ?? existing.academicChapterId,
          questionTypeId,
        },
      });
      updatedCount++;
    } else {
      const created = await prisma.literatureQuestion.create({
        data: {
          question,
          answer,
          category,
          reference,
          source,
          session,
          difficulty,
          popularityCount,
          subjectId: targetSubject.id,
          academicChapterId,
          questionTypeId,
          isGlobal: true,
          isActive: true,
        },
      });
      existingMap.set(key, created);
      insertedCount++;
    }
  }

  const allInDb = await prisma.literatureQuestion.findMany({
    where: { subjectId: targetSubject.id },
    include: { academicChapter: { select: { nameEn: true } } },
    orderBy: { createdAt: "asc" },
  });

  const invalidRefsCount = allInDb.filter((r) =>
    r.reference.some((ref) => /\[?cite:/i.test(ref) || isQuestionNoReference(ref))
  ).length;
  const citeCount = allInDb.filter((r) => /\[?cite:/i.test(r.question)).length;

  console.log(`✅ Seed Finished: ${insertedCount} newly inserted, ${updatedCount} updated.`);
  console.log(`📊 Total LiteratureQuestions now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeCount}\n`);

  const byChapter = new Map<string, number>();
  for (const r of allInDb) {
    const chName = r.academicChapter?.nameEn || "Unassigned (No Chapter)";
    byChapter.set(chName, (byChapter.get(chName) || 0) + 1);
  }
  console.log("Chapter Breakdown:");
  for (const [ch, count] of byChapter) {
    console.log(`- ${ch}: ${count}`);
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding LiteratureQuestion:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
