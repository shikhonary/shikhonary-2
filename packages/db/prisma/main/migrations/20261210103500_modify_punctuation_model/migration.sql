-- AlterTable: Replace legacy Punctuation fields with ChangingSentence-aligned content/options/answers
ALTER TABLE "punctuation"
  DROP COLUMN IF EXISTS "prompt",
  DROP COLUMN IF EXISTS "rawText",
  DROP COLUMN IF EXISTS "answerText",
  DROP COLUMN IF EXISTS "totalMarks",
  ADD COLUMN IF NOT EXISTS "content" TEXT,
  ADD COLUMN IF NOT EXISTS "options" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "answers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
