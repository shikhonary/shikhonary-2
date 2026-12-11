import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const shortQuestionSortOptions = [
  "All",
  "newest",
  "oldest",
  "question_asc",
  "question_desc",
] as const
export type ShortQuestionSortOption = (typeof shortQuestionSortOptions)[number]

export const shortQuestionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  board: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<ShortQuestionSortOption>(Array.from(shortQuestionSortOptions)).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useShortQuestionSearchParams() {
  return useQueryStates(shortQuestionSearchParamsParsers, {
    shallow: true,
  })
}
