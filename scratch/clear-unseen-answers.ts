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
  console.error("MAIN_DATABASE_URL or DATABASE_URL is not set.");
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const subjectId = "cmxii31qg0000tktomq6jitsc";

  const result = await prisma.unseenComprehensionQuestion.updateMany({
    where: {
      unseenComprehension: {
        subjectId,
      },
    },
    data: {
      answer: null,
      answers: [],
    },
  });

  const all = await prisma.unseenComprehension.findMany({
    where: { subjectId },
    include: {
      questions: {
        select: { type: true, answer: true, answers: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  console.log(`Updated ${result.count} UnseenComprehensionQuestion rows (cleared answer & answers).`);
  for (const u of all) {
    const withAns = u.questions.filter((q) => q.answer !== null || q.answers.length > 0).length;
    console.log(`- "${u.title}" | Qs: ${u.questions.length} | With non-empty answer(s): ${withAns}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
