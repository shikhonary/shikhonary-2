import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListTagQuestionsInput,
  TagQuestionsStatsInput,
} from "@workspace/api"

export function useTagQuestionList(input: ListTagQuestionsInput = { limit: 20 }) {
  return useQuery(trpc.tagQuestion.list.queryOptions(input))
}

export function useTagQuestionStats(input?: TagQuestionsStatsInput) {
  return useSuspenseQuery(trpc.tagQuestion.stats.queryOptions(input))
}

export function useTagQuestionById(id: string, enabled = true) {
  return useQuery({
    ...trpc.tagQuestion.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateTagQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
    },
  })
}

export function useUpdateTagQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
    },
  })
}

export function useDeleteTagQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
    },
  })
}

export function useBulkDeleteTagQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
    },
  })
}

export function useImportTagQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
    },
  })
}

export function useBulkToggleTagQuestionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.tagQuestion.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tagQuestion.pathFilter())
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
