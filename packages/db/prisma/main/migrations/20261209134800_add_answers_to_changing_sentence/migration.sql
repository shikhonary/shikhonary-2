-- AlterTable
ALTER TABLE "changing_sentence" ADD COLUMN IF NOT EXISTS "answers" TEXT[] DEFAULT ARRAY[]::TEXT[];
