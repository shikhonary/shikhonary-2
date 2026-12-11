import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const appropriatePrepositionSortOptions = [
  "All",
  "newest",
  "oldest",
  "content_asc",
  "content_desc",
  "popularity",
] as const
export type AppropriatePrepositionSortOption = (typeof appropriatePrepositionSortOptions)[number]

export const appropriatePrepositionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<AppropriatePrepositionSortOption>(
    Array.from(appropriatePrepositionSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useAppropriatePrepositionSearchParams() {
  return useQueryStates(appropriatePrepositionSearchParamsParsers, {
    shallow: true,
  })
}
