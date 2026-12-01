import { resolve } from "node:path";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../packages/db/generated/main/client.js";

const WORKSPACE_ROOT = resolve(import.meta.dirname, "..");
config({ path: resolve(WORKSPACE_ROOT, ".env") });
config({ path: resolve(WORKSPACE_ROOT, "packages/db/.env") });
config();

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL;
const adapter = new PrismaPg({ connectionString: connectionString! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const chapterId = process.argv[2];
  if (!chapterId) throw new Error("Provide chapterId");

  const cqs = await prisma.cq.findMany({ where: { chapterId }, select: { id: true } });
  const ids = cqs.map((c) => c.id);
  if (ids.length > 0) {
    await prisma.questionAttachment.deleteMany({ where: { cqId: { in: ids } } });
    const res = await prisma.cq.deleteMany({ where: { chapterId } });
    console.log(`Cleared ${res.count} existing CQs in chapter ${chapterId}`);
  } else {
    console.log(`No existing CQs in chapter ${chapterId}`);
  }
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
