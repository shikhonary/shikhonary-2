-- CreateTable: dialogue
CREATE TABLE IF NOT EXISTS "dialogue" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "reference" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT,
    "session" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "popularityCount" INTEGER NOT NULL DEFAULT 0,
    "subjectId" TEXT NOT NULL,
    "questionTypeId" TEXT NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "tenantId" TEXT,
    "isGlobal" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "dialogue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: dialogue
CREATE INDEX IF NOT EXISTS "dialogue_createdById_idx" ON "dialogue"("createdById");
CREATE INDEX IF NOT EXISTS "dialogue_tenantId_isGlobal_idx" ON "dialogue"("tenantId", "isGlobal");
CREATE INDEX IF NOT EXISTS "dialogue_questionTypeId_idx" ON "dialogue"("questionTypeId");
CREATE INDEX IF NOT EXISTS "dialogue_deletedAt_idx" ON "dialogue"("deletedAt");
CREATE INDEX IF NOT EXISTS "dialogue_subjectId_idx" ON "dialogue"("subjectId");
CREATE INDEX IF NOT EXISTS "dialogue_difficulty_idx" ON "dialogue"("difficulty");

-- AddForeignKey: dialogue
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dialogue_subjectId_fkey') THEN
    ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dialogue_questionTypeId_fkey') THEN
    ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dialogue_createdById_fkey') THEN
    ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dialogue_updatedById_fkey') THEN
    ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'dialogue_tenantId_fkey') THEN
    ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
