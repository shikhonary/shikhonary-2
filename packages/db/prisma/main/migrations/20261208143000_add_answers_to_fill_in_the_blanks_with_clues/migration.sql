-- AlterTable
ALTER TABLE "fill_in_the_blanks_with_clues" ADD COLUMN IF NOT EXISTS "answers" TEXT[] DEFAULT ARRAY[]::TEXT[];
