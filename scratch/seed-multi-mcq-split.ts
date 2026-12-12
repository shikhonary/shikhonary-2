import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const WORKSPACE_ROOT = resolve(import.meta.dirname, "..");
const targetSubjectId = process.argv[2] || "cmxk5lnd0000018to6hkwzgi7";
const p = resolve(import.meta.dirname, "raw-data/test-mcq.json");
let raw = readFileSync(p, "utf8");

raw = raw.replace(
  /(?<!\\)\\(text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

const matches = [...raw.matchAll(/"chapterTitle"\s*:\s*"([^"]+)"/g)];
const rawChapters: Array<{ chapterTitle: string; questions: any[] }> = [];

if (matches.length <= 1) {
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) rawChapters.push(...parsed);
  else rawChapters.push(parsed);
} else {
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
    let questions: any[] = [];
    try {
      questions = JSON.parse(qArrText);
    } catch {
      let objDepth = 0, oInStr = false, oEsc = false, objStart = -1;
      for (let k = 1; k < qArrText.length; k++) {
        const c = qArrText[k]!;
        if (oEsc) { oEsc = false; continue; }
        if (c === "\\" && oInStr) { oEsc = true; continue; }
        if (c === '"') { oInStr = !oInStr; continue; }
        if (!oInStr) {
          if (c === "{") {
            if (objDepth === 0) objStart = k;
            objDepth++;
          } else if (c === "}") {
            objDepth--;
            if (objDepth === 0 && objStart !== -1) {
              try {
                questions.push(JSON.parse(qArrText.slice(objStart, k + 1)));
              } catch {}
              objStart = -1;
            }
          }
        }
      }
    }
    rawChapters.push({ chapterTitle: m[1]!, questions });
  }
}

function normalizeChapterTitle(t: string): string {
  const cleaned = t.replace(/^[^\s:]+\s+অধ্যায়\s*:\s*/i, "").trim();
  if (cleaned === "ব্যবহারিক জ্যামিতি") return "ব্যাবহারিক জ্যামিতি";
  return cleaned;
}

const mergedByChapter = new Map<string, any[]>();
for (const ch of rawChapters) {
  const title = normalizeChapterTitle(ch.chapterTitle);
  const existing = mergedByChapter.get(title) || [];
  existing.push(...ch.questions);
  mergedByChapter.set(title, existing);
}

const tsxBin = resolve(WORKSPACE_ROOT, "packages/db/node_modules/.bin/tsx.CMD");
const seeder = resolve(import.meta.dirname, "seed-mcq-json.ts");

let idx = 0;
for (const [chapterTitle, questions] of mergedByChapter) {
  for (const q of questions) {
    if (q.question && /\s*নিচের কোনটি সঠিক\??\s*$/.test(q.question)) {
      q.question = q.question.replace(/\s*নিচের কোনটি সঠিক\??\s*$/, "").trim();
    }
  }
  const tmpPath = resolve(import.meta.dirname, `raw-data/_tmp_mcq_${idx++}.json`);
  writeFileSync(
    tmpPath,
    JSON.stringify(
      {
        subjectId: targetSubjectId,
        className: "Nine",
        chapterTitle,
        questions,
      },
      null,
      2
    )
  );
  try {
    console.log(`\n>>> Seeding "${chapterTitle}" (${questions.length} MCQs)...`);
    execFileSync(tsxBin, [seeder, tmpPath], { stdio: "inherit", shell: true });
  } finally {
    try { unlinkSync(tmpPath); } catch {}
  }
}
