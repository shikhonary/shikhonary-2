import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const unseenComprehensionSortOptions = [
  "All",
  "newest",
  "oldest",
  "title_asc",
  "title_desc",
] as const
export type UnseenComprehensionSortOption = (typeof unseenComprehensionSortOptions)[number]

export const unseenComprehensionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  subQuestionType: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<UnseenComprehensionSortOption>(
    Array.from(unseenComprehensionSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useUnseenComprehensionSearchParams() {
  return useQueryStates(unseenComprehensionSearchParamsParsers, {
    shallow: true,
  })
}
