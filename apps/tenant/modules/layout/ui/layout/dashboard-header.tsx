"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { authClient } from "@workspace/auth/client"
import {
  useTenant,
  useTenantRole,
} from "@/modules/layout/ui/components/tenant-provider"
import { TenantLogo } from "@/modules/layout/ui/components/tenant-logo"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import {
  Menu,
  LogOut,
  Settings,
  Coins,
  Plus,
  Search,
  Share2,
  Sparkles,
} from "lucide-react"
import { getDashboardNavGroups, isNavRouteActive } from "./sidebar-nav-config"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@workspace/ui/components/sheet"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@workspace/ui/components/dropdown-menu"
import { useCreditBalance } from "@/modules/subscription-plan/services/use-subscription"
import { CreditRechargeModal } from "@/modules/subscription-plan/ui/components/credits/credit-recharge-modal"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import { NotificationBell } from "@/modules/notification/ui/notification-bell"
import { GlobalCommandPalette } from "@/modules/layout/ui/components/global-command-palette"

export function DashboardHeader() {
  const { user, membership, tenant } = useTenant()
  const { isAdmin, canManageBilling, canManageBranding, canManageMembers } =
    useTenantRole()
  const pathname = usePathname()
  const queryClient = useQueryClient()
  const { unregisterDeviceToken } = useNotifications()

  const [isRechargeModalOpen, setIsRechargeModalOpen] = React.useState(false)
  const [isCommandOpen, setIsCommandOpen] = React.useState(false)

  const { data: creditData, isLoading: isCreditLoading } = useCreditBalance()
  const creditBalance = creditData?.creditBalance ?? 0

  const handleSignOut = async () => {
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

  const getFirstLetter = () => {
    if (user?.name) return user.name.trim().charAt(0).toUpperCase()
    if (user?.email) return user.email.trim().charAt(0).toUpperCase()
    return "U"
  }

  const isActive = (url: string) => isNavRouteActive(pathname, url)

  const navGroups = getDashboardNavGroups({
    isAdmin,
    canManageBilling,
    canManageBranding,
    canManageMembers,
  })

  const institutionDisplayName = tenant.nameBn || tenant.name
  const roleLabel =
    membership.role === "OWNER"
      ? "প্রতিষ্ঠান প্রধান"
      : membership.role === "ADMIN"
      ? "অ্যাডমিন কোঅর্ডিনেটর"
      : membership.role === "TEACHER"
      ? "শিক্ষক"
      : membership.role === "OPERATOR"
      ? "কম্পিউটার অপারেটর"
      : membership.role

  return (
    <>
      <header className="w-full min-w-0 h-16 sticky top-0 bg-card/95 backdrop-blur-md border-b border-border/70 z-40 px-4 sm:px-6">
        <div className="w-full min-w-0 max-w-7xl mx-auto h-full flex justify-between items-center gap-3">
          {/* Left: Mobile Drawer Trigger + Brand (Mobile) OR Global Search Bar (Desktop) */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Sheet>
              <SheetTrigger asChild>
                <button
                  id="mobile-navigation-trigger"
                  type="button"
                  className="md:hidden size-9 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer shrink-0"
                  aria-label="মেনু খুলুন"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-[280px] p-0 flex flex-col h-[100dvh] bg-card border-r border-border/70"
              >
                <SheetHeader className="h-16 px-4 border-b border-border/60 flex flex-row items-center gap-3 shrink-0 space-y-0">
                  <div className="size-9 rounded-xl overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 p-1">
                    <TenantLogo src={tenant.logo} alt={tenant.name} />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <SheetTitle className="text-sm font-bold text-foreground leading-tight truncate tracking-normal">
                      {institutionDisplayName}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground truncate mt-0.5">
                      শিখনারী পোর্টাল
                    </SheetDescription>
                  </div>
                </SheetHeader>

                <div className="px-3 pt-3 pb-1 shrink-0">
                  <SheetClose asChild>
                    <Link
                      href="/question-papers/create"
                      className="w-full h-10 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground font-semibold text-xs gap-1.5 cursor-pointer flex items-center justify-center transition-colors"
                    >
                      <Plus className="size-4" />
                      <span>নতুন প্রশ্নপত্র তৈরি</span>
                    </Link>
                  </SheetClose>
                </div>

                <div className="flex-1 overflow-y-auto px-2.5 py-2 select-none flex flex-col gap-3.5 no-scrollbar">
                  {navGroups.map((group, groupIdx) => (
                    <div key={groupIdx} className="flex flex-col gap-1">
                      <span className="px-3 py-1.5 text-xs font-semibold text-muted-foreground/80 block">
                        {group.groupLabel}
                      </span>
                      {group.items.map((item) => {
                        const active = isActive(item.href)
                        const Icon = item.icon
                        return (
                          <div key={item.href} className="flex flex-col">
                            <SheetClose asChild>
                              <Link
                                href={item.href}
                                className={`group flex items-center gap-3 px-3 py-2.5 min-h-10 rounded-xl transition-colors cursor-pointer ${
                                  active
                                    ? "bg-primary/15 text-primary font-bold"
                                    : "text-foreground/85 hover:text-foreground hover:bg-muted/70 font-semibold"
                                }`}
                              >
                                <Icon
                                  className={`size-4.5 shrink-0 transition-colors ${
                                    active
                                      ? "text-primary"
                                      : "text-foreground/70 group-hover:text-primary"
                                  }`}
                                />
                                <span className="text-sm truncate">
                                  {item.label}
                                </span>
                              </Link>
                            </SheetClose>
                            {item.subItems && item.subItems.length > 0 && (
                              <div className="ml-5 pl-3 border-l border-border/60 my-1 space-y-1">
                                {item.subItems.map((sub) => {
                                  const subActive = pathname === sub.href
                                  return (
                                    <SheetClose asChild key={sub.href}>
                                      <Link
                                        href={sub.href}
                                        className={`flex items-center px-3 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                                          subActive
                                            ? "text-primary font-bold bg-primary/12"
                                            : "text-foreground/75 hover:text-foreground hover:bg-muted/60 font-medium"
                                        }`}
                                      >
                                        <span className="truncate">
                                          {sub.label}
                                        </span>
                                      </Link>
                                    </SheetClose>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>

                <div className="mt-auto p-3 border-t border-border/60 bg-muted/15 shrink-0">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 text-destructive hover:bg-destructive/10 rounded-xl py-2 px-3 transition-colors cursor-pointer text-xs font-semibold"
                  >
                    <LogOut className="size-4 shrink-0" />
                    <span>লগ আউট</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            {/* Mobile Brand Identity */}
            <div className="flex md:hidden items-center gap-2 min-w-0">
              <div className="size-8 rounded-xl overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 p-1">
                <TenantLogo src={tenant.logo} alt={tenant.name} />
              </div>
              <span className="text-sm font-bold text-foreground truncate">
                {institutionDisplayName}
              </span>
            </div>

            {/* Desktop Global Search Trigger */}
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="hidden md:flex items-center gap-2.5 px-3 h-9 rounded-xl border border-border/70 bg-background hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors cursor-pointer w-64 lg:w-80 text-left"
              title="গ্লোবাল সার্চ (Ctrl + K)"
            >
              <Search className="size-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs flex-1 truncate">
                পেজ বা অ্যাকশন খুঁজুন...
              </span>
              <kbd className="inline-flex items-center px-1.5 py-0.5 text-xs font-mono text-muted-foreground bg-muted/60 rounded border border-border/70 select-none">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Credit Pill (with direct Recharge modal) + Notifications + Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <Link
                href="/credits"
                className="inline-flex items-center gap-1.5 hover:opacity-80 transition-opacity"
                title="ক্রেডিট ওয়ালেট দেখুন"
              >
                <Coins className="size-3.5 text-amber-500 shrink-0" />
                <span className="text-xs font-bold text-foreground tabular-nums">
                  {isCreditLoading ? "..." : toBengaliDigits(creditBalance)}
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  ক্রেডিট
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setIsRechargeModalOpen(true)}
                className="h-7 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold inline-flex items-center gap-0.5 transition-colors cursor-pointer shrink-0"
                title="ক্রেডিট রিচার্জ করুন"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">রিচার্জ</span>
              </button>
            </div>

            <NotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  id="user-profile-dropdown-trigger"
                  type="button"
                  className="size-9 rounded-full overflow-hidden border border-border/70 cursor-pointer hover:ring-2 hover:ring-primary/25 transition-all shrink-0 flex items-center justify-center bg-card"
                  title={user?.name || "শিখনারী প্রোফাইল"}
                >
                  {user?.image ? (
                    <img
                      alt={user?.name || "প্রোফাইল"}
                      className="size-full object-cover"
                      src={user.image}
                    />
                  ) : (
                    <span className="size-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs uppercase select-none">
                      {getFirstLetter()}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-68 mt-1.5 rounded-2xl bg-card border border-border/70 shadow-xl p-0 overflow-hidden"
                align="end"
              >
                {/* Flat Identity Header */}
                <div className="px-3.5 py-3 border-b border-border/60 bg-muted/20 flex items-center gap-2.5">
                  <div className="size-9 rounded-full overflow-hidden border border-border/70 shrink-0 flex items-center justify-center bg-card">
                    {user?.image ? (
                      <img
                        alt={user?.name || "প্রোফাইল"}
                        className="size-full object-cover"
                        src={user.image}
                      />
                    ) : (
                      <span className="size-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs uppercase">
                        {getFirstLetter()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {user?.name || "ব্যবহারকারী"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {roleLabel}
                    </p>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="p-1.5 space-y-0.5">
                  <DropdownMenuItem
                    onClick={() => setIsCommandOpen(true)}
                    className="flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer text-xs"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Search className="size-4 text-muted-foreground" />
                      <span>কমান্ড সার্চ</span>
                    </span>
                    <kbd className="text-xs font-mono text-muted-foreground bg-muted px-1.5 rounded border border-border/70">
                      ⌘K
                    </kbd>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      href="/credits"
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer text-xs"
                    >
                      <Coins className="size-4 text-amber-500" />
                      <span>ক্রেডিট ওয়ালেট</span>
                    </Link>
                  </DropdownMenuItem>

                  {canManageBilling && (
                    <DropdownMenuItem asChild>
                      <Link
                        href="/subscription"
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer text-xs"
                      >
                        <Sparkles className="size-4 text-primary" />
                        <span>সাবস্ক্রিপশন ও প্ল্যান</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {canManageBilling && (
                    <DropdownMenuItem asChild>
                      <Link
                        href="/refer"
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer text-xs"
                      >
                        <Share2 className="size-4 text-primary" />
                        <span>রেফার ও রিওয়ার্ডস</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {canManageBranding && (
                    <DropdownMenuItem asChild>
                      <Link
                        href="/profile"
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer text-xs"
                      >
                        <Settings className="size-4 text-muted-foreground" />
                        <span>প্রতিষ্ঠান প্রোফাইল</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuSeparator className="my-1 border-border/60" />

                  <DropdownMenuItem
                    onClick={handleSignOut}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="size-4" />
                    <span className="font-semibold">লগ আউট</span>
                  </DropdownMenuItem>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <GlobalCommandPalette
        open={isCommandOpen}
        onOpenChange={setIsCommandOpen}
      />

      <CreditRechargeModal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        currentBalance={creditBalance}
      />
    </>
  )
}

export default DashboardHeader
