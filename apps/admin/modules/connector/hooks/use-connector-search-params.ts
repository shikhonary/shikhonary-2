import { useQueryStates, parseAsString, parseAsInteger, parseAsStringEnum } from "nuqs"

export const connectorSortOptions = [
  "All",
  "newest",
  "oldest",
  "content_asc",
  "content_desc",
  "popularity",
] as const
export type ConnectorSortOption = (typeof connectorSortOptions)[number]

export const connectorSearchParamsParsers = {
  query: parseAsString.withDefault(""),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  difficulty: parseAsString.withDefault("All"),
  isActive: parseAsString.withDefault("All"),
  sort: parseAsStringEnum<ConnectorSortOption>(
    Array.from(connectorSortOptions)
  ).withDefault("All"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useConnectorSearchParams() {
  return useQueryStates(connectorSearchParamsParsers, {
    shallow: true,
  })
}
