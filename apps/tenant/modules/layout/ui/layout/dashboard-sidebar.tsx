"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  GraduationCap,
  Settings,
  FileText,
  BookOpen,
  Sparkles,
  ScanLine,
  Globe,
  Share2,
  Calculator,
  Users,
  Plus,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import { Button } from "@workspace/ui/components/button";
import { authClient } from "@workspace/auth/client";
import { useTenant, useTenantRole } from "@/modules/layout/ui/components/tenant-provider";
import { useNotifications } from "@/modules/notification/hooks/use-notifications";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@workspace/ui/components/tooltip";
import { cn } from "@workspace/ui/lib/utils";

type NavSubItem = {
  href: string;
  label: string;
  badge?: string;
};

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
  subItems?: NavSubItem[];
};

type NavGroup = {
  groupLabel: string;
  items: NavItem[];
};

interface DashboardSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  collapsed,
  onToggle,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { tenant, user } = useTenant();
  const { role, isOwner, isAdmin, canManageBilling, canManageBranding, canManageMembers } = useTenantRole();
  const { unregisterDeviceToken } = useNotifications();

  const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({
    "/question-papers": true,
  });

  // Automatically expand active nested menu on page navigation
  useEffect(() => {
    if (pathname.startsWith("/question-papers")) {
      setOpenSubMenus((prev) => ({ ...prev, "/question-papers": true }));
    }
    if (pathname.startsWith("/team")) {
      setOpenSubMenus((prev) => ({ ...prev, "/team": true }));
    }
  }, [pathname]);

  const toggleSubMenu = (href: string) => {
    setOpenSubMenus((prev) => ({
      ...prev,
      [href]: !prev[href],
    }));
  };

  const handleLogout = async () => {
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

  const isActive = (url: string) => {
    if (url === "/") {
      return pathname === "/" || pathname === "/admin";
    }
    return pathname === url || pathname.startsWith(url + "/");
  };

  const isExactActive = (url: string) => {
    return pathname === url;
  };

  const getRoleBadge = (r: string) => {
    switch (r) {
      case "OWNER":
        return { label: "মালিক (Owner)", color: "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-800/40" };
      case "ADMIN":
        return { label: "অ্যাডমিন", color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/40" };
      case "TEACHER":
        return { label: "শিক্ষক", color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40" };
      default:
        return { label: "অপারেটর", color: "bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-slate-300 border-slate-200 dark:border-white/[0.1]" };
    }
  };

  const navGroups: NavGroup[] = [
    {
      groupLabel: "প্রধান",
      items: [
        { href: "/", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
      ],
    },
    {
      groupLabel: "অ্যাকাডেমিক ও মূল্যায়ন",
      items: [
        { href: "/question-bank", label: "প্রশ্ন ব্যাংক", icon: BookOpen },
        {
          href: "/question-papers",
          label: "প্রশ্নপত্র",
          icon: FileText,
          subItems: [
            { href: "/question-papers", label: "সকল প্রশ্নপত্র" },
            { href: "/question-papers/create", label: "নতুন প্রশ্নপত্র" },
          ],
        },
        { href: "/omr-verifier", label: "ওএমআর ভেরিফায়ার", icon: ScanLine, badge: "নতুন" },
        { href: "/online-exam", label: "অনলাইন পরীক্ষা", icon: Globe, badge: "শিগগিরই" },
      ],
    },
    ...(canManageBilling || isAdmin
      ? [
          {
            groupLabel: "বিলিং ও রিওয়ার্ডস",
            items: [
              ...(canManageBilling
                ? [{ href: "/subscription", label: "সাবস্ক্রিপশন ও প্ল্যান", icon: Sparkles }]
                : []),
              { href: "/resource-pricing", label: "রিসোর্স মূল্যতালিকা", icon: Calculator },
              { href: "/refer", label: "রেফার ও রিওয়ার্ডস", icon: Share2 },
            ],
          },
        ]
      : [
          {
            groupLabel: "রিসোর্স",
            items: [
              { href: "/resource-pricing", label: "রিসোর্স মূল্যতালিকা", icon: Calculator },
            ],
          },
        ]),
    ...(canManageBranding || canManageMembers
      ? [
          {
            groupLabel: "টিম ও সেটিংস",
            items: [
              ...(canManageMembers
                ? [
                    {
                      href: "/team",
                      label: "টিম ও শিক্ষক",
                      icon: Users,
                      subItems: [
                        { href: "/team", label: "সদস্য তালিকা" },
                        { href: "/team/invite", label: "আমন্ত্রণ পাঠান" },
                      ],
                    },
                  ]
                : []),
              ...(canManageBranding
                ? [{ href: "/profile", label: "প্রতিষ্ঠান প্রোফাইল", icon: Settings }]
                : []),
            ],
          },
        ]
      : []),
  ];

  const roleInfo = getRoleBadge(role);

  return (
    <TooltipProvider delayDuration={100}>
      <nav
        className={cn(
          "h-screen fixed left-0 top-0 bg-card border-r border-border hidden md:flex flex-col z-50 transition-all duration-300 shadow-xs",
          collapsed ? "w-20" : "w-64"
        )}
      >
        {/* ── 1. Header: Brand Identity & Collapse Toggle ── */}
        <div
          className={cn(
            "h-16 flex items-center px-3.5 border-b border-border/60 shrink-0 relative",
            collapsed ? "justify-center" : "justify-between gap-2.5"
          )}
        >
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="w-10 h-10 rounded-2xl overflow-hidden shrink-0 border border-indigo-500/20 flex items-center justify-center bg-indigo-500/10 shadow-2xs cursor-pointer">
                  {tenant.logo ? (
                    <img src={tenant.logo} alt={tenant.name} className="w-full h-full object-cover" />
                  ) : (
                    <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-headline text-xs font-bold">
                <p>{tenant.nameBn || tenant.name}</p>
                <p className="text-[10px] text-muted-foreground font-mono font-normal">
                  Powered by Shikhonary
                </p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-2xl overflow-hidden shrink-0 border border-indigo-500/20 flex items-center justify-center bg-indigo-500/10 shadow-2xs">
                {tenant.logo ? (
                  <img src={tenant.logo} alt={tenant.name} className="w-full h-full object-cover" />
                ) : (
                  <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1
                  className="font-headline text-sm font-bold text-foreground leading-tight truncate"
                  title={tenant.nameBn || tenant.name}
                >
                  {tenant.nameBn || tenant.name}
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold font-mono border border-indigo-200/50 dark:border-indigo-800/40 leading-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block animate-pulse shrink-0" />
                    <span>Powered by Shikhonary</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {onToggle && (
            <button
              onClick={onToggle}
              className={cn(
                "p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all cursor-pointer shrink-0",
                collapsed
                  ? "absolute -right-3 top-1/2 -translate-y-1/2 bg-card border border-border shadow-xs hover:scale-110 z-20"
                  : ""
              )}
              title={collapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* ── 2. Primary Quick Action: "+ নতুন প্রশ্নপত্র তৈরি" ── */}
        <div className="px-2.5 pt-3 pb-1 shrink-0">
          {!collapsed ? (
            <Button
              asChild
              className="w-full h-10 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold font-solaiman text-xs gap-2 shadow-xs shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all"
            >
              <Link href="/question-papers/create">
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>নতুন প্রশ্নপত্র তৈরি</span>
              </Link>
            </Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  size="icon"
                  className="w-11 h-11 mx-auto rounded-xl bg-primary hover:bg-primary/95 text-white shadow-xs shadow-primary/20 cursor-pointer flex items-center justify-center"
                >
                  <Link href="/question-papers/create">
                    <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-solaiman text-xs font-bold">
                <span>নতুন প্রশ্নপত্র তৈরি</span>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* ── 3. Navigation Links (Modern Soft-Active & Collapsible Sub-Routes) ── */}
        <div className="flex-1 flex flex-col gap-3 overflow-y-auto px-2.5 py-2 select-none no-scrollbar">
          {navGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="flex flex-col gap-1">
              {!collapsed && (
                <span className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/70 block mt-1 first:mt-0 font-solaiman leading-relaxed">
                  {group.groupLabel}
                </span>
              )}
              {group.items.map((item) => {
                const active = isActive(item.href);
                const hasSubItems = item.subItems && item.subItems.length > 0;
                const isSubMenuOpen = !!openSubMenus[item.href];
                const Icon = item.icon;

                const linkContent = (
                  <div key={item.href} className="flex flex-col">
                    <div
                      className={cn(
                        "group relative flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-150 ease-in-out cursor-pointer",
                        active
                          ? "bg-primary/10 dark:bg-primary/15 text-primary font-bold shadow-2xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-foreground hover:bg-muted/70 font-semibold",
                        collapsed ? "justify-center px-0 w-11 h-11 mx-auto" : ""
                      )}
                    >
                      {/* Left Modern Accent Bar for Active Link */}
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary" />
                      )}

                      <Link
                        href={item.href}
                        className="flex items-center gap-3 flex-1 min-w-0"
                      >
                        <Icon
                          className={cn(
                            "h-4.5 w-4.5 shrink-0 transition-transform group-hover:scale-105",
                            active
                              ? "text-primary"
                              : "text-slate-500 dark:text-slate-400 group-hover:text-primary"
                          )}
                        />
                        {!collapsed && (
                          <span className="text-[13px] leading-relaxed truncate font-solaiman py-0.5 tracking-normal flex-1">
                            {item.label}
                          </span>
                        )}
                      </Link>

                      {!collapsed && item.badge && (
                        <span
                          className={cn(
                            "text-[10px] px-2 py-0.5 rounded-md font-bold leading-normal shrink-0",
                            active
                              ? "bg-primary text-white"
                              : "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}

                      {!collapsed && hasSubItems && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleSubMenu(item.href);
                          }}
                          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                          title="সাব-মেনু খুলুন/বন্ধ করুন"
                        >
                          <ChevronDown
                            className={cn(
                              "w-3.5 h-3.5 transition-transform duration-200",
                              isSubMenuOpen && "rotate-180"
                            )}
                          />
                        </button>
                      )}
                    </div>

                    {/* Sub-Items Accordion Drawer */}
                    {!collapsed && hasSubItems && isSubMenuOpen && (
                      <div className="ml-5 pl-3 border-l border-border/70 my-1 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                        {item.subItems!.map((sub) => {
                          const subActive = isExactActive(sub.href);
                          return (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              className={cn(
                                "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-solaiman transition-colors cursor-pointer",
                                subActive
                                  ? "text-primary font-bold bg-primary/10"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                              )}
                            >
                              <span className="truncate">{sub.label}</span>
                              {sub.badge && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );

                if (collapsed) {
                  return (
                    <Tooltip key={item.href}>
                      <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                      <TooltipContent
                        side="right"
                        sideOffset={12}
                        className="flex items-center gap-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-3 py-1.5 text-xs font-bold shadow-xl border border-slate-700/50 dark:border-slate-300/50 font-solaiman z-50"
                      >
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500 text-white font-bold">
                            {item.badge}
                          </span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return linkContent;
              })}
            </div>
          ))}
        </div>

        {/* ── 4. Footer: Clean User Profile & Logout (Credit & Email removed) ── */}
        <div className="mt-auto flex flex-col gap-2 p-2.5 border-t border-border/60 bg-muted/20">
          {!collapsed ? (
            <>
              {/* User Profile Block */}
              <div className="flex items-center gap-2.5 px-1 py-0.5">
                <Avatar className="h-8 w-8 rounded-xl border border-border shrink-0">
                  <AvatarFallback className="text-xs font-black bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-grow min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-bold text-foreground truncate font-solaiman">
                      {user.name ?? "ইনস্টিটিউট অ্যাডমিন"}
                    </p>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-muted/80 text-muted-foreground font-solaiman border border-border/50 shrink-0 leading-normal">
                      {roleInfo.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 hover:text-destructive hover:bg-destructive/10 rounded-xl py-2 px-2.5 transition-all duration-150 ease-in-out cursor-pointer font-solaiman text-xs font-semibold w-full"
                title="লগ আউট"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>লগ আউট</span>
              </button>
            </>
          ) : (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex size-9 mx-auto items-center justify-center cursor-pointer">
                    <Avatar className="h-8 w-8 rounded-xl border border-border shrink-0">
                      <AvatarFallback className="text-xs font-black bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl">
                        {user.name ? user.name.charAt(0).toUpperCase() : "A"}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={12} className="font-solaiman text-xs font-bold">
                  <p>{user.name ?? "ইনস্টিটিউট অ্যাডমিন"}</p>
                  <p className="text-[10px] text-muted-foreground font-normal">{roleInfo.label}</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleLogout}
                    className="flex size-9 mx-auto items-center justify-center text-slate-600 dark:text-slate-300 hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all duration-150 ease-in-out cursor-pointer"
                    title="লগ আউট"
                  >
                    <LogOut className="h-4.5 w-4.5 shrink-0" />
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={12}
                  className="rounded-xl bg-rose-600 text-white px-3 py-1.5 text-xs font-bold shadow-xl font-headline z-50"
                >
                  <span>লগ আউট</span>
                </TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      </nav>
    </TooltipProvider>
  );
};
