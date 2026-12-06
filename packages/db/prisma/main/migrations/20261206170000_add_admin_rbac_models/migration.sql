-- Non-destructive RBAC schema extension for roles, system modules, and role permissions

ALTER TABLE "role" ADD COLUMN IF NOT EXISTS "code" TEXT;
ALTER TABLE "role" ADD COLUMN IF NOT EXISTS "isSystem" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "role" ADD COLUMN IF NOT EXISTS "isAdminAccess" BOOLEAN NOT NULL DEFAULT false;

UPDATE "role"
SET "code" = COALESCE(
  NULLIF(TRIM(BOTH '_' FROM UPPER(REGEXP_REPLACE(TRIM("name"), '[^a-zA-Z0-9]+', '_', 'g'))), ''),
  'ROLE_' || "id"
)
WHERE "code" IS NULL;

UPDATE "role"
SET
  "isSystem" = CASE WHEN "code" IN ('SUPER_ADMIN', 'USER') THEN true ELSE "isSystem" END,
  "isAdminAccess" = CASE WHEN "code" IN ('SUPER_ADMIN', 'ADMIN') THEN true ELSE "isAdminAccess" END;

ALTER TABLE "role" ALTER COLUMN "code" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "role_code_key" ON "role"("code");

CREATE TABLE IF NOT EXISTS "module" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "description" TEXT,
    "group" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "module_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "module_key_key" ON "module"("key");
CREATE INDEX IF NOT EXISTS "module_group_idx" ON "module"("group");
CREATE INDEX IF NOT EXISTS "module_isActive_idx" ON "module"("isActive");

CREATE TABLE IF NOT EXISTS "role_permission" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "canCreate" BOOLEAN NOT NULL DEFAULT false,
    "canRead" BOOLEAN NOT NULL DEFAULT false,
    "canUpdate" BOOLEAN NOT NULL DEFAULT false,
    "canDelete" BOOLEAN NOT NULL DEFAULT false,
    "canManage" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "role_permission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "role_permission_roleId_moduleId_key" ON "role_permission"("roleId", "moduleId");
CREATE INDEX IF NOT EXISTS "role_permission_roleId_idx" ON "role_permission"("roleId");
CREATE INDEX IF NOT EXISTS "role_permission_moduleId_idx" ON "role_permission"("moduleId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'role_permission_roleId_fkey') THEN
        ALTER TABLE "role_permission"
        ADD CONSTRAINT "role_permission_roleId_fkey"
        FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'role_permission_moduleId_fkey') THEN
        ALTER TABLE "role_permission"
        ADD CONSTRAINT "role_permission_moduleId_fkey"
        FOREIGN KEY ("moduleId") REFERENCES "module"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
