import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListAppropriatePrepositionsInput,
  AppropriatePrepositionsStatsInput,
} from "@workspace/api"

export function useAppropriatePrepositionList(input: ListAppropriatePrepositionsInput = { limit: 20 }) {
  return useQuery(trpc.appropriatePreposition.list.queryOptions(input))
}

export function useAppropriatePrepositionStats(input?: AppropriatePrepositionsStatsInput) {
  return useSuspenseQuery(trpc.appropriatePreposition.stats.queryOptions(input))
}

export function useAppropriatePrepositionById(id: string, enabled = true) {
  return useQuery({
    ...trpc.appropriatePreposition.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateAppropriatePreposition() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
    },
  })
}

export function useUpdateAppropriatePreposition() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
    },
  })
}

export function useDeleteAppropriatePreposition() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
    },
  })
}

export function useBulkDeleteAppropriatePrepositions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
    },
  })
}

export function useImportAppropriatePrepositions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
    },
  })
}

export function useBulkToggleAppropriatePrepositionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.appropriatePreposition.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.appropriatePreposition.pathFilter())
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
