import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListSuffixPrefixesInput,
  SuffixPrefixesStatsInput,
} from "@workspace/api"

export function useSuffixPrefixList(input: ListSuffixPrefixesInput = { limit: 20 }) {
  return useQuery(trpc.suffixPrefix.list.queryOptions(input))
}

export function useSuffixPrefixStats(input?: SuffixPrefixesStatsInput) {
  return useSuspenseQuery(trpc.suffixPrefix.stats.queryOptions(input))
}

export function useSuffixPrefixById(id: string, enabled = true) {
  return useQuery({
    ...trpc.suffixPrefix.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateSuffixPrefix() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
    },
  })
}

export function useUpdateSuffixPrefix() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
    },
  })
}

export function useDeleteSuffixPrefix() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
    },
  })
}

export function useBulkDeleteSuffixPrefixes() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
    },
  })
}

export function useImportSuffixPrefixes() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
    },
  })
}

export function useBulkToggleSuffixPrefixActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.suffixPrefix.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.suffixPrefix.pathFilter())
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
