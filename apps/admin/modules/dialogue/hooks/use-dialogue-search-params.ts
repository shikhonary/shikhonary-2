import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const dialogueSortOptions = [
  "All",
  "newest",
  "oldest",
  "title_asc",
  "title_desc",
  "popularity",
] as const
export type DialogueSortOption = (typeof dialogueSortOptions)[number]

export const dialogueSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<DialogueSortOption>(
    Array.from(dialogueSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useDialogueSearchParams() {
  return useQueryStates(dialogueSearchParamsParsers, {
    shallow: true,
  })
}
