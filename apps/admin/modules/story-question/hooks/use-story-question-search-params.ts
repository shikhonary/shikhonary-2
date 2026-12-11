import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const storyQuestionSortOptions = [
  "All",
  "newest",
  "oldest",
  "question_asc",
  "question_desc",
  "popularity",
] as const
export type StoryQuestionSortOption = (typeof storyQuestionSortOptions)[number]

export const storyQuestionSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<StoryQuestionSortOption>(
    Array.from(storyQuestionSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useStoryQuestionSearchParams() {
  return useQueryStates(storyQuestionSearchParamsParsers, {
    shallow: true,
  })
}
