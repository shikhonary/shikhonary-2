"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import { authClient } from "@workspace/auth/client"
import { cn } from "@workspace/ui/lib/utils"
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
} from "lucide-react"
import { SidebarNavList } from "./sidebar-nav-list"

interface SideNavProps {
  isCollapsed?: boolean
  onToggle?: () => void
}

export function SideNav({ isCollapsed = false, onToggle }: SideNavProps) {
  const queryClient = useQueryClient()
  const { unregisterDeviceToken } = useNotifications()

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("shikhonary_signing_out", "true")
    }
    try {
      await unregisterDeviceToken()
    } catch {
      // Ignore if device token unregister fails
    }
    queryClient.clear()
    await authClient.signOut()
    window.location.href = "/auth/sign-in"
  }

  return (
    <nav
      className={cn(
        "h-screen fixed left-0 top-0 bg-card border-r border-slate-200/80 dark:border-white/[0.08] shadow-xs hidden md:flex flex-col py-4 z-50 transition-all duration-300 font-solaiman",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 mb-3",
          isCollapsed ? "justify-center" : "justify-between"
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <GraduationCap className="w-5 h-5" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <h1 className="font-solaiman text-base font-extrabold text-slate-900 dark:text-foreground leading-tight truncate">
                শিক্ষণারী
              </h1>
              <p className="font-solaiman text-slate-500 dark:text-muted-foreground text-[11px] truncate">
                অ্যাডমিন প্যানেল
              </p>
            </div>
          )}
        </div>

        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            className="p-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-muted-foreground hover:text-slate-900 dark:hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            title={isCollapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Shared Navigation Links */}
      <SidebarNavList isCollapsed={isCollapsed} />

      {/* CTA & Footer */}
      <div className="mt-auto flex flex-col gap-2 px-3 pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={handleSignOut}
          title={isCollapsed ? "লগআউট" : undefined}
          className={cn(
            "flex items-center gap-3 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 rounded-xl py-2 transition-all duration-200 cursor-pointer",
            isCollapsed ? "justify-center px-2" : "px-3"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCollapsed && (
            <span className="font-solaiman text-sm font-semibold">লগআউট</span>
          )}
        </button>
      </div>
    </nav>
  )
}
