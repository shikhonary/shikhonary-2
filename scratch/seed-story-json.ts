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

interface RawStoryItem {
  title?: string | null;
  preview?: string;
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

function dedupKey(preview: string): string {
  return preview.toLowerCase().replace(/\s+/g, " ").trim();
}

async function resolveStoryQuestionTypeId(): Promise<string> {
  let qt = await prisma.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Story", mode: "insensitive" } },
        { nameEn: { equals: "Completing Story", mode: "insensitive" } },
        { nameEn: { equals: "Completing a Story", mode: "insensitive" } },
        { nameEn: { equals: "STORY", mode: "insensitive" } },
        { nameBn: { equals: "গল্প (Completing Story)" } },
      ],
    },
    select: { id: true },
  });

  if (!qt) {
    qt = await prisma.questionType.create({
      data: {
        nameEn: "Story",
        nameBn: "গল্প (Completing Story)",
        label: "Read the beginning of a story. Add at least ten new sentences to complete the story:",
        mark: 10,
        position: 34,
        descriptionEn: "Completing Story Writing",
        descriptionBn: "অসম্পূর্ণ গল্প পূর্ণকরণ",
        creditCost: 1,
        isActive: true,
      },
      select: { id: true },
    });
  }

  return qt.id;
}

async function main() {
  const argPath = process.argv[2] || "scratch/raw-data/test-story.json";
  const targetSubjectId = process.argv[3] || DEFAULT_SUBJECT_ID;
  const filePath = resolve(WORKSPACE_ROOT, argPath);

  if (!existsSync(filePath)) {
    console.error(`\x1b[31m✖ File not found: ${filePath}\x1b[0m`);
    process.exit(1);
  }

  const parsed = JSON.parse(readFileSync(filePath, "utf-8"));
  const items: RawStoryItem[] = Array.isArray(parsed)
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
    },
  });

  if (!targetSubject) {
    console.error(`\x1b[31m✖ AcademicSubject "${targetSubjectId}" not found.\x1b[0m`);
    process.exit(1);
  }

  const questionTypeId = await resolveStoryQuestionTypeId();
  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");

  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      Story`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`SOURCE / SESSION:  ${DEFAULT_SOURCE} / ${DEFAULT_SESSION}`);
  console.log(`ITEMS IN FILE:     ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.story.findMany({
    where: { subjectId: targetSubject.id },
  });
  const existingMap = new Map(existingRows.map((row) => [dedupKey(row.preview), row]));

  let insertedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const title = raw.title ? stripLeadingIndicator(stripCitations(raw.title)) : null;
    const preview = raw.preview ? stripLeadingIndicator(stripCitations(raw.preview)) : "";
    if (!preview) {
      console.warn(`[Item ${i + 1}] Skipping item with empty preview.`);
      continue;
    }

    const reference = normalizeReferences(raw.reference);
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const rawSource = raw.source ? stripCitations(raw.source) : "";
    const source = !rawSource || rawSource === "সহায়ক সংকলন" ? DEFAULT_SOURCE : rawSource;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;

    const key = dedupKey(preview);
    const existing = existingMap.get(key);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.story.update({
        where: { id: existing.id },
        data: {
          title: title ?? existing.title,
          preview,
          reference: mergedRefs,
          source: existing.source || source,
          session: existing.session || session,
          difficulty,
          questionTypeId,
        },
      });
      updatedCount++;
    } else {
      const created = await prisma.story.create({
        data: {
          title,
          preview,
          reference,
          source,
          session,
          difficulty,
          popularityCount,
          subjectId: targetSubject.id,
          academicChapterId: null,
          questionTypeId,
          isGlobal: true,
          isActive: true,
        },
      });
      existingMap.set(key, created);
      insertedCount++;
    }
  }

  const allInDb = await prisma.story.findMany({
    where: { subjectId: targetSubject.id },
    orderBy: { createdAt: "asc" },
  });

  const invalidRefsCount = allInDb.filter((r) =>
    r.reference.some((ref) => /\[?cite:/i.test(ref) || isQuestionNoReference(ref))
  ).length;
  const citeCount = allInDb.filter(
    (r) => /\[?cite:/i.test(r.preview) || (r.title && /\[?cite:/i.test(r.title))
  ).length;

  console.log(`✅ Seed Finished: ${insertedCount} newly inserted, ${updatedCount} updated.`);
  console.log(`📊 Total Stories now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeCount}\n`);

  console.log("Samples:");
  for (const s of allInDb.slice(0, 5)) {
    console.log(`- "${s.title || "(no title)"}" | Refs: ${JSON.stringify(s.reference)}`);
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding Story:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
