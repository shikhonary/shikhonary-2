import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const targetArg = process.argv[2] || "scratch/raw-data/test-cq.json";
const apply = process.argv.includes("--apply");
const filePath = resolve(import.meta.dirname, "..", targetArg);

const data = JSON.parse(readFileSync(filePath, "utf8"));
const items = data.questions || [];

function norm(str: string | null | undefined): string {
  if (!str) return "";
  return str.replace(/[।?？！.,:;"'“”‘’—\-\s]/g, "").trim().toLowerCase();
}

const seen = new Map<string, { idx: number; item: any }>();
const duplicates: Array<{ idx: number; firstIdx: number; qA: string }> = [];
const uniqueList: any[] = [];

items.forEach((cq: any, idx: number) => {
  const qSig =
    norm(cq.questionA) +
    "|" +
    norm(cq.questionB) +
    "|" +
    norm(cq.questionC) +
    "|" +
    norm(cq.questionD);

  if (seen.has(qSig)) {
    const existing = seen.get(qSig)!;
    const mergedRefs = Array.from(
      new Set([...(existing.item.reference || []), ...(cq.reference || [])])
    );
    existing.item.reference = mergedRefs;
    duplicates.push({ idx, firstIdx: existing.idx, qA: cq.questionA || "" });
  } else {
    const clone = { ...cq };
    seen.set(qSig, { idx, item: clone });
    uniqueList.push(clone);
  }
});

console.log(`Total in file: ${items.length}`);
console.log(`Unique CQs: ${uniqueList.length}`);
console.log(`Exact duplicate CQs found: ${duplicates.length}`);

if (apply && duplicates.length > 0) {
  data.questions = uniqueList;
  writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`✅ Deduplicated CQ file saved! New total: ${uniqueList.length}`);
}
