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

const SUBJECT_ID = "cmxhfh3an0000rktoakllcu1o"; // Home Science (Class Nine, Ten)

const CHAPTERS_INPUT = [
  {
    nameBn: "গৃহ ব্যবস্থাপনা",
    nameEn: "Home Management",
  },
  {
    nameBn: "গৃহ ব্যবস্থাপক",
    nameEn: "Home Manager",
  },
  {
    nameBn: "গৃহসম্পদ",
    nameEn: "Home Resources",
  },
  {
    nameBn: "গৃহসম্পদের ব্যবস্থাপনা",
    nameEn: "Management of Home Resources",
  },
  {
    nameBn: "গৃহের অভ্যন্তরীণ সজ্জা",
    nameEn: "Interior Decoration of Home",
  },
  {
    nameBn: "শিশুর বর্ধন ও বিকাশ",
    nameEn: "Growth and Development of Child",
  },
  {
    nameBn: "শিশুর বিকাশ ও পারিবারিক পরিবেশ",
    nameEn: "Child Development and Family Environment",
  },
  {
    nameBn: "কৈশোরের মনোসামাজিক সমস্যা-প্রতিকার ও প্রতিরোধ",
    nameEn: "Psychosocial Problems of Adolescence - Remedy and Prevention",
  },
  {
    nameBn: "প্রতিবন্ধী শিশু",
    nameEn: "Child with Disability",
  },
  {
    nameBn: "খাদ্যের কাজ ও উপাদান",
    nameEn: "Functions and Nutrients of Food",
  },
  {
    nameBn: "খাদ্যের পরিপাক ও খাদ্য পরিকল্পনা",
    nameEn: "Digestion of Food and Meal Planning",
  },
  {
    nameBn: "নিয়মতান্ত্রিক জীবনযাপন ও খাদ্য ব্যবস্থাপনা",
    nameEn: "Disciplined Lifestyle and Food Management",
  },
  {
    nameBn: "খাদ্য প্রস্তুত ও পরিবেশন",
    nameEn: "Food Preparation and Serving",
  },
  {
    nameBn: "বয়ন তন্তু",
    nameEn: "Textile Fiber",
  },
  {
    nameBn: "পোশাকের শিল্প উপাদান ও শিল্পনীতি",
    nameEn: "Art Elements and Art Principles of Dress",
  },
  {
    nameBn: "বস্ত্র ছাপা ও রংকরণ",
    nameEn: "Fabric Printing and Dyeing",
  },
  {
    nameBn: "ড্রাফটিং",
    nameEn: "Drafting",
  },
  {
    nameBn: "পোশাকের যত্ন ও পারিপাট্য",
    nameEn: "Care and Tidiness of Dress",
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
