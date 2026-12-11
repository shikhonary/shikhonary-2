-- CreateTable
CREATE TABLE IF NOT EXISTS "unseen_comprehension" (
    "id" TEXT NOT NULL,
    "title" TEXT,
    "passage" TEXT NOT NULL,
    "instruction" TEXT,
    "source" TEXT,
    "reference" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "session" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "popularityCount" INTEGER NOT NULL DEFAULT 0,
    "totalMarks" DOUBLE PRECISION,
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

    CONSTRAINT "unseen_comprehension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "unseen_comprehension_question" (
    "id" TEXT NOT NULL,
    "unseenComprehensionId" TEXT NOT NULL,
    "groupNumber" INTEGER NOT NULL DEFAULT 1,
    "groupTitle" TEXT,
    "itemLabel" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "type" TEXT NOT NULL DEFAULT 'INFORMATION_TRANSFER',
    "question" TEXT NOT NULL,
    "options" JSONB DEFAULT '[]',
    "answer" TEXT,
    "answers" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "explanation" TEXT,
    "marks" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "unseen_comprehension_question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_createdById_idx" ON "unseen_comprehension"("createdById");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_tenantId_isGlobal_idx" ON "unseen_comprehension"("tenantId", "isGlobal");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_questionTypeId_idx" ON "unseen_comprehension"("questionTypeId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_deletedAt_idx" ON "unseen_comprehension"("deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_academicChapterId_idx" ON "unseen_comprehension"("academicChapterId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_subjectId_idx" ON "unseen_comprehension"("subjectId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_difficulty_idx" ON "unseen_comprehension"("difficulty");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_question_unseenComprehensionId_idx" ON "unseen_comprehension_question"("unseenComprehensionId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "unseen_comprehension_question_groupNumber_idx" ON "unseen_comprehension_question"("groupNumber");

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "academic_subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_academicChapterId_fkey" FOREIGN KEY ("academicChapterId") REFERENCES "academic_chapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_questionTypeId_fkey" FOREIGN KEY ("questionTypeId") REFERENCES "question_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension" ADD CONSTRAINT "unseen_comprehension_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unseen_comprehension_question" ADD CONSTRAINT "unseen_comprehension_question_unseenComprehensionId_fkey" FOREIGN KEY ("unseenComprehensionId") REFERENCES "unseen_comprehension"("id") ON DELETE CASCADE ON UPDATE CASCADE;
