-- CreateTable: story
CREATE TABLE IF NOT EXISTS "story" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "preview" TEXT NOT NULL,
    "reference" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT,
    "session" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "popularityCount" INTEGER NOT NULL DEFAULT 0,
    "subjectId" TEXT NOT NULL,
    "academicChapterId" TEXT,
    "questionTypeId" TEXT NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "tenantId" TEXT,
    "isGlobal" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "story_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: story
CREATE INDEX IF NOT EXISTS "story_createdById_idx" ON "story"("createdById");
CREATE INDEX IF NOT EXISTS "story_tenantId_isGlobal_idx" ON "story"("tenantId", "isGlobal");
CREATE INDEX IF NOT EXISTS "story_questionTypeId_idx" ON "story"("questionTypeId");
CREATE INDEX IF NOT EXISTS "story_deletedAt_idx" ON "story"("deletedAt");
CREATE INDEX IF NOT EXISTS "story_subjectId_idx" ON "story"("subjectId");
CREATE INDEX IF NOT EXISTS "story_academicChapterId_idx" ON "story"("academicChapterId");
CREATE INDEX IF NOT EXISTS "story_difficulty_idx" ON "story"("difficulty");

-- AddForeignKey: story
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_subjectId_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_academicChapterId_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_questionTypeId_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_createdById_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_updatedById_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_tenantId_fkey') THEN
    ALTER TABLE "story" ADD CONSTRAINT "story_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
