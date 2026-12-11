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

const SUBJECT_ID = "cmxh849zn0000iwtoaykq19l1"; // Agricultural Education (Class Nine, Ten)

const CHAPTERS_INPUT = [
  {
    nameBn: "কৃষি প্রযুক্তি",
    nameEn: "Agricultural Technology",
  },
  {
    nameBn: "কৃষি উপকরণ",
    nameEn: "Agricultural Materials",
  },
  {
    nameBn: "কৃষি ও জলবায়ু",
    nameEn: "Agriculture and Climate",
  },
  {
    nameBn: "কৃষিজ উৎপাদন",
    nameEn: "Agricultural Production",
  },
  {
    nameBn: "বনায়ন",
    nameEn: "Afforestation",
  },
  {
    nameBn: "কৃষি সমবায়",
    nameEn: "Agricultural Cooperative",
  },
  {
    nameBn: "পারিবারিক খামার",
    nameEn: "Family Farm",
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
  console.log(`📚 Total Chapters in "${subject.nameBn}": ${allChapters.length}\n`);
  for (const ch of allChapters) {
    console.log(`  [${ch.position}] ${ch.nameBn} (${ch.nameEn}) — ${ch.id}`);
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
