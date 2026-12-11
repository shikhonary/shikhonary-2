import { useMutation, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type {
  ListStoryQuestionsInput,
  StoryQuestionsStatsInput,
} from "@workspace/api"

export function useStoryQuestionList(input: ListStoryQuestionsInput = { limit: 20 }) {
  return useQuery(trpc.storyQuestion.list.queryOptions(input))
}

export function useStoryQuestionStats(input?: StoryQuestionsStatsInput) {
  return useSuspenseQuery(trpc.storyQuestion.stats.queryOptions(input))
}

export function useStoryQuestionById(id: string, enabled = true) {
  return useQuery({
    ...trpc.storyQuestion.byId.queryOptions({ id }),
    enabled: Boolean(id) && enabled,
  })
}

export function useCreateStoryQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
    },
  })
}

export function useUpdateStoryQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.update.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
    },
  })
}

export function useDeleteStoryQuestion() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
    },
  })
}

export function useBulkDeleteStoryQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.bulkDelete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
    },
  })
}

export function useImportStoryQuestions() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.import.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
    },
  })
}

export function useBulkToggleStoryQuestionActive() {
  const queryClient = useQueryClient()

  return useMutation({
    ...trpc.storyQuestion.bulkToggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.storyQuestion.pathFilter())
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
