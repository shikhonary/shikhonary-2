-- AlterTable: Non-destructive additive column for multi-blank / table answers
ALTER TABLE "seen_comprehension_question"
  ADD COLUMN IF NOT EXISTS "answers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
