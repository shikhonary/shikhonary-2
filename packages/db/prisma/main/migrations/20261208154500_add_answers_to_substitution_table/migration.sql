-- AlterTable
ALTER TABLE "substitution_table" ADD COLUMN IF NOT EXISTS "answers" TEXT[] DEFAULT ARRAY[]::TEXT[];
