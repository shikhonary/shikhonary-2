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

function norm(s: string | null | undefined): string {
  return (s || "")
    .replace(/\s+/g, " ")
    .replace(/[।?!.,;:'"‘’“”\-—]/g, "")
    .trim()
    .toLowerCase();
}

async function main() {
  const chapterId = process.argv[2] || "cmx4evpjk00006ctop192ewdz";

  const chapter = await prisma.academicChapter.findUnique({
    where: { id: chapterId },
    include: { subject: true },
  });
  if (!chapter) throw new Error(`Chapter not found: ${chapterId}`);

  console.log(`Checking duplicates in: ${chapter.subject.nameBn} -> ${chapter.nameBn} (${chapterId})\n`);

  // 1. MCQs
  const mcqs = await prisma.mcq.findMany({
    where: { chapterId },
    include: { attachments: true },
  });
  const mcqMap = new Map<string, typeof mcqs>();
  for (const m of mcqs) {
    const qNorm = norm(m.question);
    const key = qNorm
      ? qNorm
      : `EMPTY:${norm(m.attachments.map((a) => a.content || "").join(" "))}:${norm(m.statements.join("|"))}:${norm(m.options.join("|"))}`;
    const list = mcqMap.get(key) || [];
    list.push(m);
    mcqMap.set(key, list);
  }
  const mcqDups = [...mcqMap.entries()].filter(([, v]) => v.length > 1);
  console.log(`MCQs: total=${mcqs.length}, duplicate groups=${mcqDups.length}`);
  for (const [, v] of mcqDups) {
    console.log(`  - [MCQ x${v.length}] "${v[0]!.question.slice(0, 70)}"`);
    for (const item of v) {
      console.log(`      id=${item.id} | ans="${item.answer}" | opts=${JSON.stringify(item.options)} | refs=${JSON.stringify(item.reference)}`);
    }
  }

  // 2. SAs
  const sas = await prisma.shortAnswer.findMany({ where: { chapterId } });
  const saMap = new Map<string, typeof sas>();
  for (const s of sas) {
    const key = norm(s.question);
    const list = saMap.get(key) || [];
    list.push(s);
    saMap.set(key, list);
  }
  const saDups = [...saMap.entries()].filter(([, v]) => v.length > 1);
  console.log(`SAs: total=${sas.length}, duplicate groups=${saDups.length}`);
  for (const [k, v] of saDups) {
    console.log(`  - [SA x${v.length}] "${v[0]!.question.slice(0, 70)}" | ids=${v.map((x) => x.id).join(", ")}`);
  }

  // 3. CQs (check by normalized questionA+B+C+D and by context/attachments)
  const cqs = await prisma.cq.findMany({
    where: { chapterId },
    include: { attachments: true },
  });
  const cqSubMap = new Map<string, typeof cqs>();
  const cqCtxMap = new Map<string, typeof cqs>();
  for (const c of cqs) {
    const subKey = [norm(c.questionA), norm(c.questionB), norm(c.questionC), norm(c.questionD)].join("|");
    const subList = cqSubMap.get(subKey) || [];
    subList.push(c);
    cqSubMap.set(subKey, subList);

    const ctxText = norm(c.attachments.map((a) => a.content || "").join(" "));
    if (ctxText.length > 15) {
      const ctxList = cqCtxMap.get(ctxText) || [];
      ctxList.push(c);
      cqCtxMap.set(ctxText, ctxList);
    }
  }
  const cqSubDups = [...cqSubMap.entries()].filter(([, v]) => v.length > 1);
  const cqCtxDups = [...cqCtxMap.entries()].filter(([, v]) => v.length > 1);
  console.log(`CQs: total=${cqs.length}, duplicate subQuestions groups=${cqSubDups.length}, duplicate context groups=${cqCtxDups.length}`);
  for (const [, v] of cqSubDups) {
    console.log(`  - [CQ subQ x${v.length}] A: "${(v[0]!.questionA || "").slice(0, 50)}" | B: "${(v[0]!.questionB || "").slice(0, 50)}" | ids=${v.map((x) => x.id).join(", ")}`);
  }
  for (const [, v] of cqCtxDups) {
    console.log(`  - [CQ ctx x${v.length}] "${(v[0]!.attachments[0]?.content || "").slice(0, 60)}" | ids=${v.map((x) => x.id).join(", ")}`);
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
