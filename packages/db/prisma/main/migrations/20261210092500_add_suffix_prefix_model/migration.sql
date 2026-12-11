-- CreateTable
CREATE TABLE IF NOT EXISTS "suffix_prefix" (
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

    CONSTRAINT "suffix_prefix_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_createdById_idx" ON "suffix_prefix"("createdById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_tenantId_isGlobal_idx" ON "suffix_prefix"("tenantId", "isGlobal");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_questionTypeId_idx" ON "suffix_prefix"("questionTypeId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_deletedAt_idx" ON "suffix_prefix"("deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_academicChapterId_idx" ON "suffix_prefix"("academicChapterId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_subjectId_idx" ON "suffix_prefix"("subjectId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "suffix_prefix_difficulty_idx" ON "suffix_prefix"("difficulty");

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suffix_prefix" ADD CONSTRAINT "suffix_prefix_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
