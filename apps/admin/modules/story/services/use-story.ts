import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type { ListStoriesInput, StoriesStatsInput } from "@workspace/api"

export function useStoryList(input: ListStoriesInput = { limit: 20 }) {
  return useQuery(trpc.story.list.queryOptions(input))
}

export function useStoryStats(input?: StoriesStatsInput) {
  return useSuspenseQuery(trpc.story.stats.queryOptions(input))
}

export function useStoryById(id: string, enabled = true) {
  return useQuery({
    ...trpc.story.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateStory() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useUpdateStory() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useDeleteStory() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useBulkDeleteStories() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useImportStories() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useBulkToggleStoryActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.story.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.story.pathFilter())
    },
  })
}

export function useAcademicClassesForSelection() {
  return useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    select: (data) => data.academicClasses ?? [],
  })
}

export function useSubjectsForSelection(input?: { academicClassId?: string }) {
  const classId = input?.academicClassId === "All" ? undefined : input?.academicClassId
  return useQuery({
    ...trpc.academicSubject.list.queryOptions({
      limit: 100,
      classId,
    }),
    select: (data) => data.academicSubjects ?? [],
  })
}

export function useChaptersForSelection(input?: { subjectId?: string }) {
  const subjectId = input?.subjectId === "All" ? undefined : input?.subjectId
  return useQuery({
    ...trpc.academicChapter.list.queryOptions({
      limit: 100,
      subjectId,
    }),
    enabled: Boolean(subjectId),
    select: (data) => data.academicChapters ?? [],
  })
}
