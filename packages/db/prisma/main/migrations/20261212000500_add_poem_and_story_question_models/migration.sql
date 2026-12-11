-- CreateTable: poem_question
CREATE TABLE IF NOT EXISTS "poem_question" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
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

    CONSTRAINT "poem_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable: story_question
CREATE TABLE IF NOT EXISTS "story_question" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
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

    CONSTRAINT "story_question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: poem_question
CREATE INDEX IF NOT EXISTS "poem_question_createdById_idx" ON "poem_question"("createdById");
CREATE INDEX IF NOT EXISTS "poem_question_tenantId_isGlobal_idx" ON "poem_question"("tenantId", "isGlobal");
CREATE INDEX IF NOT EXISTS "poem_question_questionTypeId_idx" ON "poem_question"("questionTypeId");
CREATE INDEX IF NOT EXISTS "poem_question_deletedAt_idx" ON "poem_question"("deletedAt");
CREATE INDEX IF NOT EXISTS "poem_question_subjectId_idx" ON "poem_question"("subjectId");
CREATE INDEX IF NOT EXISTS "poem_question_academicChapterId_idx" ON "poem_question"("academicChapterId");
CREATE INDEX IF NOT EXISTS "poem_question_difficulty_idx" ON "poem_question"("difficulty");

-- CreateIndex: story_question
CREATE INDEX IF NOT EXISTS "story_question_createdById_idx" ON "story_question"("createdById");
CREATE INDEX IF NOT EXISTS "story_question_tenantId_isGlobal_idx" ON "story_question"("tenantId", "isGlobal");
CREATE INDEX IF NOT EXISTS "story_question_questionTypeId_idx" ON "story_question"("questionTypeId");
CREATE INDEX IF NOT EXISTS "story_question_deletedAt_idx" ON "story_question"("deletedAt");
CREATE INDEX IF NOT EXISTS "story_question_subjectId_idx" ON "story_question"("subjectId");
CREATE INDEX IF NOT EXISTS "story_question_academicChapterId_idx" ON "story_question"("academicChapterId");
CREATE INDEX IF NOT EXISTS "story_question_difficulty_idx" ON "story_question"("difficulty");

-- AddForeignKey: poem_question
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_subjectId_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_academicChapterId_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_questionTypeId_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_createdById_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_updatedById_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'poem_question_tenantId_fkey') THEN
    ALTER TABLE "poem_question" ADD CONSTRAINT "poem_question_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey: story_question
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_subjectId_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_academicChapterId_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_questionTypeId_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_createdById_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_updatedById_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'story_question_tenantId_fkey') THEN
    ALTER TABLE "story_question" ADD CONSTRAINT "story_question_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
