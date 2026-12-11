import { resolve } from "node:path";
import { config } from "dotenv";

const WORKSPACE_ROOT = process.cwd().includes("packages") || process.cwd().includes("apps")
  ? resolve(process.cwd(), "../..")
  : process.cwd();

config({ path: resolve(WORKSPACE_ROOT, ".env") });
config({ path: resolve(WORKSPACE_ROOT, "packages/db/.env") });

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../packages/db/generated/main/client.ts";

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Database connection string missing!");
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const CHAPTERS_INPUT = [
  {
    nameBn: "বাস্তব সংখ্যা",
    nameEn: "Real Numbers",
  },
  {
    nameBn: "সেট ও ফাংশন",
    nameEn: "Sets and Functions",
  },
  {
    nameBn: "বীজগাণিতিক রাশি",
    nameEn: "Algebraic Expressions",
  },
  {
    nameBn: "সূচক ও লগারিদম",
    nameEn: "Exponents and Logarithms",
  },
  {
    nameBn: "এক চলকবিশিষ্ট সমীকরণ",
    nameEn: "Equations in One Variable",
  },
  {
    nameBn: "রেখা, কোণ ও ত্রিভুজ",
    nameEn: "Lines, Angles and Triangles",
  },
  {
    nameBn: "ব্যাবহারিক জ্যামিতি",
    nameEn: "Practical Geometry",
  },
  {
    nameBn: "বৃত্ত",
    nameEn: "Circle",
  },
  {
    nameBn: "ত্রিকোণমিতিক অনুপাত",
    nameEn: "Trigonometric Ratio",
  },
  {
    nameBn: "দূরত্ব ও উচ্চতা",
    nameEn: "Distance and Elevation",
  },
  {
    nameBn: "বীজগাণিতিক অনুপাত ও সমানুপাত",
    nameEn: "Algebraic Ratio and Proportion",
  },
  {
    nameBn: "দুই চলকবিশিষ্ট সরল সহসমীকরণ",
    nameEn: "Simple Simultaneous Equations in Two Variables",
  },
  {
    nameBn: "সসীম ধারা",
    nameEn: "Finite Series",
  },
  {
    nameBn: "অনুপাত, সদৃশতা ও প্রতিসমতা",
    nameEn: "Ratio, Similarity and Symmetry",
  },
  {
    nameBn: "ক্ষেত্রফল সম্পর্কিত উপপাদ্য ও সম্পাদ্য",
    nameEn: "Theorems and Constructions Related to Area",
  },
  {
    nameBn: "পরিমিতি",
    nameEn: "Mensuration",
  },
  {
    nameBn: "পরিসংখ্যান",
    nameEn: "Statistics",
  },
];

async function main() {
  console.log("Searching for Mathematics subject in DB...");

  const subjects = await prisma.academicSubject.findMany({
    where: {
      OR: [
        { nameEn: { contains: "Math", mode: "insensitive" } },
        { nameBn: { contains: "গণিত" } },
      ],
    },
    include: {
      classSubjects: {
        include: { academicClass: true },
      },
      chapters: {
        orderBy: { position: "asc" },
      },
    },
  });

  console.log(`Found ${subjects.length} subject(s) matching criteria:`);
  for (const s of subjects) {
    const classNames = s.classSubjects
      .map((cs) => `${cs.academicClass.nameBn} (${cs.academicClass.nameEn})`)
      .join(", ");
    console.log(`- ID: ${s.id} | ${s.nameBn} / ${s.nameEn} | Classes: [${classNames}] | Existing chapters: ${s.chapters.length}`);
  }

  const class910Subjects = subjects.filter((s) =>
    s.classSubjects.some((cs) =>
      ["Nine", "Ten", "৯ম", "১০ম", "নবম", "দশম"].some(
        (cls) => cs.academicClass.nameEn?.includes(cls) || cs.academicClass.nameBn?.includes(cls)
      )
    )
  );

  const targetSubject =
    class910Subjects.find(
      (s) =>
        !s.nameEn?.toLowerCase().includes("higher") &&
        !s.nameBn?.includes("উচ্চতর")
    ) ||
    class910Subjects[0] ||
    subjects[0];

  if (!targetSubject) {
    throw new Error("No Mathematics subject found in DB!");
  }

  console.log(`\n🎯 Selected Target Subject: "${targetSubject.nameBn}" / "${targetSubject.nameEn}" (${targetSubject.id})`);

  let academicYear = await prisma.academicYear.findFirst({
    where: { isActive: true },
  });
  if (!academicYear) {
    academicYear = await prisma.academicYear.findFirst();
  }
  const academicYearId = academicYear?.id || null;
  console.log(`Using Academic Year: ${academicYear?.year || "Default"} (${academicYearId})\n`);

  const results = [];

  for (let index = 0; index < CHAPTERS_INPUT.length; index++) {
    const item = CHAPTERS_INPUT[index]!;

    const existing = await prisma.academicChapter.findFirst({
      where: {
        subjectId: targetSubject.id,
        OR: [
          { nameBn: item.nameBn },
          { nameEn: item.nameEn },
          { position: index },
        ],
      },
    });

    if (existing) {
      const updated = await prisma.academicChapter.update({
        where: { id: existing.id },
        data: {
          nameBn: item.nameBn,
          nameEn: item.nameEn,
          position: index,
          isActive: true,
          academicYearId: academicYearId || existing.academicYearId,
        },
      });
      console.log(`[Update] Pos ${index}: "${updated.nameBn}" | "${updated.nameEn}" (${updated.id})`);
      results.push(updated);
    } else {
      const created = await prisma.academicChapter.create({
        data: {
          nameBn: item.nameBn,
          nameEn: item.nameEn,
          position: index,
          subjectId: targetSubject.id,
          academicYearId: academicYearId,
          isActive: true,
        },
      });
      console.log(`[Create] Pos ${index}: "${created.nameBn}" | "${created.nameEn}" (${created.id})`);
      results.push(created);
    }
  }

  console.log(`\n======================================================`);
  console.log(`✅ Mathematics Chapter Seeding Complete!`);
  console.log(`Total Chapters Seeded: ${results.length}`);
  console.log(`======================================================\n`);

  const finalChapters = await prisma.academicChapter.findMany({
    where: { subjectId: targetSubject.id },
    orderBy: { position: "asc" },
  });

  console.log("Current Chapters in Database for " + targetSubject.nameBn + ":");
  for (const ch of finalChapters) {
    console.log(`- Pos ${ch.position}: ${ch.nameBn} | ${ch.nameEn} (ID: ${ch.id})`);
  }
}

main()
  .catch((err) => {
    console.error("❌ Seeding Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
