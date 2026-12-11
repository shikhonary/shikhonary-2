-- CreateTable
CREATE TABLE IF NOT EXISTS "connector" (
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

    CONSTRAINT "connector_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_createdById_idx" ON "connector"("createdById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_tenantId_isGlobal_idx" ON "connector"("tenantId", "isGlobal");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_questionTypeId_idx" ON "connector"("questionTypeId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_deletedAt_idx" ON "connector"("deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_academicChapterId_idx" ON "connector"("academicChapterId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_subjectId_idx" ON "connector"("subjectId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "connector_difficulty_idx" ON "connector"("difficulty");

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connector" ADD CONSTRAINT "connector_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
