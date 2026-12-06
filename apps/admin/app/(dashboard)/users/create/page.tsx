import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { CreateUserPage } from "@/modules/user/pages/create-user-page"

export default async function CreateUserRoute() {
  await requireModuleAccess(MODULE_KEYS.USER, "create")
  return <CreateUserPage />
}
