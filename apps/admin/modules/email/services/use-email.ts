import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListEmailsInput,
  EmailStatsInput,
  EmailBoardYearsInput,
} from "@workspace/api"

export function useEmailList(input: ListEmailsInput = { limit: 20 }) {
  return useQuery(trpc.email.list.queryOptions(input))
}

export function useEmailStats(input?: EmailStatsInput) {
  return useSuspenseQuery(trpc.email.stats.queryOptions(input))
}

export function useEmailBoardYears(input?: EmailBoardYearsInput) {
  return useQuery(trpc.email.boardYears.queryOptions(input))
}

export function useEmailById(id: string, enabled = true) {
  return useQuery({
    ...trpc.email.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useUpdateEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useDeleteEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useBulkDeleteEmails() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useToggleEmailActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.toggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useBulkToggleEmailActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
    },
  })
}

export function useImportEmails() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.email.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.email.pathFilter())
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
