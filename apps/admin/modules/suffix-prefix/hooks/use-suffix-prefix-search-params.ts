import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const suffixPrefixSortOptions = [
  "All",
  "newest",
  "oldest",
  "content_asc",
  "content_desc",
  "popularity",
] as const
export type SuffixPrefixSortOption = (typeof suffixPrefixSortOptions)[number]

export const suffixPrefixSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<SuffixPrefixSortOption>(Array.from(suffixPrefixSortOptions)).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useSuffixPrefixSearchParams() {
  return useQueryStates(suffixPrefixSearchParamsParsers, {
    shallow: true,
  })
}
