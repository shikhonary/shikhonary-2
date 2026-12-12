import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-sa.json");
let raw = readFileSync(p, "utf8");

raw = raw.replace(
  /(?<!\\)\\(alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

const matches = [...raw.matchAll(/"chapterTitle"\s*:\s*"([^"]+)"/g)];
const chapters: Array<{ chapterTitle: string; questions: any[] }> = [];

for (let i = 0; i < matches.length; i++) {
  const m = matches[i]!;
  const startIdx = m.index!;
  const endIdx = i + 1 < matches.length ? matches[i + 1]!.index! : raw.length;
  const slice = raw.slice(startIdx, endIdx).trim();

  const qStart = slice.indexOf('"questions"');
  if (qStart === -1) continue;
  const arrStart = slice.indexOf("[", qStart);
  if (arrStart === -1) continue;

  let depth = 0, inStr = false, esc = false, arrEnd = -1;
  for (let j = arrStart; j < slice.length; j++) {
    const ch = slice[j]!;
    if (esc) { esc = false; continue; }
    if (ch === "\\" && inStr) { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (!inStr) {
      if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) { arrEnd = j; break; }
      }
    }
  }
  const qArrText = arrEnd !== -1 ? slice.slice(arrStart, arrEnd + 1) : slice.slice(arrStart) + "]";
  chapters.push({ chapterTitle: m[1]!, questions: JSON.parse(qArrText) });
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

for (const ch of chapters) {
  const seen = new Map<string, number>();
  const dups: Array<{ idx1: number; idx2: number; q: string }> = [];
  ch.questions.forEach((q, idx) => {
    const key = norm(q.question || "");
    if (seen.has(key)) {
      dups.push({ idx1: seen.get(key)!, idx2: idx, q: (q.question || "").slice(0, 80) });
    } else {
      seen.set(key, idx);
    }
  });
  console.log(`${ch.chapterTitle}: ${ch.questions.length} total, ${seen.size} unique, ${dups.length} duplicates`);
  for (const d of dups) {
    console.log(`  - dup [${d.idx1} & ${d.idx2}]: ${d.q}`);
  }
}
