import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const tagQuestionSortOptions = [
  "All",
  "newest",
  "oldest",
  "popularity",
] as const
export type TagQuestionSortOption = (typeof tagQuestionSortOptions)[number]

export const tagQuestionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<TagQuestionSortOption>(Array.from(tagQuestionSortOptions)).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useTagQuestionSearchParams() {
  return useQueryStates(tagQuestionSearchParamsParsers, {
    shallow: true,
  })
}
