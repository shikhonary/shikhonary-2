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
    nameBn: "ইতিহাস পরিচিতি",
    nameEn: "Introduction to History",
  },
  {
    nameBn: "বিশ্বসভ্যতা",
    nameEn: "World Civilization",
  },
  {
    nameBn: "প্রাচীন বাংলার জনপদ",
    nameEn: "Janapadas of Ancient Bengal",
  },
  {
    nameBn: "প্রাচীন বাংলার রাজনৈতিক ইতিহাস (খ্রিষ্টপূর্বাব্দ ৩২৬-১২০৪ খ্রিষ্টাব্দ)",
    nameEn: "Political History of Ancient Bengal (326 BC - 1204 AD)",
  },
  {
    nameBn: "প্রাচীন বাংলার সামাজিক, অর্থনৈতিক ও সাংস্কৃতিক ইতিহাস",
    nameEn: "Social, Economic and Cultural History of Ancient Bengal",
  },
  {
    nameBn: "মধ্যযুগের বাংলার রাজনৈতিক ইতিহাস (১২০৪-১৭৫৭ খ্রিষ্টাব্দ)",
    nameEn: "Political History of Medieval Bengal (1204 - 1757 AD)",
  },
  {
    nameBn: "মধ্যযুগের বাংলার সামাজিক, অর্থনৈতিক ও সাংস্কৃতিক ইতিহাস",
    nameEn: "Social, Economic and Cultural History of Medieval Bengal",
  },
  {
    nameBn: "বাংলায় ইংরেজ শাসনের সূচনাপর্ব",
    nameEn: "Beginning of British Rule in Bengal",
  },
  {
    nameBn: "ইংরেজ শাসন আমলে বাংলায় প্রতিরোধ, নবজাগরণ ও সংস্কার আন্দোলন",
    nameEn: "Resistance, Renaissance and Reform Movement in Bengal during British Rule",
  },
  {
    nameBn: "ইংরেজ শাসন আমলে বাংলার স্বাধিকার আন্দোলন",
    nameEn: "Movement for Self-Determination in Bengal during British Rule",
  },
  {
    nameBn: "ভাষা আন্দোলন ও পরবর্তী রাজনৈতিক ঘটনাপ্রবাহ",
    nameEn: "Language Movement and Subsequent Political Developments",
  },
  {
    nameBn: "সামরিক শাসন ও স্বাধিকার আন্দোলন (১৯৫৮-১৯৬৯ খ্রিষ্টাব্দ)",
    nameEn: "Military Rule and Movement for Self-Determination (1958 - 1969 AD)",
  },
  {
    nameBn: "বাংলাদেশের মুক্তিযুদ্ধ ও গণআন্দোলন",
    nameEn: "Liberation War and Mass Uprising of Bangladesh",
  },
];

async function main() {
  console.log("Searching for History of Bangladesh and World Civilization subject in DB...");

  const subjects = await prisma.academicSubject.findMany({
    where: {
      OR: [
        { nameEn: { contains: "History", mode: "insensitive" } },
        { nameBn: { contains: "ইতিহাস" } },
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

  // Filter for Class 9/10 and History of Bangladesh and World Civilization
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
        s.nameEn?.toLowerCase().includes("world civilization") ||
        s.nameBn?.includes("বিশ্বসভ্যতা")
    ) ||
    class910Subjects.find(
      (s) =>
        s.nameEn?.toLowerCase().includes("history of bangladesh") ||
        s.nameBn?.includes("বাংলাদেশের ইতিহাস")
    ) ||
    class910Subjects[0] ||
    subjects[0];

  if (!targetSubject) {
    throw new Error("No History of Bangladesh and World Civilization subject found in DB!");
  }

  console.log(`\n🎯 Selected Target Subject: "${targetSubject.nameBn}" / "${targetSubject.nameEn}" (${targetSubject.id})`);

  // Find active academic year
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
  console.log(`✅ History of Bangladesh and World Civilization Chapter Seeding Complete!`);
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
