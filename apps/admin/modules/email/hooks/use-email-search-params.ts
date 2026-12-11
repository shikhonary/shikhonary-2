import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const emailSortOptions = [
  "All",
  "newest",
  "oldest",
  "title_asc",
  "title_desc",
  "popularity",
] as const
export type EmailSortOption = (typeof emailSortOptions)[number]

export const emailSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  board: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<EmailSortOption>(Array.from(emailSortOptions)).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useEmailSearchParams() {
  return useQueryStates(emailSearchParamsParsers, {
    shallow: true,
  })
}
