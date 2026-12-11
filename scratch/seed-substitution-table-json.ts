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
const DEFAULT_SUBJECT_ID = "cmxef9e5k0000mstomwn6ygpo"; // English 2nd Paper (Class Nine-Ten)

interface RawSubstitutionTableItem {
  columnA?: string[];
  columnB?: string[];
  columnC?: string[];
  answers?: string[];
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
    .replace(/\s{2,}/g, " ")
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
      .replace(/^\[|\]$/g, "")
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

async function main() {
  const argPath = process.argv[2] || "scratch/raw-data/test-substitution-table.json";
  const targetSubjectId = process.argv[3] || DEFAULT_SUBJECT_ID;
  const filePath = resolve(WORKSPACE_ROOT, argPath);

  if (!existsSync(filePath)) {
    console.error(`\x1b[31m✖ File not found: ${filePath}\x1b[0m`);
    process.exit(1);
  }

  const parsed = JSON.parse(readFileSync(filePath, "utf-8"));
  const items: RawSubstitutionTableItem[] = Array.isArray(parsed)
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
      classSubjects: {
        include: { academicClass: true },
      },
    },
  });

  if (!targetSubject) {
    console.error(`\x1b[31m✖ AcademicSubject "${targetSubjectId}" not found.\x1b[0m`);
    process.exit(1);
  }

  const questionType = await prisma.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Substitution Table", mode: "insensitive" } },
        { nameBn: { equals: "Substitution Table", mode: "insensitive" } },
      ],
    },
  });

  if (!questionType) {
    console.error("\x1b[31m✖ QuestionType 'Substitution Table' not found.\x1b[0m");
    process.exit(1);
  }

  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");
  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      SubstitutionTable`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`QUESTION TYPE:     ${questionType.nameEn} (${questionType.id})`);
  console.log(`SOURCE:            ${DEFAULT_SOURCE}`);
  console.log(`ITEMS IN FILE:     ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.substitutionTable.findMany({
    where: { subjectId: targetSubject.id },
  });
  const existingMap = new Map(
    existingRows.map((row) => [JSON.stringify([row.columnA, row.columnB, row.columnC]), row])
  );

  let insertedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const columnA = (raw.columnA || []).map((c) => stripLeadingIndicator(stripCitations(String(c)))).filter(Boolean);
    const columnB = (raw.columnB || []).map((c) => stripLeadingIndicator(stripCitations(String(c)))).filter(Boolean);
    const columnC = (raw.columnC || []).map((c) => stripLeadingIndicator(stripCitations(String(c)))).filter(Boolean);
    const answers = (raw.answers || []).map((a) => stripCitations(String(a))).filter(Boolean);
    const reference = normalizeReferences(raw.reference);
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const rawSource = raw.source ? stripCitations(raw.source) : "";
    const source = !rawSource || rawSource === "সহায়ক সংকলন" ? DEFAULT_SOURCE : rawSource;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;

    if (columnA.length === 0 || columnB.length === 0 || columnC.length === 0) {
      console.warn(`[Item ${i + 1}] Skipping item with empty column(s).`);
      continue;
    }

    const key = JSON.stringify([columnA, columnB, columnC]);
    const existing = existingMap.get(key);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.substitutionTable.update({
        where: { id: existing.id },
        data: {
          answers: answers.length > 0 ? answers : existing.answers,
          reference: mergedRefs,
          source: existing.source || source,
          session: existing.session || session,
          difficulty,
        },
      });
      updatedCount++;
    } else {
      const created = await prisma.substitutionTable.create({
        data: {
          columnA,
          columnB,
          columnC,
          answers,
          reference,
          source,
          session,
          difficulty,
          popularityCount,
          subjectId: targetSubject.id,
          questionTypeId: questionType.id,
          isGlobal: true,
          isActive: true,
        },
      });
      existingMap.set(key, created);
      insertedCount++;
    }
  }

  const allInDb = await prisma.substitutionTable.findMany({
    where: { subjectId: targetSubject.id },
    orderBy: { createdAt: "asc" },
  });

  const invalidRefsCount = allInDb.filter((r) =>
    r.reference.some((ref) => /\[?cite:/i.test(ref) || isQuestionNoReference(ref))
  ).length;

  const citeInColsCount = allInDb.filter(
    (r) =>
      r.columnA.some((c) => /\[?cite:/i.test(c)) ||
      r.columnB.some((c) => /\[?cite:/i.test(c)) ||
      r.columnC.some((c) => /\[?cite:/i.test(c))
  ).length;

  console.log(`✅ Seed Finished: ${insertedCount} newly inserted, ${updatedCount} updated.`);
  console.log(`📊 Total SubstitutionTables now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeInColsCount}\n`);
  console.log("Samples:");
  for (const sample of allInDb.slice(0, 3)) {
    console.log(
      `- [${sample.difficulty}] ColA: ${sample.columnA.length}, ColB: ${sample.columnB.length}, ColC: ${sample.columnC.length} | Source: ${sample.source} | Refs: ${JSON.stringify(sample.reference)}`
    );
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding SubstitutionTable:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
