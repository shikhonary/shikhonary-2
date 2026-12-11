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

function normalizeTitleKey(title: string | null): string {
  return (title || "")
    .toLowerCase()
    .replace(/^the\s+/i, "")
    .replace(/\bneil\s+a\.\s+armstrong\b/i, "neil armstrong")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function main() {
  const subjectId = "cmxii31qg0000tktomq6jitsc";
  const rows = await prisma.unseenComprehension.findMany({
    where: { subjectId },
    orderBy: { createdAt: "asc" },
  });

  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = normalizeTitleKey(r.title) || r.id;
    const list = groups.get(key) || [];
    list.push(r);
    groups.set(key, list);
  }

  const idsToDelete: string[] = [];

  for (const [key, list] of groups) {
    if (list.length <= 1) continue;

    // Sort: prefer most board references, then longest passage
    const sorted = [...list].sort((a, b) => {
      if (b.reference.length !== a.reference.length) {
        return b.reference.length - a.reference.length;
      }
      return b.passage.length - a.passage.length;
    });

    const keep = sorted[0]!;
    const drop = sorted.slice(1);
    console.log(`[${key}] KEEP: "${keep.title}" (${keep.id}, refs=${JSON.stringify(keep.reference)}, len=${keep.passage.length})`);
    for (const d of drop) {
      console.log(`   DROP: "${d.title}" (${d.id}, refs=${JSON.stringify(d.reference)}, len=${d.passage.length})`);
      idsToDelete.push(d.id);
    }
  }

  if (idsToDelete.length > 0) {
    const res = await prisma.unseenComprehension.deleteMany({
      where: { id: { in: idsToDelete } },
    });
    console.log(`\n✅ Deleted ${res.count} duplicate-topic UnseenComprehension rows.`);
  } else {
    console.log("\nNo duplicate-topic rows to delete.");
  }

  const remaining = await prisma.unseenComprehension.count({
    where: { subjectId },
  });
  console.log(`📊 Total UnseenComprehensions remaining in English 1st Paper: ${remaining}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
