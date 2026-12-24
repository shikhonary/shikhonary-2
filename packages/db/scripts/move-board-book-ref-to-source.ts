import { config } from "dotenv"
import { resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"

config({ path: resolve(import.meta.dirname, "../../../.env") })
config({ path: resolve(import.meta.dirname, "../.env") })
config()

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("MAIN_DATABASE_URL or DATABASE_URL is not set.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const cols = await prisma.$queryRawUnsafe<{ table_name: string }[]>(
    `SELECT table_name FROM information_schema.columns
     WHERE table_schema = 'public' AND column_name = 'reference' AND data_type = 'ARRAY'
     ORDER BY table_name`
  )

  let totalUpdated = 0

  for (const { table_name } of cols) {
    const tableCols = await prisma.$queryRawUnsafe<{ column_name: string }[]>(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
      table_name
    )
    const hasSource = tableCols.some((c) => c.column_name === "source")

    const rows = await prisma.$queryRawUnsafe<{ id: string; reference: string[]; source?: string | null }[]>(
      hasSource
        ? `SELECT id, reference, source FROM "${table_name}"
           WHERE EXISTS (SELECT 1 FROM unnest(reference) r WHERE r LIKE '%বোর্ড বই%')`
        : `SELECT id, reference FROM "${table_name}"
           WHERE EXISTS (SELECT 1 FROM unnest(reference) r WHERE r LIKE '%বোর্ড বই%')`
    )

    if (rows.length === 0) continue

    const payload = rows.map((row) => ({
      id: row.id,
      reference: row.reference.filter((r) => !r.includes("বোর্ড বই")),
      source: "বোর্ড বই",
    }))

    if (hasSource) {
      await prisma.$executeRawUnsafe(
        `UPDATE "${table_name}" AS t
         SET reference = v.reference,
             source = v.source
         FROM jsonb_to_recordset($1::jsonb) AS v(id text, reference text[], source text)
         WHERE t.id = v.id`,
        JSON.stringify(payload)
      )
    } else {
      await prisma.$executeRawUnsafe(
        `UPDATE "${table_name}" AS t
         SET reference = v.reference
         FROM jsonb_to_recordset($1::jsonb) AS v(id text, reference text[])
         WHERE t.id = v.id`,
        JSON.stringify(payload)
      )
    }

    totalUpdated += rows.length
    console.log(`  ${table_name}: moved ${rows.length} row(s) -> source = "বোর্ড বই", removed from reference[] (hasSource=${hasSource})`)
  }

  console.log(`\nTotal rows updated: ${totalUpdated}`)
}

main()
  .catch((err) => {
    console.error("Failed:", err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
