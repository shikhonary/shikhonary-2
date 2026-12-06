import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../generated/main/client.js"

const connectionString = process.env.MAIN_DATABASE_URL
if (!connectionString) {
  console.error("ERROR: MAIN_DATABASE_URL is not set in environment variables.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Seeding main database...")

  const roles = [
    {
      name: "SUPER_ADMIN",
      code: "SUPER_ADMIN",
      description: "Super administrator role with full system access",
      isSystem: true,
      isAdminAccess: true,
    },
    {
      name: "ADMIN",
      code: "ADMIN",
      description: "Platform administrator role",
      isSystem: false,
      isAdminAccess: true,
    },
    {
      name: "USER",
      code: "USER",
      description: "Default standard user role",
      isSystem: true,
      isAdminAccess: false,
    },
  ]

  for (const r of roles) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: {
        code: r.code,
        description: r.description,
        isSystem: r.isSystem,
        isAdminAccess: r.isAdminAccess,
      },
      create: r,
    })
  }

  console.log("Main database seeded successfully with core roles.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
