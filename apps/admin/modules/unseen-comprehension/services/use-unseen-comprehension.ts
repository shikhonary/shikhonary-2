import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListUnseenComprehensionsInput,
  UnseenComprehensionStatsInput,
} from "@workspace/api"

export function useUnseenComprehensionList(input: ListUnseenComprehensionsInput = { limit: 20 }) {
  return useQuery(trpc.unseenComprehension.list.queryOptions(input))
}

export function useUnseenComprehensionStats(input?: UnseenComprehensionStatsInput) {
  return useSuspenseQuery(trpc.unseenComprehension.stats.queryOptions(input))
}

export function useUnseenComprehensionById(id: string, enabled = true) {
  return useQuery({
    ...trpc.unseenComprehension.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateUnseenComprehension() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useUpdateUnseenComprehension() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useDeleteUnseenComprehension() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useBulkDeleteUnseenComprehensions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useToggleUnseenComprehensionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.toggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useBulkToggleUnseenComprehensionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
    },
  })
}

export function useImportUnseenComprehensions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.unseenComprehension.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.unseenComprehension.pathFilter())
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
