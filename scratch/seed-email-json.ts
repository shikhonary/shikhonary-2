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
const DEFAULT_SUBJECT_ID = "cmxef9e5k0000mstomwn6ygpo"; // English 2nd Paper (Class Nine-Ten)

interface RawEmailItem {
  title?: string;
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

function parseJsonSafe(raw: string, filePath: string): RawEmailItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.emails) ? parsed.emails : Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    console.warn("⚠ JSON parse failed, repairing trailing commas/quotes...");
    const repaired = raw
      .replace(/,\s*([\]}])/g, "$1")
      .split(/\r?\n/)
      .map((line) => {
        const m = line.match(/^(\s*"(?:title|[^"]+)"\s*:\s*")(.*)(",?\s*)$/);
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
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.emails) ? parsed.emails : Array.isArray(parsed.items) ? parsed.items : [];
  }
}

async function resolveEmailQuestionType() {
  let qt = await prisma.questionType.findFirst({
    where: {
      OR: [
        { nameEn: { equals: "Email", mode: "insensitive" } },
        { nameEn: { equals: "E-mail", mode: "insensitive" } },
        { nameEn: { equals: "Email Writing", mode: "insensitive" } },
        { label: { equals: "Email", mode: "insensitive" } },
        { label: { equals: "E-mail", mode: "insensitive" } },
        { nameBn: { contains: "ইমেইল" } },
        { nameBn: { contains: "ই-মেইল" } },
      ],
    },
  });

  if (!qt) {
    qt = await prisma.questionType.create({
      data: {
        nameEn: "Email",
        nameBn: "ই-মেইল (Email)",
        label: "Email",
        mark: 10,
        position: 30,
        descriptionEn: "Email Writing",
        descriptionBn: "ই-মেইল লিখন",
        creditCost: 1,
        isActive: true,
      },
    });
    console.log(`ℹ Created QuestionType: ${qt.nameEn} (${qt.id})`);
  }

  return qt;
}

async function main() {
  const argPath = process.argv[2] || "scratch/raw-data/test-email.json";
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
      classSubjects: {
        include: { academicClass: true },
      },
    },
  });

  if (!targetSubject) {
    console.error(`\x1b[31m✖ AcademicSubject "${DEFAULT_SUBJECT_ID}" not found.\x1b[0m`);
    process.exit(1);
  }

  const questionType = await resolveEmailQuestionType();

  const classNames = targetSubject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ");
  console.log("======================================================");
  console.log(`FILE:              ${filePath}`);
  console.log(`TARGET MODEL:      Email`);
  console.log(`TARGET SUBJECT:    ${targetSubject.nameEn} (${targetSubject.id}) [Class: ${classNames}]`);
  console.log(`QUESTION TYPE:     ${questionType.nameEn} (${questionType.id})`);
  console.log(`SOURCE / SESSION:  ${DEFAULT_SOURCE} / ${DEFAULT_SESSION}`);
  console.log(`ITEMS IN FILE:     ${items.length}`);
  console.log("======================================================\n");

  const existingRows = await prisma.email.findMany({
    where: { subjectId: targetSubject.id },
  });
  const existingMap = new Map(existingRows.map((row) => [row.title.trim(), row]));

  let insertedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i]!;
    const title = raw.title ? stripCitations(raw.title) : "";
    const reference = normalizeReferences(raw.reference);
    const difficulty = (raw.difficulty || "MEDIUM").toUpperCase();
    const source = raw.source ? stripCitations(raw.source) : DEFAULT_SOURCE;
    const session = raw.session || DEFAULT_SESSION;
    const popularityCount = raw.popularityCount ?? 0;

    if (!title) {
      console.warn(`[Item ${i + 1}] Skipping item with empty title.`);
      continue;
    }

    const existing = existingMap.get(title);

    if (existing) {
      const mergedRefs = Array.from(new Set([...existing.reference, ...reference]));
      await prisma.email.update({
        where: { id: existing.id },
        data: {
          reference: mergedRefs,
          source: existing.source || source,
          session: existing.session || session,
          difficulty,
        },
      });
      updatedCount++;
    } else {
      const created = await prisma.email.create({
        data: {
          title,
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
      existingMap.set(title, created);
      insertedCount++;
    }
  }

  const allInDb = await prisma.email.findMany({
    where: { subjectId: targetSubject.id },
    orderBy: { createdAt: "asc" },
  });

  const invalidRefsCount = allInDb.filter((r) =>
    r.reference.some((ref) => /\[?cite:/i.test(ref) || isQuestionNoReference(ref))
  ).length;

  const citeInTitleCount = allInDb.filter((r) => /\[?cite:/i.test(r.title)).length;

  console.log(`✅ Seed Finished: ${insertedCount} newly inserted, ${updatedCount} updated.`);
  console.log(`📊 Total Emails now in "${targetSubject.nameEn}": ${allInDb.length}`);
  console.log(`🔍 Invalid References: ${invalidRefsCount} | Remaining Citations: ${citeInTitleCount}\n`);
  console.log("Samples:");
  for (const sample of allInDb.slice(0, 3)) {
    console.log(
      `- [${sample.difficulty}] Source: ${sample.source} | Session: ${sample.session} | Refs: ${JSON.stringify(sample.reference)} | Title: ${sample.title.slice(0, 65)}...`
    );
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding Email:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
