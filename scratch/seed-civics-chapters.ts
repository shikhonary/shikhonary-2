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
    nameBn: "পৌরনীতি ও নাগরিকতা",
    nameEn: "Civics and Citizenship",
  },
  {
    nameBn: "নাগরিক ও নাগরিকতা",
    nameEn: "Citizen and Citizenship",
  },
  {
    nameBn: "আইন, স্বাধীনতা ও সাম্য",
    nameEn: "Law, Liberty and Equality",
  },
  {
    nameBn: "রাষ্ট্র ও সরকার ব্যবস্থা",
    nameEn: "State and System of Government",
  },
  {
    nameBn: "সংবিধান",
    nameEn: "Constitution",
  },
  {
    nameBn: "বাংলাদেশের সরকার ব্যবস্থা",
    nameEn: "System of Government of Bangladesh",
  },
  {
    nameBn: "গণতন্ত্রে রাজনৈতিক দল ও নির্বাচন ব্যবস্থা",
    nameEn: "Political Parties and Election System in Democracy",
  },
  {
    nameBn: "বাংলাদেশের স্থানীয় সরকার ব্যবস্থা",
    nameEn: "Local Government System of Bangladesh",
  },
  {
    nameBn: "নাগরিক সমস্যা ও আমাদের করণীয়",
    nameEn: "Civic Problems and What We Should Do",
  },
  {
    nameBn: "বাংলাদেশ ও আন্তর্জাতিক সংগঠন",
    nameEn: "Bangladesh and International Organizations",
  },
];

async function main() {
  console.log("Searching for Civics and Citizenship subject in DB...");

  const subjects = await prisma.academicSubject.findMany({
    where: {
      OR: [
        { nameEn: { contains: "Civics", mode: "insensitive" } },
        { nameBn: { contains: "পৌরনীতি" } },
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

  const targetSubject =
    subjects.find((s) =>
      s.classSubjects.some((cs) =>
        ["Nine", "Ten", "৯ম", "১০ম", "নবম", "দশম"].some(
          (cls) => cs.academicClass.nameEn?.includes(cls) || cs.academicClass.nameBn?.includes(cls)
        )
      )
    ) || subjects[0];

  if (!targetSubject) {
    throw new Error("No Civics and Citizenship subject found in DB!");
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
  console.log(`✅ Civics Chapter Seeding Complete!`);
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
