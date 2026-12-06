"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { authClient } from "@workspace/auth/client"
import { useCurrentUser } from "@/modules/user/services/use-user"
import { NotificationBell } from "@/modules/notification/ui/notification-bell"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import { MODULE_KEYS } from "@workspace/utils"
import { usePermissions } from "@/hooks/use-permissions"
import { PermissionGate } from "@/components/shared/permission-gate"
import {
  Menu,
  Settings,
  LogOut,
  GraduationCap,
} from "lucide-react"
import { adminNavGroups } from "./nav-config"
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@workspace/ui/components/dropdown-menu"

export function TopNav() {
  const { user, roles, isLoading } = useCurrentUser()
  const { can } = usePermissions()
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { unregisterDeviceToken } = useNotifications()

  const visibleGroups = adminNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.module, "read")),
    }))
    .filter((group) => group.items.length > 0)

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

  // Helper to extract first character of the name, fallback to "U"
  const getFirstLetter = () => {
    if (user?.name) {
      return user.name.trim().charAt(0).toUpperCase()
    }
    if (user?.email) {
      return user.email.trim().charAt(0).toUpperCase()
    }
    return "U"
  }

  return (
    <header className="w-full h-14 sticky top-0 bg-surface border-b border-outline-variant flex justify-between items-center px-4 sm:px-6 z-40">

      {/* Left Side: Sheet Drawer trigger on mobile, empty spacer on desktop */}
      <div className="flex items-center">
        <Sheet>
          <SheetTrigger asChild>
            <button
              className="md:hidden w-9 h-9 flex items-center justify-center text-on-surface-variant hover:bg-surface-variant rounded-lg transition-colors cursor-pointer active:opacity-80"
              title="Open Navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>

          <SheetContent side="left" className="w-[280px] p-0 flex flex-col h-full bg-surface">
            {/* Header / Brand */}
            <SheetHeader className="p-4 border-b border-outline-variant flex flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-outline-variant/40 flex items-center justify-center bg-primary/10">
                <GraduationCap className="w-6 h-6 text-primary" />
              </div>
              <div className="text-left">
                <SheetTitle className="font-heading text-sm font-extrabold text-primary leading-tight">
                  Shikhonary
                </SheetTitle>
                <SheetDescription className="text-[10px] text-on-surface-variant leading-none mt-0.5">
                  Educational SaaS
                </SheetDescription>
              </div>
            </SheetHeader>

            {/* Navigation Lists */}
            <div className="flex-grow overflow-y-auto px-2 py-4 select-none flex flex-col gap-4">
              {visibleGroups.map((group) => (
                <div key={group.groupLabel} className="flex flex-col gap-1">
                  <span className="px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-outline block">
                    {group.groupLabel}
                  </span>
                  {group.items.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href || pathname.startsWith(`${item.href}/`)
                    const Icon = item.icon
                    return (
                      <SheetClose asChild key={item.href}>
                        <Link
                          href={item.href}
                          className={`flex items-center gap-3 px-3 py-2 transition-all duration-200 ease-in-out border-l-4 ${isActive
                              ? "bg-surface-container-high text-primary rounded-r-lg font-bold border-primary"
                              : "text-on-surface-variant hover:bg-surface-variant border-transparent"
                            }`}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          <span className="text-sm font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                            {item.label}
                          </span>
                        </Link>
                      </SheetClose>
                    )
                  })}
                </div>
              ))}
            </div>

            {/* CTA & Footer */}
            <div className="mt-auto flex flex-col gap-3 p-4 border-t border-outline-variant/30 bg-muted/20">
              <button
                onClick={handleSignOut}
                className="flex items-center gap-3 text-on-surface-variant hover:bg-surface-variant rounded-lg py-2 px-3 transition-all duration-200 ease-in-out cursor-pointer"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Right Side Actions */}
      <div className="flex items-center gap-3">
        <div className="flex items-center bg-surface-container-low rounded-lg px-3 py-1 border border-outline-variant focus-within:border-secondary transition-colors h-9 w-64 hidden md:flex">
          <span className="material-symbols-outlined text-on-surface-variant mr-2 text-sm">
            search
          </span>
          <input
            className="bg-transparent border-none focus:ring-0 outline-none w-full font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant"
            placeholder="Search..."
            type="text"
          />
        </div>

        {/* Real-time Notification Bell */}
        <NotificationBell />

        <button
          className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer active:opacity-80"
          title="Help"
        >
          <span className="material-symbols-outlined text-xl">help</span>
        </button>

        {/* User dropdown menu trigger */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              id="admin-profile-dropdown-trigger"
              type="button"
              className="w-9 h-9 rounded-full overflow-hidden border border-outline-variant ml-2 cursor-pointer active:opacity-80 hover:ring-2 hover:ring-primary/20 transition-all shrink-0 flex items-center justify-center"
              title={user?.name || "Shikhonary Admin Profile"}
            >
              {user?.image ? (
                <img
                  alt={user?.name || "Shikhonary Admin Profile"}
                  className={`w-full h-full object-cover ${isLoading ? "animate-pulse opacity-50" : ""}`}
                  src={user.image}
                />
              ) : (
                <div className={`w-full h-full bg-[#c52828]/10 text-[#c52828] font-extrabold flex items-center justify-center text-sm uppercase select-none ${isLoading ? "animate-pulse opacity-50" : ""}`}>
                  {getFirstLetter()}
                </div>
              )}
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-56 mt-1 rounded-xl bg-card border border-border" align="end">
            <DropdownMenuLabel className="pb-1.5 pt-2">
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold text-foreground truncate">{user?.name || "User"}</span>
                <span className="text-[11px] font-medium text-muted-foreground truncate mt-0.5">{user?.email}</span>
                {roles && roles.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {roles.map((r) => (
                      <span
                        key={r.id}
                        className="px-1.5 py-0.5 bg-primary/10 text-primary text-[9px] font-bold rounded-md uppercase"
                      >
                        {r.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <PermissionGate module={MODULE_KEYS.SETTINGS} action="read">
              <DropdownMenuItem asChild>
                <Link href="/settings" className="flex items-center gap-2 w-full cursor-pointer">
                  <Settings className="h-3.5 w-3.5" />
                  <span>Account Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </PermissionGate>

            <DropdownMenuItem
              onClick={handleSignOut}
              className="flex items-center gap-2 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

      </div>
    </header>
  )
}
