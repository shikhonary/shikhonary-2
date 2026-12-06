import { MODULE_KEYS } from "@workspace/utils"
import { requireModuleAccess } from "@/lib/rbac-guard"
import { UserManagementPage } from "@/modules/user/pages/user-management-page"

export default async function UsersPage() {
  await requireModuleAccess(MODULE_KEYS.USER, "read")
  return <UserManagementPage />
}
