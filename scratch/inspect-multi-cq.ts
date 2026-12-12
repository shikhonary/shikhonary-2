import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-cq.json");
let raw = readFileSync(p, "utf8");

raw = raw.replace(
  /(?<!\\)\\(alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

const matches = [...raw.matchAll(/"chapterTitle"\s*:\s*"([^"]+)"/g)];
const chapters: Array<{ chapterTitle: string; questions: any[] }> = [];

if (matches.length <= 1) {
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) chapters.push(...parsed);
  else chapters.push(parsed);
} else {
  let parsedArr: any = null;
  try {
    const pJson = JSON.parse(raw);
    if (Array.isArray(pJson)) parsedArr = pJson;
  } catch {}
  if (parsedArr) {
    chapters.push(...parsedArr);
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
      chapters.push({ chapterTitle: m[1]!, questions: JSON.parse(qArrText) });
    }
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
let grandTotal = 0;
let grandUnique = 0;

const summary = chapters.map((ch) => {
  const qs = ch.questions || [];
  grandTotal += qs.length;
  const seen = new Set<string>();
  let cites = 0, withRef = 0, hasAtt = 0;
  for (const q of qs) {
    const key = norm((q.context || "") + "||" + (q.questionA || "") + "||" + (q.questionB || "") + "||" + (q.questionC || ""));
    seen.add(key);
    if (/\[cite:/i.test(JSON.stringify(q))) cites++;
    if (Array.isArray(q.reference) && q.reference.length > 0) withRef++;
    if (q.hasAttachment) hasAtt++;
  }
  grandUnique += seen.size;
  return {
    chapterTitle: ch.chapterTitle,
    count: qs.length,
    unique: seen.size,
    duplicates: qs.length - seen.size,
    withRef,
    hasAtt,
    cites,
  };
});

console.log(JSON.stringify({ chaptersCount: chapters.length, grandTotal, grandUnique, chapters: summary }, null, 2));
