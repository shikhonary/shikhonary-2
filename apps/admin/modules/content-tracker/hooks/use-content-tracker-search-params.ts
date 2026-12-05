import {
  useQueryStates,
  parseAsString,
  parseAsInteger,
  parseAsStringEnum,
} from "nuqs"

export const trackerTabOptions = ["matrix", "attachments", "quality"] as const
export type TrackerTabOption = (typeof trackerTabOptions)[number]

export const qualityEntityTypeOptions = [
  "ALL",
  "MCQ",
  "CQ",
  "CS",
  "SHORT_ANSWER",
] as const
export type QualityEntityTypeOption = (typeof qualityEntityTypeOptions)[number]

export const contentTrackerSearchParamsParsers = {
  tab: parseAsStringEnum<TrackerTabOption>(Array.from(trackerTabOptions)).withDefault("matrix"),
  classId: parseAsString.withDefault("All"),
  subjectId: parseAsString.withDefault("All"),
  chapterId: parseAsString.withDefault("All"),
  status: parseAsString.withDefault("All"),
  entityType: parseAsStringEnum<QualityEntityTypeOption>(
    Array.from(qualityEntityTypeOptions),
  ).withDefault("ALL"),
  page: parseAsInteger.withDefault(1),
  limit: parseAsInteger.withDefault(10),
}

export function useContentTrackerSearchParams() {
  return useQueryStates(contentTrackerSearchParamsParsers, {
    shallow: true,
  })
}
