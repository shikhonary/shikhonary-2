"use client"

import { Button } from "@workspace/ui/components/button"
import { MODULE_KEYS } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { Plus } from "lucide-react"
import { useCreateRoleModalStore } from "../store/use-create-role-modal-store"

export function RoleListHeader() {
  const openModal = useCreateRoleModalStore((state) => state.openModal)

  return (
    <section className="mb-6 sm:mb-8 flex flex-col justify-between gap-4 sm:gap-6 md:flex-row md:items-end">
      <div>
        <h2 className="mb-1 font-headline text-2xl sm:text-3xl font-extrabold text-primary md:text-4xl">
          রোল ও অনুমতি ব্যবস্থাপনা
        </h2>
        <p className="max-w-2xl  text-xs sm:text-sm md:text-base leading-relaxed text-muted-foreground">
          সিস্টেমের রোল এবং অ্যাডমিন পোর্টালের মডিউলভিত্তিক অনুমতি পরিচালনা করুন।
        </p>
      </div>
      <PermissionGate module={MODULE_KEYS.ROLE} action="create">
        <Button
          onClick={openModal}
          className="group relative w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 sm:py-3 font-headline text-sm sm:text-base font-bold text-white shadow-sm hover:shadow-md hover:shadow-primary/20 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 hover:bg-primary hover:text-white h-auto normal-case tracking-normal cursor-pointer overflow-hidden"
        >
          <Plus className="h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-300 ease-out group-hover:rotate-90 group-hover:scale-110" />
          <span className="relative z-10">নতুন রোল যোগ করুন</span>
        </Button>
      </PermissionGate>
    </section>
  )
}
