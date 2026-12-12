import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-mcq.json");
let raw = readFileSync(p, "utf8");

// Fix unescaped LaTeX commands in JSON strings (like \text, \times, \div, \sum)
raw = raw.replace(/(?<!\\)\\(text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx)/g, "\\\\$1");
// Fix any remaining invalid JSON backslash escapes
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

const chapterMatches = raw.match(/"chapterTitle"\s*:/g) || [];
if (chapterMatches.length > 1) {
  console.error(`Detected ${chapterMatches.length} "chapterTitle" keys in file; refusing to overwrite with JSON.parse().`);
  process.exit(2);
}

const d = JSON.parse(raw);
let cleaned = 0;
for (const q of d.questions) {
  if (q.question && /\s*নিচের কোনটি সঠিক\??\s*$/.test(q.question)) {
    q.question = q.question.replace(/\s*নিচের কোনটি সঠিক\??\s*$/, "").trim();
    cleaned++;
  }
}

d.subjectId = "cmxk5lnd0000018to6hkwzgi7";
d.className = "Nine";
writeFileSync(
  p,
  JSON.stringify(
    {
      subjectId: d.subjectId,
      className: d.className,
      chapterTitle: d.chapterTitle,
      questions: d.questions,
    },
    null,
    2
  )
);

const items = d.questions;
const tc: Record<string, number> = {};
let stmts = 0, ctxs = 0, tbls = 0, hasAtt = 0, refs = 0, cites = 0, stimClutter = 0;
const bad: Array<{ i: number; q: string; ans: string; opts: string[] }> = [];

items.forEach((q: any, i: number) => {
  tc[q.type] = (tc[q.type] || 0) + 1;
  if (q.statements && q.statements.length) stmts++;
  if (q.context || q.stimulus) ctxs++;
  if (q.attachmentType === "TABLE" || q.table) tbls++;
  if (q.hasAttachment) hasAtt++;
  if ((q.references && q.references.length) || (q.reference && q.reference.length)) refs++;
  if (/\[cite[:\s]/i.test(JSON.stringify(q))) cites++;
  if (/নিচের উদ্দীপকটি/i.test((q.context || "") + (q.question || ""))) stimClutter++;
  const ans = (q.answer || "").trim();
  const opts = (q.options || []).map((o: any) => (typeof o === "string" ? o : o.text || o.label || ""));
  if (!ans || (opts.length && !opts.includes(ans) && !/^[কখগঘabcd1234]$/i.test(ans))) {
    bad.push({ i, q: (q.question || "").slice(0, 40), ans, opts });
  }
});

console.log(
  JSON.stringify(
    {
      chapterTitle: d.chapterTitle,
      total: items.length,
      typeCounts: tc,
      statements: stmts,
      contexts: ctxs,
      tables: tbls,
      hasAttachment: hasAtt,
      references: refs,
      citeCount: cites,
      cleanedStem: cleaned,
      stimClutter,
      badAnswersCount: bad.length,
      badAnswersSample: bad.slice(0, 3),
    },
    null,
    2
  )
);
