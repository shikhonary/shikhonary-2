import { Prisma } from "../../generated/tenant/client"

/**
 * Explicit lowercase set of models in `packages/db/prisma/tenant/schema.prisma`
 * that define a `tenantId` column.
 *
 * Prisma 7's generated client does not expose runtime `Prisma.dmmf`, so relying
 * on `(Prisma as any).dmmf` silently bypassed row-level tenant scoping.
 */
const TENANT_SCOPED_MODELS = new Set<string>([
  "onlineexam",
  "omrverificationsession",
  "omrscanrecord",
  "questionpaperset",
  "questionpaperanswerkey",
])

function modelHasTenantId(modelName?: string): boolean {
  if (!modelName) return false
  return TENANT_SCOPED_MODELS.has(modelName.toLowerCase())
}

const READ_AND_MUTATE_WHERE_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
])

export const withTenant = (tenantId: string) =>
  Prisma.defineExtension((client) => {
    return client.$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }) {
            // Only inject/enforce tenantId if the model actually has a tenantId column
            if (!modelHasTenantId(model as string)) {
              return query(args)
            }

            if (READ_AND_MUTATE_WHERE_OPS.has(operation)) {
              const anyArgs = (args ?? {}) as any
              anyArgs.where = { ...anyArgs.where, tenantId }
              return query(anyArgs)
            }

            if (operation === "create") {
              const anyArgs = (args ?? {}) as any
              anyArgs.data = { ...anyArgs.data, tenantId }
              return query(anyArgs)
            }

            if (
              operation === "createMany" ||
              operation === "createManyAndReturn"
            ) {
              const anyArgs = (args ?? {}) as any
              if (Array.isArray(anyArgs.data)) {
                anyArgs.data = anyArgs.data.map((d: any) => ({
                  ...d,
                  tenantId,
                }))
              } else if (anyArgs.data) {
                anyArgs.data = { ...anyArgs.data, tenantId }
              }
              return query(anyArgs)
            }

            if (operation === "upsert") {
              const anyArgs = (args ?? {}) as any
              anyArgs.where = { ...anyArgs.where, tenantId }
              anyArgs.create = { ...anyArgs.create, tenantId }
              return query(anyArgs)
            }

            return query(args)
          },
        },
      },
    })
  })
