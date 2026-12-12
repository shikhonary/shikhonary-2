import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type { ListDialoguesInput, DialoguesStatsInput } from "@workspace/api"

export function useDialogueList(input: ListDialoguesInput = { limit: 20 }) {
  return useQuery(trpc.dialogue.list.queryOptions(input))
}

export function useDialogueStats(input?: DialoguesStatsInput) {
  return useSuspenseQuery(trpc.dialogue.stats.queryOptions(input))
}

export function useDialogueById(id: string, enabled = true) {
  return useQuery({
    ...trpc.dialogue.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateDialogue() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
    },
  })
}

export function useUpdateDialogue() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
    },
  })
}

export function useDeleteDialogue() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
    },
  })
}

export function useBulkDeleteDialogues() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
    },
  })
}

export function useImportDialogues() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
    },
  })
}

export function useBulkToggleDialogueActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.dialogue.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.dialogue.pathFilter())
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
