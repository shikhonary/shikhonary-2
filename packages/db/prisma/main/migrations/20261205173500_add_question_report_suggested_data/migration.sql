-- Add optional JSON payload for structured spelling/content fix suggestions on QuestionReport
ALTER TABLE "question_report" ADD COLUMN IF NOT EXISTS "suggestedData" JSONB;
