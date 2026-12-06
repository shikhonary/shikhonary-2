import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import type { ListModulesInput } from "@workspace/api"

export function useModulesList(input: ListModulesInput = { limit: 100 }) {
  return useQuery(trpc.module.list.queryOptions(input))
}

export function useModuleStats() {
  return useQuery(trpc.module.stats.queryOptions())
}

export function useCreateModule() {
  const queryClient = useQueryClient()
  return useMutation({
    ...trpc.module.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.module.pathFilter())
      queryClient.invalidateQueries(trpc.role.pathFilter())
    },
  })
}

export function useToggleModuleActive() {
  const queryClient = useQueryClient()
  return useMutation({
    ...trpc.module.toggleActive.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.module.pathFilter())
      queryClient.invalidateQueries(trpc.user.me.queryFilter())
    },
  })
}

export function useDeleteModule() {
  const queryClient = useQueryClient()
  return useMutation({
    ...trpc.module.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.module.pathFilter())
    },
  })
}

export function useSyncModuleCatalog() {
  const queryClient = useQueryClient()
  return useMutation({
    ...trpc.module.syncCatalog.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.module.pathFilter())
      queryClient.invalidateQueries(trpc.role.pathFilter())
    },
  })
}
