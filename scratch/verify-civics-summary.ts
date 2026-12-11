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
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: connectionString! }) });

async function main() {
  const subjectId = "cmxcut5xg00009oto0plvckj3";
  const chapters = await prisma.academicChapter.findMany({
    where: { subjectId },
    orderBy: { position: "asc" },
    include: {
      _count: {
        select: {
          mcqs: true,
          shortAnswers: true,
          cqs: true,
        },
      },
    },
  });

  let totalMcq = 0, totalSa = 0, totalCq = 0;
  for (const ch of chapters) {
    totalMcq += ch._count.mcqs;
    totalSa += ch._count.shortAnswers;
    totalCq += ch._count.cqs;
    console.log(
      `Pos ${ch.position} | ${ch.nameBn} (${ch.id}) => MCQ: ${ch._count.mcqs}, SA: ${ch._count.shortAnswers}, CQ: ${ch._count.cqs}`
    );
  }
  console.log(`\nTOTALS (${chapters.length} chapters): MCQ=${totalMcq}, SA=${totalSa}, CQ=${totalCq}, GRAND_TOTAL=${totalMcq + totalSa + totalCq}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
