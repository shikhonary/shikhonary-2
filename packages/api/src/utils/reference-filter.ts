import {
  buildBoardReferenceFilter,
  categorizeReference,
  isIgnoredReference,
} from "@workspace/utils"

interface ReferenceReadableDelegate {
  findMany: (args: any) => Promise<Array<{ reference?: string[] | null }>>
}

/**
 * Resolves a Prisma `reference` filter (`{ has }` or `{ hasSome }`) for any
 * reference filter value, supporting both zero-query board presets
 * (`BOARD_ALL`, `BOARD_YEAR:২০২৬`, `BOARD_NO_YEAR`) and dynamic category
 * presets (`SCHOOL_ALL`, `CADET_ALL`, `OTHER_EXAM_ALL`).
 */
export async function resolveReferenceFilter(
  modelDelegate: ReferenceReadableDelegate,
  filterValue: string,
  scopeWhere?: Record<string, any>,
): Promise<{ has: string } | { hasSome: string[] }> {
  const trimmed = filterValue.normalize("NFC").trim()

  if (
    trimmed === "SCHOOL_ALL" ||
    trimmed === "CADET_ALL" ||
    trimmed === "OTHER_EXAM_ALL"
  ) {
    const scopedFilter: Record<string, any> = {
      NOT: { reference: { equals: [] } },
    }
    if (scopeWhere?.subjectId) scopedFilter.subjectId = scopeWhere.subjectId
    if (scopeWhere?.chapterId) scopedFilter.chapterId = scopeWhere.chapterId
    if (scopeWhere?.academicChapterId) {
      scopedFilter.academicChapterId = scopeWhere.academicChapterId
    }
    if (scopeWhere?.subject) scopedFilter.subject = scopeWhere.subject

    const rows = await modelDelegate.findMany({
      where: scopedFilter,
      select: { reference: true },
    })

    const matched = new Set<string>()
    for (const row of rows) {
      for (const ref of row.reference || []) {
        if (!ref || isIgnoredReference(ref)) continue
        const cat = categorizeReference(ref)
        if (trimmed === "SCHOOL_ALL" && cat === "SCHOOL") {
          matched.add(ref)
        } else if (trimmed === "CADET_ALL" && cat === "CADET") {
          matched.add(ref)
        } else if (
          trimmed === "OTHER_EXAM_ALL" &&
          cat !== "BOARD" &&
          cat !== "CADET" &&
          cat !== "SCHOOL"
        ) {
          matched.add(ref)
        }
      }
    }

    if (matched.size === 0) {
      return { has: "__NO_MATCHING_REFERENCE__" }
    }
    return { hasSome: Array.from(matched) }
  }

  return buildBoardReferenceFilter(trimmed)
}
