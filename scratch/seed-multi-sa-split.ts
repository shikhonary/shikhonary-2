import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const WORKSPACE_ROOT = resolve(import.meta.dirname, "..");
const targetSubjectId = process.argv[2] || "cmxk5lnd0000018to6hkwzgi7";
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
const tsxBin = resolve(WORKSPACE_ROOT, "packages/db/node_modules/.bin/tsx.CMD");
const seeder = resolve(import.meta.dirname, "seed-short-answer-json.ts");

function normalizeChapterTitle(t: string): string {
  const cleaned = t.replace(/^[^\s:]+\s+অধ্যায়\s*:\s*/i, "").trim();
  if (cleaned === "ব্যবহারিক জ্যামিতি") return "ব্যাবহারিক জ্যামিতি";
  return cleaned;
}

for (let i = 0; i < chapters.length; i++) {
  const ch = chapters[i]!;
  const chapterTitle = normalizeChapterTitle(ch.chapterTitle);
  const dedupMap = new Map<string, any>();
  for (const q of ch.questions) {
    const key = norm(q.question || "");
    if (!key) continue;
    const existing = dedupMap.get(key);
    if (existing) {
      const refs = new Set([
        ...(Array.isArray(existing.reference) ? existing.reference : []),
        ...(Array.isArray(q.reference) ? q.reference : []),
      ]);
      existing.reference = Array.from(refs);
    } else {
      dedupMap.set(key, { ...q });
    }
  }
  const uniqueQs = Array.from(dedupMap.values());
  const tmpPath = resolve(import.meta.dirname, `raw-data/_tmp_sa_${i}.json`);
  writeFileSync(
    tmpPath,
    JSON.stringify(
      {
        subjectId: targetSubjectId,
        className: "Nine",
        chapterTitle,
        questions: uniqueQs,
      },
      null,
      2
    )
  );
  try {
    console.log(`\n>>> Seeding "${ch.chapterTitle}" (${uniqueQs.length} unique from ${ch.questions.length})...`);
    execFileSync(tsxBin, [seeder, tmpPath], { stdio: "inherit", shell: true });
  } finally {
    try { unlinkSync(tmpPath); } catch {}
  }
}
