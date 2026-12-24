import { config } from "dotenv"
import { resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/main/client.js"
import { normalizeReferences } from "../../utils/src/helpers/reference.ts"

config({ path: resolve(import.meta.dirname, "../../../.env") })
config({ path: resolve(import.meta.dirname, "../.env") })
config()

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("MAIN_DATABASE_URL or DATABASE_URL is not set in environment.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run")
  console.log(`\n━━━ Global Question Reference Normalization (${isDryRun ? "DRY RUN" : "LIVE UPDATE"}) ━━━\n`)

  const cols = await prisma.$queryRawUnsafe<{ table_name: string }[]>(
    `SELECT table_name FROM information_schema.columns
     WHERE table_schema = 'public' AND column_name = 'reference' AND data_type = 'ARRAY'
     ORDER BY table_name`
  )

  let grandTotalRowsScanned = 0
  let grandTotalRowsUpdated = 0
  const sampleDiffs: { table: string; before: string[]; after: string[] }[] = []

  for (const { table_name } of cols) {
    const rows = await prisma.$queryRawUnsafe<{ id: string; reference: string[] }[]>(
      `SELECT id, reference FROM "${table_name}" WHERE array_length(reference, 1) > 0`
    )
    if (rows.length === 0) continue

    grandTotalRowsScanned += rows.length
    const toUpdate: { id: string; before: string[]; after: string[] }[] = []

    for (const row of rows) {
      const before = Array.isArray(row.reference) ? row.reference : []
      const after = normalizeReferences(before, {
        boardStyle: "short",
        stripSchoolAddress: "keep-district",
      })
      if (!arraysEqual(before, after)) {
        toUpdate.push({ id: row.id, before, after })
        if (sampleDiffs.length < 25) {
          sampleDiffs.push({ table: table_name, before, after })
        }
      }
    }

    if (toUpdate.length === 0) continue
    grandTotalRowsUpdated += toUpdate.length
    console.log(`  ${table_name}: ${toUpdate.length} / ${rows.length} rows to normalize`)

    if (!isDryRun) {
      // Single-query bulk update per 500-row chunk using jsonb_to_recordset
      const CHUNK_SIZE = 500
      for (let i = 0; i < toUpdate.length; i += CHUNK_SIZE) {
        const chunk = toUpdate.slice(i, i + CHUNK_SIZE).map((item) => ({
          id: item.id,
          reference: item.after,
        }))
        await prisma.$executeRawUnsafe(
          `UPDATE "${table_name}" AS t
           SET reference = v.reference
           FROM jsonb_to_recordset($1::jsonb) AS v(id text, reference text[])
           WHERE t.id = v.id`,
          JSON.stringify(chunk),
        )
      }
    }
  }

  console.log(`\nTotal rows scanned: ${grandTotalRowsScanned}`)
  console.log(`Total rows ${isDryRun ? "needing normalization" : "normalized"}: ${grandTotalRowsUpdated}`)

  if (sampleDiffs.length > 0) {
    console.log("\n=== Sample Transformations ===")
    for (const s of sampleDiffs.slice(0, 20)) {
      console.log(`  [${s.table}] ${JSON.stringify(s.before)}  -->  ${JSON.stringify(s.after)}`)
    }
  }
}

main()
  .catch((err) => {
    console.error("Normalization failed:", err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
