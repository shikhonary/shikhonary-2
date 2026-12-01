import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const p = resolve(import.meta.dirname, "raw-data/test-sa.json");
let raw = readFileSync(p, "utf8");

// Fix unescaped LaTeX commands in JSON strings (including \alpha, \beta, \gamma, \text, \times, \frac, etc.)
raw = raw.replace(
  /(?<!\\)\\(alpha|beta|gamma|delta|theta|lambda|mu|pi|rho|sigma|omega|text|times|div|sum|frac|sqrt|cdot|pm|leq|geq|neq|approx|circ)/g,
  "\\\\$1"
);
raw = raw.replace(/(?<!\\)\\(?![\\"\/bfnrtu])/g, "\\\\");

const d = JSON.parse(raw);

// Also fix any literal control chars (\t, \f, \b) that were already parsed into strings
const fixCtrl = (v: any): any =>
  typeof v === "string"
    ? v.replace(/\t/g, "\\t").replace(/\f/g, "\\f").replace(/\x08/g, "\\b")
    : Array.isArray(v)
      ? v.map(fixCtrl)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.entries(v).map(([k, val]) => [k, fixCtrl(val)]))
        : v;

const fixed = fixCtrl(d);
fixed.subjectId = "cmx4etb71000084tocq2jjdfe";
fixed.className = "Nine";

writeFileSync(
  p,
  JSON.stringify(
    {
      subjectId: fixed.subjectId,
      className: fixed.className,
      chapterTitle: fixed.chapterTitle,
      questions: fixed.questions,
    },
    null,
    2
  )
);

const items = fixed.questions || [];
const cites = items.filter((x: any) => /\[cite[:\s]/i.test(JSON.stringify(x))).length;
const numPrefix = items.filter((x: any) => /^\s*[০-৯0-9]+[.)]\s*/.test(x.question || "")).length;
const withAns = items.filter((x: any) => x.answer && String(x.answer).trim()).length;
const withRef = items.filter((x: any) => x.reference && x.reference.length).length;
const hasAtt = items.filter((x: any) => x.hasAttachment).length;
const isMath = items.filter((x: any) => x.isMath).length;
const diff: Record<string, number> = {};
items.forEach((x: any) => {
  diff[x.difficulty] = (diff[x.difficulty] || 0) + 1;
});

console.log(
  JSON.stringify(
    {
      chapterTitle: fixed.chapterTitle,
      total: items.length,
      cites,
      numPrefix,
      withAns,
      withRef,
      hasAtt,
      isMath,
      diff,
    },
    null,
    2
  )
);
