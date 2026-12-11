import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListConnectorsInput,
  ConnectorsStatsInput,
} from "@workspace/api"

export function useConnectorList(input: ListConnectorsInput = { limit: 20 }) {
  return useQuery(trpc.connector.list.queryOptions(input))
}

export function useConnectorStats(input?: ConnectorsStatsInput) {
  return useSuspenseQuery(trpc.connector.stats.queryOptions(input))
}

export function useConnectorById(id: string, enabled = true) {
  return useQuery({
    ...trpc.connector.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateConnector() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
    },
  })
}

export function useUpdateConnector() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
    },
  })
}

export function useDeleteConnector() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
    },
  })
}

export function useBulkDeleteConnectors() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
    },
  })
}

export function useImportConnectors() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
    },
  })
}

export function useBulkToggleConnectorActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.connector.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.connector.pathFilter())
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
