"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "@workspace/auth/client";
import { useTenant, useTenantRole } from "@/modules/layout/ui/components/tenant-provider";
import { useNotifications } from "@/modules/notification/hooks/use-notifications";
import {
  Menu,
  LogOut,
  GraduationCap,
  Settings,
  Coins,
  Plus,
  Search,
  Share2,
  Sparkles,
} from "lucide-react";
import {
  getDashboardNavGroups,
  isNavRouteActive,
} from "./sidebar-nav-config";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@workspace/ui/components/sheet";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@workspace/ui/components/dropdown-menu";
import { useCreditBalance } from "@/modules/subscription-plan/services/use-subscription";
import { CreditRechargeModal } from "@/modules/subscription-plan/ui/components/credits/credit-recharge-modal";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import { NotificationBell } from "@/modules/notification/ui/notification-bell";
import { GlobalCommandPalette } from "@/modules/layout/ui/components/global-command-palette";

export function DashboardHeader() {
  const { user, membership, tenant } = useTenant();
  const { isAdmin, canManageBilling, canManageBranding, canManageMembers } = useTenantRole();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { unregisterDeviceToken } = useNotifications();

  const [isRechargeModalOpen, setIsRechargeModalOpen] = React.useState(false);
  const [isCommandOpen, setIsCommandOpen] = React.useState(false);

  // Fetch live credit balance
  const { data: creditData, isLoading: isCreditLoading } = useCreditBalance();
  const creditBalance = creditData?.creditBalance ?? 0;

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("shikhonary_signing_out", "true");
    }
    try {
      await unregisterDeviceToken();
    } catch {
      // Ignore if unregister fails
    }
    queryClient.cancelQueries();
    queryClient.setDefaultOptions({
      queries: { enabled: false, retry: false },
    });
    await authClient.signOut();
    window.location.href = "/auth/sign-in";
  };

  const getFirstLetter = () => {
    if (user?.name) {
      return user.name.trim().charAt(0).toUpperCase();
    }
    if (user?.email) {
      return user.email.trim().charAt(0).toUpperCase();
    }
    return "U";
  };

  const isActive = (url: string) => isNavRouteActive(pathname, url);

  const navGroups = getDashboardNavGroups({
    isAdmin,
    canManageBilling,
    canManageBranding,
    canManageMembers,
  });

  const unionDisplayName = tenant.nameBn || tenant.name;

  return (
    <>
      <header className="w-full min-w-0 h-16 sticky top-0 bg-card border-b border-border z-40 shadow-xs px-4 sm:px-6">
        <div className="w-full min-w-0 max-w-7xl mx-auto h-full flex justify-between items-center">
        
        {/* Left Side: Mobile Drawer trigger + Brand Identity */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Sheet>
            <SheetTrigger asChild>
              <button
                id="mobile-navigation-trigger"
                type="button"
                className="md:hidden w-9 h-9 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-xl transition-colors cursor-pointer active:opacity-80 shrink-0"
                title="মেনু খুলুন"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            
            <SheetContent side="left" className="w-[280px] p-0 flex flex-col h-full bg-card border-r border-border">
              {/* Header / Brand */}
              <SheetHeader className="h-16 px-4 border-b border-border/60 flex flex-row items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-2xl overflow-hidden shrink-0 border border-indigo-500/20 flex items-center justify-center bg-indigo-500/10 shadow-2xs">
                  {tenant.logo ? (
                    <img src={tenant.logo} alt={tenant.name} className="w-full h-full object-cover" />
                  ) : (
                    <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  )}
                </div>
                <div className="text-left min-w-0 flex-1">
                  <SheetTitle className="font-headline text-sm font-bold text-foreground leading-tight truncate">
                    {unionDisplayName}
                  </SheetTitle>
                  <SheetDescription className="mt-1 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold font-headline border border-indigo-200/50 dark:border-indigo-800/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block animate-pulse"></span>
                      শিখনারী চালিত পোর্টাল
                    </span>
                  </SheetDescription>
                </div>
              </SheetHeader>

              {/* Primary Quick Action */}
              <div className="px-3 pt-3 pb-1 shrink-0">
                <SheetClose asChild>
                  <Link
                    href="/question-papers/create"
                    className="w-full h-10 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold font-solaiman text-xs gap-2 shadow-xs shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>নতুন প্রশ্নপত্র তৈরি</span>
                  </Link>
                </SheetClose>
              </div>

              {/* Navigation Lists */}
              <div className="flex-grow overflow-y-auto px-2.5 py-2 select-none flex flex-col gap-3.5 no-scrollbar">
                {navGroups.map((group, groupIdx) => (
                  <div key={groupIdx} className="flex flex-col gap-1">
                    <span className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70 block font-solaiman">
                      {group.groupLabel}
                    </span>
                    {group.items.map((item) => {
                      const active = isActive(item.href);
                      const Icon = item.icon;
                      return (
                        <div key={item.href} className="flex flex-col">
                          <SheetClose asChild>
                            <Link
                              href={item.href}
                              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ease-in-out cursor-pointer ${
                                active
                                  ? "bg-indigo-600 text-white font-bold shadow-xs shadow-indigo-600/30"
                                  : "text-slate-600 dark:text-slate-300 hover:text-foreground hover:bg-muted/70 font-semibold"
                              }`}
                            >
                              <Icon className={`h-4.5 w-4.5 shrink-0 transition-transform group-hover:scale-105 ${
                                active ? "text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                              }`} />
                              <span className="text-sm tracking-tight truncate font-solaiman">
                                {item.label}
                              </span>
                            </Link>
                          </SheetClose>
                          {item.subItems && item.subItems.length > 0 && (
                            <div className="ml-5 pl-3 border-l border-border/70 my-1 space-y-0.5">
                              {item.subItems.map((sub) => {
                                const subActive = pathname === sub.href;
                                return (
                                  <SheetClose asChild key={sub.href}>
                                    <Link
                                      href={sub.href}
                                      className={`flex items-center px-2.5 py-1.5 rounded-lg text-xs font-solaiman transition-colors cursor-pointer ${
                                        subActive
                                          ? "text-primary font-bold bg-primary/10"
                                          : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                      }`}
                                    >
                                      <span className="truncate">{sub.label}</span>
                                    </Link>
                                  </SheetClose>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Logout Footer */}
              <div className="mt-auto flex flex-col gap-2 p-3 border-t border-border/60 bg-muted/30">
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-3 text-slate-600 dark:text-slate-300 hover:text-destructive hover:bg-destructive/10 rounded-xl py-2 px-3 transition-all duration-150 ease-in-out cursor-pointer font-solaiman font-medium"
                >
                  <LogOut className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-sm font-semibold">লগ আউট</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>

          {/* Mobile Header Brand Identity: Logo only (Clean & compact on small screens) */}
          <div className="flex md:hidden items-center min-w-0">
            <div className="w-8 h-8 rounded-xl overflow-hidden shrink-0 border border-indigo-500/20 flex items-center justify-center bg-indigo-500/10 shadow-2xs">
              {tenant.logo ? (
                <img src={tenant.logo} alt={tenant.name} className="w-full h-full object-cover" />
              ) : (
                <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              )}
            </div>
          </div>

          {/* Desktop Global Command Search Trigger */}
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-all duration-150 cursor-pointer shadow-2xs group w-64 lg:w-80 text-left"
            title="গ্লোবাল সার্চ ও কমান্ড প্যালেট (Ctrl + K)"
          >
            <Search className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            <span className="text-xs font-solaiman text-muted-foreground group-hover:text-foreground flex-1 truncate">
              পেজ বা অ্যাকশন খুঁজুন...
            </span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground bg-background rounded-md border border-border/70 shadow-2xs select-none">
              <span className="text-xs">⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Right Side: Credit Balance + Recharge Button + User Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Credit Wallet Badge with Recharge Action & Navigation to /credits */}
          <div className="flex items-center gap-1.5 p-1 pl-2 sm:pl-2.5 pr-1 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 shadow-2xs">
            <Link
              href="/credits"
              className="flex items-center gap-1 sm:gap-1.5 hover:opacity-80 transition-opacity"
              title="ক্রেডিট প্ল্যান ও ব্যালেন্স পর্যালোচনা করুন"
            >
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 shrink-0 fill-amber-500/20" />
              
              <div className="flex items-baseline gap-1">
                <span
                  className="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-200 font-solaiman"
                  style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                >
                  {isCreditLoading ? "..." : toBengaliDigits(creditBalance)}
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-amber-800/80 dark:text-amber-300/80 hidden sm:inline">
                  ক্রেডিট
                </span>
              </div>
            </Link>

            <Link
              href="/credits"
              className="ml-0.5 sm:ml-1 p-1 sm:px-2.5 sm:py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shadow-xs flex items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer shrink-0"
              title="ক্রেডিট রিচার্জ করুন"
            >
              <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3 stroke-[3]" />
              <span className="hidden sm:inline">রিচার্জ</span>
            </Link>
          </div>

          {/* Real-time & Push Notification Bell */}
          <NotificationBell />

          {/* User dropdown menu trigger */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                id="user-profile-dropdown-trigger"
                type="button"
                className="w-9 h-9 rounded-full overflow-hidden border border-border/80 cursor-pointer active:opacity-80 hover:ring-2 hover:ring-primary/20 transition-all shrink-0 flex items-center justify-center bg-card shadow-2xs"
                title={user?.name || "শিখনারী প্রোফাইল"}
              >
                {user?.image ? (
                  <img
                    alt={user?.name || "শিখনারী প্রোফাইল"}
                    className="w-full h-full object-cover"
                    src={user.image}
                  />
                ) : (
                  <div className="w-full h-full bg-primary/10 text-primary font-extrabold flex items-center justify-center text-xs uppercase select-none">
                    {getFirstLetter()}
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            
            <DropdownMenuContent
              className="w-68 sm:w-72 mt-1.5 rounded-2xl bg-card border border-border shadow-xl p-1.5 font-solaiman"
              align="end"
            >
              {/* Profile Card Header */}
              <DropdownMenuLabel className="p-2.5 rounded-xl bg-muted/40 border border-border/50 mb-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-border shrink-0 flex items-center justify-center bg-card shadow-2xs">
                    {user?.image ? (
                      <img
                        alt={user?.name || "প্রোফাইল"}
                        className="w-full h-full object-cover"
                        src={user.image}
                      />
                    ) : (
                      <div className="w-full h-full bg-primary/10 text-primary font-black flex items-center justify-center text-sm uppercase select-none">
                        {getFirstLetter()}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col min-w-0 text-left">
                    <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                      {user?.name || "ব্যবহারকারী"}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {user?.email}
                    </span>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="px-1.5 py-0.2 rounded-md bg-primary/10 text-primary text-[9px] font-bold font-solaiman shrink-0 border border-primary/20">
                        {membership.role === "OWNER"
                          ? "👑 প্রতিষ্ঠান প্রধান"
                          : membership.role === "ADMIN"
                          ? "🛡️ অ্যাডমিন কোঅর্ডিনেটর"
                          : membership.role === "TEACHER"
                          ? "🎓 শিক্ষক"
                          : membership.role === "OPERATOR"
                          ? "💻 কম্পিউটার অপারেটর"
                          : membership.role}
                      </span>
                    </div>
                  </div>
                </div>
              </DropdownMenuLabel>

              {/* Quick Credit Strip (Live balance glance) */}
              <div className="px-2.5 py-2 my-1 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-xs font-solaiman">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="font-extrabold text-amber-900 dark:text-amber-200">
                    {isCreditLoading ? "..." : toBengaliDigits(creditBalance)} ক্রেডিট
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRechargeModalOpen(true)}
                  className="px-2 py-0.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  + রিচার্জ
                </button>
              </div>

              <DropdownMenuSeparator className="my-1 border-border/40" />

              {/* Action items */}
              <DropdownMenuItem
                onClick={() => setIsCommandOpen(true)}
                className="flex items-center justify-between p-2 rounded-xl cursor-pointer font-solaiman text-xs text-foreground hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <span>কমান্ড প্যালেট সার্চ</span>
                </div>
                <kbd className="text-[9px] font-mono text-muted-foreground bg-muted px-1 rounded border border-border">
                  ⌘K
                </kbd>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  href="/credits"
                  className="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer font-solaiman text-xs text-foreground hover:bg-muted"
                >
                  <Coins className="h-4 w-4 text-amber-500" />
                  <span>ক্রেডিট ওয়ালেট ও হিসাব</span>
                </Link>
              </DropdownMenuItem>

              {canManageBilling && (
                <DropdownMenuItem asChild>
                  <Link
                    href="/subscription"
                    className="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer font-solaiman text-xs text-foreground hover:bg-muted"
                  >
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>সাবস্ক্রিপশন ও প্ল্যান</span>
                  </Link>
                </DropdownMenuItem>
              )}

              {canManageBilling && (
                <DropdownMenuItem asChild>
                  <Link
                    href="/refer"
                    className="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer font-solaiman text-xs text-foreground hover:bg-muted"
                  >
                    <Share2 className="h-4 w-4 text-purple-500" />
                    <span>রেফার ও বোনাস রিওয়ার্ডস</span>
                  </Link>
                </DropdownMenuItem>
              )}

              {canManageBranding && (
                <DropdownMenuItem asChild>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer font-solaiman text-xs text-foreground hover:bg-muted"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    <span>প্রতিষ্ঠান প্রোফাইল ও সেটিংস</span>
                  </Link>
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator className="my-1 border-border/40" />

              <DropdownMenuItem
                onClick={handleSignOut}
                className="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer font-solaiman text-xs text-destructive hover:bg-destructive/10 hover:text-destructive focus:bg-destructive/10 focus:text-destructive transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="font-bold">লগ আউট</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        </div>
        </div>
      </header>

      {/* Global Command Palette Dialog */}
      <GlobalCommandPalette
        open={isCommandOpen}
        onOpenChange={setIsCommandOpen}
      />

      {/* Credit Recharge Modal */}
      <CreditRechargeModal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        currentBalance={creditBalance}
      />
    </>
  );
}

export default DashboardHeader;
