import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const targetArg = process.argv[2] || "scratch/raw-data/test-mcq.json";
const filePath = targetArg.startsWith("/") || /^[A-Za-z]:/.test(targetArg)
  ? targetArg
  : resolve(import.meta.dirname, "..", targetArg);

const data = JSON.parse(readFileSync(filePath, "utf8"));
const items = data.questions || [];

interface KatexIssue {
  loc: string;
  err: string;
  snippet: string;
}

const issues: KatexIssue[] = [];
let mathCount = 0;

function checkString(str: string | null | undefined, loc: string) {
  if (!str || typeof str !== "string") return;

  // Strip escaped \$ before counting delimiters
  const s = str.replace(/\\\$/g, "");
  const doubles = (s.match(/\$\$/g) || []).length;
  if (doubles % 2 !== 0) {
    issues.push({ loc, err: "Unbalanced $$ delimiter", snippet: str.slice(0, 120) });
    return;
  }

  const withoutDoubles = s.replace(/\$\$[\s\S]*?\$\$/g, "");
  const singles = (withoutDoubles.match(/\$/g) || []).length;
  if (singles % 2 !== 0) {
    issues.push({ loc, err: "Unbalanced $ delimiter", snippet: str.slice(0, 120) });
    return;
  }

  const maths = s.match(/\$\$[\s\S]*?\$\$|\$[^$]+\$/g) || [];
  for (const m of maths) {
    mathCount++;
    let bal = 0;
    let neg = false;
    for (let i = 0; i < m.length; i++) {
      if (m[i] === "\\" && (m[i + 1] === "{" || m[i + 1] === "}")) {
        i++;
        continue;
      }
      if (m[i] === "{") bal++;
      else if (m[i] === "}") bal--;
      if (bal < 0) {
        neg = true;
        break;
      }
    }
    if (neg || bal !== 0) {
      issues.push({ loc, err: "Unbalanced {} braces in math", snippet: m });
    }
    // Check for raw control chars (\t, \f, \b) that indicate broken JSON escapes like \text -> <TAB>ext or \frac -> <FF>rac
    if (/[\t\f\x08]/.test(m)) {
      issues.push({ loc, err: "Control character in math (possible broken \\t/\\f/\\b escape)", snippet: JSON.stringify(m) });
    }
    // Check for Bengali characters outside \text{}
    const strippedText = m.replace(/\\text\{[^}]*\}/g, "");
    if (/[\u0980-\u09FF]/.test(strippedText)) {
      issues.push({ loc, err: "Bengali text inside math without \\text{}", snippet: m });
    }
    // Check for empty math $$ or $ $
    const inner = m.replace(/^\$\$?|\$\$?$/g, "").trim();
    if (!inner) {
      issues.push({ loc, err: "Empty math expression", snippet: m });
    }
  }
}

items.forEach((q: any, i: number) => {
  checkString(q.question, `q[${i}].question`);
  checkString(q.context, `q[${i}].context`);
  checkString(q.explanation, `q[${i}].explanation`);
  checkString(q.answer, `q[${i}].answer`);
  checkString(q.questionA, `q[${i}].questionA`);
  checkString(q.questionB, `q[${i}].questionB`);
  checkString(q.questionC, `q[${i}].questionC`);
  checkString(q.questionD, `q[${i}].questionD`);
  (q.options || []).forEach((o: any, j: number) =>
    checkString(typeof o === "string" ? o : o?.text, `q[${i}].options[${j}]`)
  );
  (q.statements || []).forEach((st: any, j: number) =>
    checkString(typeof st === "string" ? st : st?.text, `q[${i}].statements[${j}]`)
  );
  if (q.table) {
    (q.table.headers || []).forEach((h: string, j: number) => checkString(h, `q[${i}].table.headers[${j}]`));
    (q.table.rows || []).forEach((row: string[], r: number) =>
      row.forEach((cell: string, c: number) => checkString(cell, `q[${i}].table.rows[${r}][${c}]`))
    );
  }
});

console.log(
  JSON.stringify(
    {
      file: targetArg,
      totalItems: items.length,
      totalMathExpressions: mathCount,
      katexIssuesCount: issues.length,
      issues: issues.slice(0, 20),
    },
    null,
    2
  )
);
