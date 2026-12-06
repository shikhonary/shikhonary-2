import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { trpc, HydrateClient } from "@/trpc/server"
import { getQueryClient } from "@/trpc/query-client"
import { QuestionTypeListPage } from "@/modules/question-type/pages/question-type-list-page"

export default async function QuestionTypesPage() {
  await requireModuleAccess(MODULE_KEYS.QUESTION_TYPE, "read")
  const queryClient = getQueryClient()
  void queryClient.prefetchQuery(trpc.questionType.list.queryOptions({ limit: 20 }))

  return (
    <HydrateClient>
      <QuestionTypeListPage />
    </HydrateClient>
  )
}
