import { resolve } from "node:path";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../packages/db/generated/main/client.js";

const WORKSPACE_ROOT = resolve(import.meta.dirname, "..");
config({ path: resolve(WORKSPACE_ROOT, ".env") });
config({ path: resolve(WORKSPACE_ROOT, "packages/db/.env") });
config();

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("\x1b[31m✖ Database connection string missing!\x1b[0m");
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const CHAPTERS_INPUT = [
  { nameBn: "সেট ও ফাংশন", nameEn: "Sets and Functions" },
  { nameBn: "বীজগাণিতিক রাশি", nameEn: "Algebraic Expressions" },
  { nameBn: "জ্যামিতি", nameEn: "Geometry" },
  { nameBn: "জ্যামিতিক অঙ্কন", nameEn: "Geometrical Constructions" },
  { nameBn: "সমীকরণ", nameEn: "Equations" },
  { nameBn: "অসমতা", nameEn: "Inequalities" },
  { nameBn: "অসীম ধারা", nameEn: "Infinite Series" },
  { nameBn: "ত্রিকোণমিতি", nameEn: "Trigonometry" },
  { nameBn: "সূচকীয় ও লগারিদমীয় ফাংশন", nameEn: "Exponential and Logarithmic Functions" },
  { nameBn: "দ্বিপদী বিস্তৃতি", nameEn: "Binomial Expansion" },
  { nameBn: "স্থানাঙ্ক জ্যামিতি", nameEn: "Coordinate Geometry" },
  { nameBn: "সমতলীয় ভেক্টর", nameEn: "Planar Vectors" },
  { nameBn: "ঘন জ্যামিতি", nameEn: "Solid Geometry" },
  { nameBn: "সম্ভাবনা", nameEn: "Probability" },
];

async function main() {
  const candidates = await prisma.academicSubject.findMany({
    where: {
      OR: [
        { nameEn: { contains: "Higher Math", mode: "insensitive" } },
        { nameBn: { contains: "উচ্চতর গণিত" } },
      ],
    },
    include: {
      classSubjects: { include: { academicClass: true } },
    },
  });

  const subject =
    candidates.find((s) =>
      s.classSubjects.some((cs) =>
        /nine|ten|9|10/i.test(cs.academicClass.nameEn)
      )
    ) || candidates[0];

  if (!subject) {
    console.error("\x1b[31m✖ Higher Mathematics subject not found!\x1b[0m");
    process.exit(1);
  }

  console.log(`Target Subject: ${subject.nameBn} / ${subject.nameEn} (${subject.id})`);
  console.log(`Classes: ${subject.classSubjects.map((cs) => cs.academicClass.nameEn).join(", ")}\n`);

  let created = 0;
  let updated = 0;

  for (let i = 0; i < CHAPTERS_INPUT.length; i++) {
    const ch = CHAPTERS_INPUT[i]!;
    const existing = await prisma.academicChapter.findFirst({
      where: {
        subjectId: subject.id,
        OR: [{ nameBn: ch.nameBn }, { nameEn: ch.nameEn }],
      },
    });

    if (existing) {
      await prisma.academicChapter.update({
        where: { id: existing.id },
        data: {
          nameBn: ch.nameBn,
          nameEn: ch.nameEn,
          position: i,
          isActive: true,
        },
      });
      updated++;
    } else {
      await prisma.academicChapter.create({
        data: {
          nameBn: ch.nameBn,
          nameEn: ch.nameEn,
          position: i,
          subjectId: subject.id,
          isActive: true,
        },
      });
      created++;
    }
  }

  const allChapters = await prisma.academicChapter.findMany({
    where: { subjectId: subject.id },
    orderBy: { position: "asc" },
  });

  console.log(`✅ Seed Finished: ${created} created, ${updated} updated.`);
  console.log(`📚 Total Chapters in "${subject.nameEn}": ${allChapters.length}\n`);
  for (const ch of allChapters) {
    console.log(`  [${ch.position}] ${ch.nameBn} / ${ch.nameEn} — ${ch.id}`);
  }
}

main()
  .catch((err) => {
    console.error("\x1b[31m✖ Error seeding chapters:\x1b[0m", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
