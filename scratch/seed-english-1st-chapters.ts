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

const SUBJECT_ID = "cmxii31qg0000tktomq6jitsc"; // English 1st Paper (Class Nine, Ten)

const CHAPTERS_INPUT = [
  {
    nameBn: "Unit 1: Sense of Self",
    nameEn: "Unit 1: Sense of Self",
  },
  {
    nameBn: "Unit 2: Climate Change",
    nameEn: "Unit 2: Climate Change",
  },
  {
    nameBn: "Unit 3: Pastimes",
    nameEn: "Unit 3: Pastimes",
  },
  {
    nameBn: "Unit 4: Events and Festivals",
    nameEn: "Unit 4: Events and Festivals",
  },
  {
    nameBn: "Unit 5: Problems Around Us",
    nameEn: "Unit 5: Problems Around Us",
  },
  {
    nameBn: "Unit 6: Our Neighbours",
    nameEn: "Unit 6: Our Neighbours",
  },
  {
    nameBn: "Unit 7: People Who Stand Out",
    nameEn: "Unit 7: People Who Stand Out",
  },
  {
    nameBn: "Unit 8: World Heritage",
    nameEn: "Unit 8: World Heritage",
  },
  {
    nameBn: "Unit 9: Unconventional Jobs",
    nameEn: "Unit 9: Unconventional Jobs",
  },
  {
    nameBn: "Unit 10: Dreams",
    nameEn: "Unit 10: Dreams",
  },
  {
    nameBn: "Unit 11: Reading from English Literature",
    nameEn: "Unit 11: Reading from English Literature",
  },
  {
    nameBn: "Unit 12: Roots",
    nameEn: "Unit 12: Roots",
  },
  {
    nameBn: "Unit 13: Loneliness",
    nameEn: "Unit 13: Loneliness",
  },
  {
    nameBn: "Unit 14: Renewable Energy",
    nameEn: "Unit 14: Renewable Energy",
  },
  {
    nameBn: "Unit 15: Media and Modes of E-communication",
    nameEn: "Unit 15: Media and Modes of E-communication",
  },
  {
    nameBn: "Unit 16: Graffiti",
    nameEn: "Unit 16: Graffiti",
  },
];

async function main() {
  const subject = await prisma.academicSubject.findUnique({
    where: { id: SUBJECT_ID },
    include: {
      classSubjects: { include: { academicClass: true } },
    },
  });

  if (!subject) {
    console.error(`\x1b[31m✖ Subject ${SUBJECT_ID} not found!\x1b[0m`);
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
    console.log(`  [${ch.position}] ${ch.nameEn} — ${ch.id}`);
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
