"use client"

import { useState, useMemo, useEffect, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { usePermissions } from "@/hooks/use-permissions"
import { toBengaliDigits } from "@workspace/utils"
import { cn } from "@workspace/ui/lib/utils"
import { ChevronDown, Search, X } from "lucide-react"
import { adminNavGroups } from "./nav-config"

interface SidebarNavListProps {
  isCollapsed?: boolean
  wrapLink?: (linkNode: ReactNode, key: string) => ReactNode
}

const QUESTION_BANK_GROUP = "প্রশ্নব্যাংক"

/**
 * Shared permission-filtered, searchable navigation list
 * used by both desktop `SideNav` and mobile `TopNav` drawer.
 * Only the Question Bank group (`প্রশ্নব্যাংক`) acts as a collapsible accordion.
 */
export function SidebarNavList({
  isCollapsed = false,
  wrapLink,
}: SidebarNavListProps) {
  const pathname = usePathname()
  const { can, isLoading } = usePermissions()
  const [searchQuery, setSearchQuery] = useState("")
  const [isQuestionBankOpen, setIsQuestionBankOpen] = useState(false)

  const isRouteActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`)

  const visibleGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    return adminNavGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (!can(item.module, "read")) return false
          if (!normalizedQuery) return true
          return (
            item.label.toLowerCase().includes(normalizedQuery) ||
            item.href.toLowerCase().includes(normalizedQuery) ||
            group.groupLabel.toLowerCase().includes(normalizedQuery)
          )
        }),
      }))
      .filter((group) => group.items.length > 0)
  }, [can, searchQuery])

  // Automatically expand Question Bank accordion when an item inside it is active
  useEffect(() => {
    const questionBankGroup = adminNavGroups.find(
      (group) => group.groupLabel === QUESTION_BANK_GROUP
    )
    if (
      questionBankGroup?.items.some((item) => isRouteActive(item.href))
    ) {
      setIsQuestionBankOpen(true)
    }
  }, [pathname])

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Quick Search (Expanded Mode) */}
      {!isCollapsed && (
        <div className="px-3 mb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="মেনু খুঁজুন..."
              className="w-full pl-8.5 pr-7 py-2 text-xs font-solaiman rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.03] text-slate-900 dark:text-foreground placeholder:text-slate-400 dark:placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-foreground cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <div className="flex-1 flex flex-col gap-2 overflow-y-auto px-2.5 py-2 select-none">
        {isLoading ? (
          <div className="space-y-2 px-1">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-9 w-full rounded-xl bg-slate-200/70 dark:bg-white/[0.06] animate-pulse"
              />
            ))}
          </div>
        ) : visibleGroups.length === 0 ? (
          !isCollapsed && (
            <div className="px-3 py-8 text-center font-solaiman text-xs text-slate-500 dark:text-muted-foreground">
              কোনো মেনু পাওয়া যায়নি
            </div>
          )
        ) : (
          visibleGroups.map((group) => {
            const isSearching = searchQuery.trim().length > 0
            const isAccordion = group.groupLabel === QUESTION_BANK_GROUP
            const isOpen =
              !isAccordion || isCollapsed || isSearching || isQuestionBankOpen
            const groupHasActive = group.items.some((item) =>
              isRouteActive(item.href)
            )

            return (
              <div key={group.groupLabel} className="flex flex-col gap-1">
                {!isCollapsed &&
                  (isAccordion ? (
                    <button
                      type="button"
                      onClick={() => setIsQuestionBankOpen((prev) => !prev)}
                      className={cn(
                        "w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold font-solaiman rounded-xl transition-colors cursor-pointer mt-1 first:mt-0",
                        groupHasActive
                          ? "text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20"
                          : "text-slate-500 dark:text-muted-foreground hover:text-slate-900 dark:hover:text-foreground hover:bg-slate-100/70 dark:hover:bg-white/[0.04]"
                      )}
                    >
                      <span className="truncate">{group.groupLabel}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded-md font-semibold",
                            groupHasActive
                              ? "bg-indigo-100/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                              : "bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400"
                          )}
                        >
                          {toBengaliDigits(group.items.length)}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            isOpen ? "rotate-0" : "-rotate-90"
                          )}
                        />
                      </span>
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 text-[11px] font-bold font-solaiman text-slate-500 dark:text-muted-foreground block mt-1.5 first:mt-0">
                      {group.groupLabel}
                    </span>
                  ))}

                {isOpen &&
                  group.items.map((item) => {
                    const isActive = isRouteActive(item.href)
                    const Icon = item.icon
                    const linkNode = (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={isCollapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-3 transition-all duration-200 border",
                          isCollapsed
                            ? "w-10 h-10 mx-auto justify-center rounded-xl"
                            : "px-3 py-2 rounded-xl",
                          isActive
                            ? "bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/40 font-bold shadow-2xs"
                            : "border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive && "text-indigo-600 dark:text-indigo-400"
                          )}
                        />
                        {!isCollapsed && (
                          <span className="font-solaiman text-sm font-semibold leading-snug whitespace-nowrap overflow-hidden text-ellipsis">
                            {item.label}
                          </span>
                        )}
                      </Link>
                    )

                    return wrapLink ? wrapLink(linkNode, item.href) : linkNode
                  })}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
