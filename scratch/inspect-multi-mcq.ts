import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-mcq.json");
let raw = readFileSync(p, "utf8");

// Fix unescaped LaTeX commands in memory
raw = raw.replace(
  /(?<!\\)\\(text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

function extractChapters(text: string): Array<{ chapterTitle: string; questions: any[] }> {
  // First check how many "chapterTitle" occurrences exist
  const matches = [...text.matchAll(/"chapterTitle"\s*:\s*"([^"]+)"/g)];
  if (matches.length <= 1) {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    return [parsed];
  }

  // Try parsing as array first
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }

  // Split into chunks by "chapterTitle" occurrences
  const chapters: Array<{ chapterTitle: string; questions: any[] }> = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i]!;
    const startIdx = m.index!;
    const endIdx = i + 1 < matches.length ? matches[i + 1]!.index! : text.length;
    let slice = text.slice(startIdx, endIdx).trim();

    // Trim trailing commas, closing braces/brackets from previous/outer wrapper
    slice = slice.replace(/[\s,\]}]+$/, "");
    // Ensure we find the end of the "questions": [...] array
    const qStart = slice.indexOf('"questions"');
    if (qStart === -1) continue;
    const arrStart = slice.indexOf("[", qStart);
    if (arrStart === -1) continue;

    // Bracket-match the questions array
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
    let questions: any[] = [];
    try {
      questions = JSON.parse(qArrText);
    } catch {
      // Fallback: extract individual top-level { ... } objects inside qArrText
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
  const tc: Record<string, number> = {};
  let cites = 0;
  let bad = 0;
  for (const q of qs) {
    tc[q.type] = (tc[q.type] || 0) + 1;
    const s = JSON.stringify(q);
    if (/\[cite:/i.test(s)) cites++;
    if (!Array.isArray(q.options) || !q.options.includes(q.answer)) bad++;
  }
  return {
    chapterTitle: ch.chapterTitle,
    count: qs.length,
    typeCounts: tc,
    cites,
    badAnswers: bad,
  };
});

console.log(JSON.stringify({ chaptersCount: chapters.length, grandTotal, chapters: summary }, null, 2));
