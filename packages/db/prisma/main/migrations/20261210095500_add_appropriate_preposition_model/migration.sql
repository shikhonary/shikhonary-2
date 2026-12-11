-- CreateTable
CREATE TABLE IF NOT EXISTS "appropriate_preposition" (
    "id" TEXT NOT NULL,
    "content" TEXT,
    "options" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "answers" TEXT[] DEFAULT ARRAY[]::TEXT[],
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

    CONSTRAINT "appropriate_preposition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_createdById_idx" ON "appropriate_preposition"("createdById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_tenantId_isGlobal_idx" ON "appropriate_preposition"("tenantId", "isGlobal");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_questionTypeId_idx" ON "appropriate_preposition"("questionTypeId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_deletedAt_idx" ON "appropriate_preposition"("deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_academicChapterId_idx" ON "appropriate_preposition"("academicChapterId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_subjectId_idx" ON "appropriate_preposition"("subjectId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "appropriate_preposition_difficulty_idx" ON "appropriate_preposition"("difficulty");

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appropriate_preposition" ADD CONSTRAINT "appropriate_preposition_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
