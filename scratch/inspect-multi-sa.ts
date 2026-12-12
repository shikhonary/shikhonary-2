import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-sa.json");
let raw = readFileSync(p, "utf8");

raw = raw.replace(
  /(?<!\\)\\(alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

function extractChapters(text: string): Array<{ chapterTitle: string; questions: any[] }> {
  const matches = [...text.matchAll(/"chapterTitle"\s*:\s*"([^"]+)"/g)];
  if (matches.length <= 1) {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    return [parsed];
  }

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }

  const chapters: Array<{ chapterTitle: string; questions: any[] }> = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i]!;
    const startIdx = m.index!;
    const endIdx = i + 1 < matches.length ? matches[i + 1]!.index! : text.length;
    const slice = text.slice(startIdx, endIdx).trim();

    const qStart = slice.indexOf('"questions"');
    if (qStart === -1) continue;
    const arrStart = slice.indexOf("[", qStart);
    if (arrStart === -1) continue;

    let depth = 0;
    let inStr = false;
    let esc = false;
    let arrEnd = -1;
    for (let j = arrStart; j < slice.length; j++) {
      const ch = slice[j]!;
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === "\\" && inStr) {
        esc = true;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        continue;
      }
      if (!inStr) {
        if (ch === "[") depth++;
        else if (ch === "]") {
          depth--;
          if (depth === 0) {
            arrEnd = j;
            break;
          }
        }
      }
    }

    const qArrText = arrEnd !== -1 ? slice.slice(arrStart, arrEnd + 1) : slice.slice(arrStart) + "]";
    const questions = JSON.parse(qArrText);
    chapters.push({
      chapterTitle: m[1]!,
      questions,
    });
  }
  return chapters;
}

const chapters = extractChapters(raw);
let grandTotal = 0;
const summary = chapters.map((ch) => {
  const qs = ch.questions || [];
  grandTotal += qs.length;
  let cites = 0;
  let withRef = 0;
  let hasAtt = 0;
  for (const q of qs) {
    const s = JSON.stringify(q);
    if (/\[cite:/i.test(s)) cites++;
    if (Array.isArray(q.reference) && q.reference.length > 0) withRef++;
    if (q.hasAttachment) hasAtt++;
  }
  return {
    chapterTitle: ch.chapterTitle,
    count: qs.length,
    withRef,
    hasAtt,
    cites,
  };
});

console.log(JSON.stringify({ chaptersCount: chapters.length, grandTotal, chapters: summary }, null, 2));
