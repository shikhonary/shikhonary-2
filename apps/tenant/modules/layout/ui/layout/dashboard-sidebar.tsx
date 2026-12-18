"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
} from "lucide-react"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { authClient } from "@workspace/auth/client"
import {
  useTenant,
  useTenantRole,
} from "@/modules/layout/ui/components/tenant-provider"
import { TenantLogo } from "@/modules/layout/ui/components/tenant-logo"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"
import { getDashboardNavGroups, isNavRouteActive } from "./sidebar-nav-config"

interface DashboardSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  collapsed,
  onToggle,
}) => {
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const { tenant, user } = useTenant()
  const {
    role,
    isAdmin,
    canManageBilling,
    canManageBranding,
    canManageMembers,
  } = useTenantRole()
  const { unregisterDeviceToken } = useNotifications()

  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({
    "/question-papers": true,
  })

  useEffect(() => {
    if (pathname.startsWith("/question-papers")) {
      setOpenSubMenus((prev) => ({ ...prev, "/question-papers": true }))
    }
    if (pathname.startsWith("/team")) {
      setOpenSubMenus((prev) => ({ ...prev, "/team": true }))
    }
  }, [pathname])

  const toggleSubMenu = (href: string) => {
    setOpenSubMenus((prev) => ({ ...prev, [href]: !prev[href] }))
  }

  const handleLogout = async () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("shikhonary_signing_out", "true")
    }
    try {
      await unregisterDeviceToken()
    } catch {
      // Ignore if unregister fails
    }
    queryClient.cancelQueries()
    queryClient.setDefaultOptions({
      queries: { enabled: false, retry: false },
    })
    await authClient.signOut()
    window.location.href = "/auth/sign-in"
  }

  const isActive = (url: string) => isNavRouteActive(pathname, url)
  const isExactActive = (url: string) => pathname === url

  const roleLabel =
    role === "OWNER"
      ? "প্রতিষ্ঠান প্রধান"
      : role === "ADMIN"
      ? "অ্যাডমিন"
      : role === "TEACHER"
      ? "শিক্ষক"
      : "অপারেটর"

  const navGroups = getDashboardNavGroups({
    isAdmin,
    canManageBilling,
    canManageBranding,
    canManageMembers,
  })

  return (
    <TooltipProvider delayDuration={100}>
      <nav
        className={cn(
          "h-screen fixed left-0 top-0 bg-card border-r border-border/70 hidden md:flex flex-col z-30 transition-all duration-300",
          collapsed ? "w-20" : "w-64"
        )}
      >
        {/* 1. Brand Header & Collapse Toggle */}
        <div
          className={cn(
            "h-16 flex items-center px-3.5 border-b border-border/60 shrink-0 relative",
            collapsed ? "justify-center" : "justify-between gap-2"
          )}
        >
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="size-10 rounded-xl overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 cursor-pointer p-1">
                  <TenantLogo src={tenant.logo} alt={tenant.name} />
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs font-semibold">
                <p>{tenant.nameBn || tenant.name}</p>
                <p className="text-xs text-muted-foreground font-normal">
                  শিখনারী পোর্টাল
                </p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="size-9 rounded-xl overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 p-1">
                <TenantLogo src={tenant.logo} alt={tenant.name} />
              </div>
              <div className="min-w-0 flex-1">
                <h1
                  className="text-sm font-bold text-foreground leading-tight truncate tracking-normal"
                  title={tenant.nameBn || tenant.name}
                >
                  {tenant.nameBn || tenant.name}
                </h1>
                <p className="text-xs text-muted-foreground leading-tight truncate mt-0.5">
                  শিখনারী পোর্টাল
                </p>
              </div>
            </div>
          )}

          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className={cn(
                "size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0",
                collapsed
                  ? "absolute -right-3.5 top-1/2 -translate-y-1/2 bg-card border border-border/70 shadow-xs z-20"
                  : ""
              )}
              title={collapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
              aria-label={collapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
            >
              {collapsed ? (
                <ChevronRight className="size-3.5" />
              ) : (
                <ChevronLeft className="size-4" />
              )}
            </button>
          )}
        </div>

        {/* 2. Primary CTA */}
        <div className="px-2.5 pt-3 pb-1 shrink-0">
          {!collapsed ? (
            <Button
              asChild
              className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Link href="/question-papers/create">
                <Plus className="size-4 mr-1.5" />
                <span>নতুন প্রশ্নপত্র তৈরি</span>
              </Link>
            </Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  size="icon"
                  className="size-11 mx-auto rounded-xl cursor-pointer flex items-center justify-center"
                >
                  <Link
                    href="/question-papers/create"
                    aria-label="নতুন প্রশ্নপত্র তৈরি"
                  >
                    <Plus className="size-4.5" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs font-semibold">
                নতুন প্রশ্নপত্র তৈরি
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* 3. Navigation Groups */}
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto px-2.5 py-2 select-none no-scrollbar">
          {navGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="flex flex-col gap-1">
              {!collapsed && (
                <span className="px-3 py-1.5 text-xs font-semibold text-muted-foreground/80 block mt-1 first:mt-0 tracking-normal">
                  {group.groupLabel}
                </span>
              )}
              {group.items.map((item) => {
                const active = isActive(item.href)
                const hasSubItems = item.subItems && item.subItems.length > 0
                const isSubMenuOpen = !!openSubMenus[item.href]
                const Icon = item.icon

                const linkContent = (
                  <div key={item.href} className="flex flex-col">
                    <div
                      className={cn(
                        "group relative flex items-center gap-3 px-3 py-2.5 min-h-10 rounded-xl transition-colors cursor-pointer",
                        active
                          ? "bg-primary/15 text-primary font-bold"
                          : "text-foreground/85 hover:text-foreground hover:bg-muted/70 font-semibold",
                        collapsed ? "justify-center px-0 size-11 mx-auto" : ""
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
                      )}

                      <Link
                        href={item.href}
                        className="flex items-center gap-3 flex-1 min-w-0"
                      >
                        <Icon
                          className={cn(
                            "size-4.5 shrink-0 transition-colors",
                            active
                              ? "text-primary"
                              : "text-foreground/70 group-hover:text-primary"
                          )}
                        />
                        {!collapsed && (
                          <span className="text-sm leading-snug truncate tracking-normal flex-1">
                            {item.label}
                          </span>
                        )}
                      </Link>

                      {!collapsed && hasSubItems && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            toggleSubMenu(item.href)
                          }}
                          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                          aria-label="সাব-মেনু টগল করুন"
                        >
                          <ChevronDown
                            className={cn(
                              "size-3.5 transition-transform duration-200",
                              isSubMenuOpen && "rotate-180"
                            )}
                          />
                        </button>
                      )}
                    </div>

                    {!collapsed && hasSubItems && isSubMenuOpen && (
                      <div className="ml-5 pl-3 border-l border-border/60 my-1 space-y-1">
                        {item.subItems!.map((sub) => {
                          const subActive = isExactActive(sub.href)
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              className={cn(
                                "flex items-center px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer",
                                subActive
                                  ? "text-primary font-bold bg-primary/12"
                                  : "text-foreground/75 hover:text-foreground hover:bg-muted/60 font-medium"
                              )}
                            >
                              <span className="truncate">{sub.label}</span>
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )

                if (collapsed) {
                  return (
                    <Tooltip key={item.href}>
                      <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                      <TooltipContent
                        side="right"
                        sideOffset={10}
                        className="text-xs font-semibold"
                      >
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  )
                }

                return linkContent
              })}
            </div>
          ))}
        </div>

        {/* 4. Compact User Footer */}
        <div className="mt-auto p-2.5 border-t border-border/60 bg-muted/15">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Avatar className="size-8 rounded-xl border border-border/70 shrink-0">
                  <AvatarFallback className="text-xs font-bold bg-primary/15 text-primary rounded-xl">
                    {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {user.name ?? "ইনস্টিটিউট অ্যাডমিন"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {roleLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer shrink-0"
                title="লগ আউট"
                aria-label="লগ আউট"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Avatar className="size-8 rounded-xl border border-border/70 cursor-pointer">
                    <AvatarFallback className="text-xs font-bold bg-primary/15 text-primary rounded-xl">
                      {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={10} className="text-xs">
                  <p className="font-semibold">
                    {user.name ?? "ইনস্টিটিউট অ্যাডমিন"}
                  </p>
                  <p className="text-muted-foreground">{roleLabel}</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    aria-label="লগ আউট"
                  >
                    <LogOut className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={10} className="text-xs">
                  লগ আউট
                </TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
      </nav>
    </TooltipProvider>
  )
}
