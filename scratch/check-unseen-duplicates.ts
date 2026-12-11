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

function normText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordSet(s: string): Set<string> {
  return new Set(normText(s).split(" ").filter((w) => w.length > 2));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

async function main() {
  const rows = await prisma.unseenComprehension.findMany({
    where: { subjectId: "cmxii31qg0000tktomq6jitsc" },
    include: {
      questions: {
        select: { id: true, type: true, options: true, answer: true, answers: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  console.log(`Total UnseenComprehension rows: ${rows.length}\n`);

  // 1. Check exact normalized passage duplicates
  const byNormPassage = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = normText(r.passage);
    const list = byNormPassage.get(key) || [];
    list.push(r);
    byNormPassage.set(key, list);
  }

  console.log("=== EXACT NORMALIZED PASSAGE DUPLICATES ===");
  let exactDupGroups = 0;
  for (const [, list] of byNormPassage) {
    if (list.length > 1) {
      exactDupGroups++;
      console.log(`Group (${list.length}): ${list.map((x) => `${x.id} ["${x.title}", refs=${JSON.stringify(x.reference)}]`).join(" | ")}`);
    }
  }
  if (exactDupGroups === 0) console.log("None.");

  // 2. Check high-similarity passage pairs (Jaccard >= 0.55) or same normalized title
  console.log("\n=== HIGH SIMILARITY OR SAME TITLE PAIRS ===");
  const sets = rows.map((r) => wordSet(r.passage));
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i]!;
      const b = rows[j]!;
      const sim = jaccard(sets[i]!, sets[j]!);
      const tA = normText(a.title || "").replace(/^the\s+/, "");
      const tB = normText(b.title || "").replace(/^the\s+/, "");
      const sameTitle = tA && tB && (tA === tB || tA.includes(tB) || tB.includes(tA));
      if (sim >= 0.5 || sameTitle) {
        console.log(
          `[${(sim * 100).toFixed(1)}% sim | sameTitle=${!!sameTitle}] #${i + 1} "${a.title}" (${a.id}, len=${a.passage.length}, refs=${JSON.stringify(a.reference)})  <-->  #${j + 1} "${b.title}" (${b.id}, len=${b.passage.length}, refs=${JSON.stringify(b.reference)})`
        );
      }
    }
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
