import { config } from "dotenv"
import { resolve } from "node:path"

config({ path: resolve(import.meta.dirname, "../../../.env") })
config({ path: resolve(import.meta.dirname, "../.env") })

import { db } from "../src/index.js"

async function main() {
  console.log("Starting TenantRole migration...")

  // 1. Create enum if not exists
  await db.$executeRawUnsafe(`
    DO $$ BEGIN
      CREATE TYPE "TenantRole" AS ENUM ('OWNER', 'ADMIN', 'TEACHER', 'OPERATOR');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `)
  console.log("✔ Created or verified TenantRole enum")

  // 2. Normalize existing string roles in tenant_member
  await db.$executeRawUnsafe(`
    UPDATE "tenant_member" 
    SET "role" = 'ADMIN' 
    WHERE "role" ILIKE 'admin%';
  `)
  await db.$executeRawUnsafe(`
    UPDATE "tenant_member" 
    SET "role" = 'TEACHER' 
    WHERE "role" NOT IN ('OWNER', 'ADMIN', 'TEACHER', 'OPERATOR');
  `)
  console.log("✔ Normalized tenant_member string values")

  // 3. Alter tenant_member column type
  await db.$executeRawUnsafe(`
    ALTER TABLE "tenant_member" 
      ALTER COLUMN "role" DROP DEFAULT,
      ALTER COLUMN "role" TYPE "TenantRole" USING "role"::"TenantRole",
      ALTER COLUMN "role" SET DEFAULT 'TEACHER'::"TenantRole";
  `)
  console.log("✔ Altered tenant_member.role column to TenantRole enum")

  // 4. Normalize and alter tenant_invitation
  await db.$executeRawUnsafe(`
    UPDATE "tenant_invitation" 
    SET "role" = 'TEACHER' 
    WHERE "role" NOT IN ('OWNER', 'ADMIN', 'TEACHER', 'OPERATOR');
  `)
  await db.$executeRawUnsafe(`
    ALTER TABLE "tenant_invitation" 
      ALTER COLUMN "role" DROP DEFAULT,
      ALTER COLUMN "role" TYPE "TenantRole" USING "role"::"TenantRole",
      ALTER COLUMN "role" SET DEFAULT 'TEACHER'::"TenantRole";
  `)
  console.log("✔ Altered tenant_invitation.role column to TenantRole enum")

  // 5. Promote tenant creators/admins to OWNER if there's no OWNER yet
  await db.$executeRawUnsafe(`
    UPDATE "tenant_member" 
    SET "role" = 'OWNER'::"TenantRole" 
    WHERE "role" = 'ADMIN'::"TenantRole";
  `)
  console.log("✔ Promoted existing admin tenant members to OWNER")

  const updatedMembers = await db.tenantMember.findMany()
  console.log("Updated members:", updatedMembers)
}

main()
  .catch((e) => {
    console.error("Migration failed:", e)
    process.exit(1)
  })
  .finally(() => process.exit(0))
