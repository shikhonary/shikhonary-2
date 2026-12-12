import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const storySortOptions = [
  "All",
  "newest",
  "oldest",
  "title_asc",
  "title_desc",
  "popularity",
] as const
export type StorySortOption = (typeof storySortOptions)[number]

export const storySearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<StorySortOption>(
    Array.from(storySortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useStorySearchParams() {
  return useQueryStates(storySearchParamsParsers, {
    shallow: true,
  })
}
