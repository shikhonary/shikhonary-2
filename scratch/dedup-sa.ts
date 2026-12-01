import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const targetArg = process.argv[2] || "scratch/raw-data/test-sa.json";
const apply = process.argv.includes("--apply");
const filePath = resolve(import.meta.dirname, "..", targetArg);

const data = JSON.parse(readFileSync(filePath, "utf8"));
const items = data.questions || [];

function norm(s: string | null | undefined): string {
  return (s || "")
    .replace(/\s+/g, " ")
    .replace(/[।?!.,;:'"‘’“”\-—]/g, "")
    .trim()
    .toLowerCase();
}

const seen = new Map<string, any>();
const duplicates: Array<{ idx: number; firstIdx: number; question: string }> = [];
const uniqueList: any[] = [];

items.forEach((q: any, i: number) => {
  const key = norm(q.question);
  if (seen.has(key)) {
    const existing = seen.get(key);
    // Merge references if any
    const mergedRefs = Array.from(new Set([...(existing.item.reference || []), ...(q.reference || [])]));
    existing.item.reference = mergedRefs;
    duplicates.push({ idx: i, firstIdx: existing.idx, question: q.question });
  } else {
    const clone = { ...q };
    seen.set(key, { idx: i, item: clone });
    uniqueList.push(clone);
  }
});

console.log(`Total in file: ${items.length}`);
console.log(`Unique questions: ${uniqueList.length}`);
console.log(`Duplicate entries found: ${duplicates.length}`);
for (const d of duplicates) {
  console.log(`  - [idx ${d.idx} == idx ${d.firstIdx}] "${d.question.slice(0, 75)}"`);
}

if (apply && duplicates.length > 0) {
  data.questions = uniqueList;
  writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`\n✅ Deduplicated file saved! New total: ${uniqueList.length}`);
}
