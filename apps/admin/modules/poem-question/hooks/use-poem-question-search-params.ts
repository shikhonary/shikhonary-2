import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const poemQuestionSortOptions = [
  "All",
  "newest",
  "oldest",
  "question_asc",
  "question_desc",
  "popularity",
] as const
export type PoemQuestionSortOption = (typeof poemQuestionSortOptions)[number]

export const poemQuestionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<PoemQuestionSortOption>(
    Array.from(poemQuestionSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function usePoemQuestionSearchParams() {
  return useQueryStates(poemQuestionSearchParamsParsers, {
    shallow: true,
  })
}
