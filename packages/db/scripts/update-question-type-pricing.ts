import "dotenv/config";
import { db } from "../src/main";

const QUESTION_TYPE_PRICING: Record<string, number> = {
  // Tier 1: Micro / Word items (0.25 cr)
  "Word Meaning": 0.25,
  "Opposite Word": 0.25,
  "Synonym": 0.25,
  "Gender Change": 0.25,
  "Juktoborno": 0.25,
  "Ek Kothay Prokash": 0.25,
  "Sadhu to Cholito": 0.25,
  "Pod Nirnoy": 0.25,
  "Verb Tense": 0.25,
  "Number in Words": 0.25,
  "Make Sentences": 0.25,
  "Shuddho Ashuddho": 0.25,

  // MCQ (0.50 cr)
  "MCQ": 0.5,

  // Tier 2: Short / Discrete Single Questions (0.75 cr)
  "SA": 0.75,
  "Short Question": 0.75,
  "Math Question": 0.75,
  "Grammar Question": 0.75,
  "Poem Question": 0.75,
  "Story Question": 0.75,
  "Make Question": 0.75,
  "Parts of Speech": 0.75,
  "Poem": 0.75,
  "Descriptive Question": 0.75,

  // Tier 3: Complete Exercise Blocks & Writing Prompts (1.50 cr)
  "Fill in the Blanks with Clues": 1.5,
  "Fill in the Blanks without Clues": 1.5,
  "Right Form of Verbs": 1.5,
  "Changing Sentences": 1.5,
  "Tag Question": 1.5,
  "Suffix and Prefix": 1.5,
  "Appropriate Preposition": 1.5,
  "Connector": 1.5,
  "Punctuation and Capitalization": 1.5,
  "Rearrange": 1.5,
  "Substitution Table": 1.5,
  "Matching": 1.5,
  "Paragraph": 1.5,
  "Essay": 1.5,
  "Short Composition": 1.5,
  "Letter": 1.5,
  "Application": 1.5,
  "Email": 1.5,
  "Dialogue": 1.5,
  "News report": 1.5,
  "Story": 1.5,
  "Summary": 1.5,
  "Essence": 1.5,
  "Poem Essence": 1.5,
  "Prose Essence": 1.5,
  "Thought Expansion": 1.5,
  "Form Fillup": 1.5,

  // Tier 4: Multi-Part Stimulus Blocks (2.00 cr)
  "CQ": 2.0,
  "CS": 2.0,
  "Passage Based": 2.0,
  "Literature Question": 2.0,

  // Tier 5: Mega Composite Comprehension Blocks (4.00 cr)
  "Seen Comprehension": 4.0,
  "Seen Comprehension 1": 4.0,
  "Seen Comprehension 2": 4.0,
  "Unseen Comprehension": 4.0,
};

async function main() {
  const allTypes = await db.questionType.findMany({
    select: { id: true, nameEn: true, nameBn: true, creditCost: true },
    orderBy: { nameEn: "asc" },
  });

  let updated = 0;
  const unmatched: string[] = [];

  for (const qt of allTypes) {
    const targetCost = QUESTION_TYPE_PRICING[qt.nameEn];
    if (targetCost === undefined) {
      unmatched.push(`${qt.nameEn} (${qt.nameBn})`);
      continue;
    }

    if (qt.creditCost !== targetCost) {
      await db.questionType.update({
        where: { id: qt.id },
        data: { creditCost: targetCost },
      });
      updated++;
    }
  }

  console.log(`Updated ${updated} of ${allTypes.length} question types.`);
  if (unmatched.length > 0) {
    console.log("Unmatched question types:", unmatched);
  }

  const verified = await db.questionType.findMany({
    select: { nameEn: true, nameBn: true, creditCost: true },
    orderBy: [{ creditCost: "asc" }, { nameEn: "asc" }],
  });

  console.log("\nCurrent QuestionType Pricing:");
  for (const qt of verified) {
    console.log(`  ${qt.creditCost.toFixed(2)} cr | ${qt.nameEn} (${qt.nameBn})`);
  }

  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
