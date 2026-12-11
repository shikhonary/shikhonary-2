import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListPoemQuestionsInput,
  PoemQuestionsStatsInput,
} from "@workspace/api"

export function usePoemQuestionList(input: ListPoemQuestionsInput = { limit: 20 }) {
  return useQuery(trpc.poemQuestion.list.queryOptions(input))
}

export function usePoemQuestionStats(input?: PoemQuestionsStatsInput) {
  return useSuspenseQuery(trpc.poemQuestion.stats.queryOptions(input))
}

export function usePoemQuestionById(id: string, enabled = true) {
  return useQuery({
    ...trpc.poemQuestion.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreatePoemQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
    },
  })
}

export function useUpdatePoemQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
    },
  })
}

export function useDeletePoemQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
    },
  })
}

export function useBulkDeletePoemQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
    },
  })
}

export function useImportPoemQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
    },
  })
}

export function useBulkTogglePoemQuestionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.poemQuestion.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.poemQuestion.pathFilter())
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
