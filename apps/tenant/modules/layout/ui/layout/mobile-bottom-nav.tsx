"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  BookOpen,
  Sparkles,
  LayoutGrid,
  ScanLine,
  Globe,
  Share2,
  Coins,
  Settings,
  X,
  ChevronRight,
  Calculator,
  GraduationCap,
  Users,
  Plus,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { useTenant, useTenantRole } from "@/modules/layout/ui/components/tenant-provider";

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

const leftNavItems: NavItem[] = [
  {
    title: "হোম",
    url: "/",
    icon: Home,
  },
  {
    title: "প্রশ্নপত্র",
    url: "/question-papers",
    icon: FileText,
  },
];

const rightNavItems: NavItem[] = [
  {
    title: "প্রশ্ন ব্যাংক",
    url: "/question-bank",
    icon: BookOpen,
  },
];

const MORE_SPEED_DIAL_ITEMS = [
  {
    href: "/omr-verifier",
    icon: ScanLine,
    title: "ওএমআর ভেরিফায়ার",
    subtitle: "ক্যামেরা বা স্ক্যানার দিয়ে খাতা মূল্যায়ন ও রেজাল্ট",
    badge: "নতুন",
    badgeColor: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
  {
    href: "/subscription",
    icon: Sparkles,
    title: "সাবস্ক্রিপশন ও প্ল্যান",
    subtitle: "প্যাকেজের মেয়াদ, এআই কোটা ও আপগ্রেড বিবরণ",
    iconBg: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  },
  {
    href: "/credits",
    icon: Coins,
    title: "ক্রেডিট ও রিচার্জ",
    subtitle: "এআই প্রশ্ন তৈরির ক্রেডিট ওয়ালেট ও ব্যালেন্স টপ-আপ",
    iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  {
    href: "/resource-pricing",
    icon: Calculator,
    title: "রিসোর্স মূল্যতালিকা",
    subtitle: "প্রতিটি প্রশ্ন টাইপ অনুযায়ী ক্রেডিট খরচ ও লাইভ হিসাব",
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
  {
    href: "/refer",
    icon: Share2,
    title: "রেফার ও রিওয়ার্ডস",
    subtitle: "অন্য প্রতিষ্ঠান রেফার করে বোনাস ক্রেডিট অর্জন করুন",
    iconBg: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",
  },
  {
    href: "/team",
    icon: Users,
    title: "টিম ও শিক্ষক",
    subtitle: "সহকর্মী শিক্ষক ও কর্মকর্তা দায়িত্ব বণ্টন ও এক্সেস",
    iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  {
    href: "/profile",
    icon: Settings,
    title: "প্রতিষ্ঠান প্রোফাইল",
    subtitle: "প্রতিষ্ঠানের বিবরণ, লোগো ও ডিজিটাল ওয়াটারমার্ক",
    iconBg: "bg-primary/10 text-primary border-primary/20",
  },
  {
    href: "/online-exam",
    icon: Globe,
    title: "অনলাইন পরীক্ষা",
    subtitle: "লাইভ বা শিডিউল করা অনলাইন পরীক্ষা পরিচালনা",
    badge: "শিগগিরই",
    badgeColor: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
    iconBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  },
];

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { tenant } = useTenant();
  const { canManageBilling, canManageBranding, canManageMembers } = useTenantRole();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const filteredSpeedDialItems = MORE_SPEED_DIAL_ITEMS.filter((item) => {
    if ((item.href === "/subscription" || item.href === "/credits" || item.href === "/refer") && !canManageBilling) {
      return false;
    }
    if (item.href === "/profile" && !canManageBranding) {
      return false;
    }
    if (item.href === "/team" && !canManageMembers) {
      return false;
    }
    return true;
  });

  // Hide on question paper builder routes (/question-papers/[id]...)
  const isQuestionPaperDetailRoute =
    pathname.startsWith("/question-papers/") &&
    !pathname.startsWith("/question-papers/create");

  if (isQuestionPaperDetailRoute) {
    return null;
  }

  const isActive = (url: string) => {
    if (url === "/") {
      return pathname === "/" || pathname === "/admin";
    }
    return pathname === url || pathname.startsWith(url + "/");
  };

  const isMoreActive = filteredSpeedDialItems.some((item) => isActive(item.href));

  return (
    <>
      {/* ── Native-Style Bottom Sheet for 'More' Menu ──────────────────── */}
      {isMoreOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMoreOpen(false)}
        >
          <div
            className="fixed inset-x-0 bottom-0 z-50 bg-card border-t border-border rounded-t-[28px] shadow-2xl flex flex-col max-h-[82vh] overflow-hidden animate-in slide-in-from-bottom duration-250 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle Indicator */}
            <div className="w-12 h-1.5 rounded-full bg-muted-foreground/25 mx-auto mt-3 mb-1 shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between py-3 px-5 border-b border-border/50 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 border border-indigo-500/20 flex items-center justify-center bg-indigo-500/10 shadow-2xs">
                  {tenant.logo ? (
                    <img src={tenant.logo} alt={tenant.name} className="w-full h-full object-cover" />
                  ) : (
                    <GraduationCap className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                  )}
                </div>
                <div className="min-w-0 text-left">
                  <h3 className="font-headline text-sm font-bold text-foreground truncate max-w-[210px]">
                    {tenant.nameBn || tenant.name}
                  </h3>
                  <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold font-headline flex items-center gap-1 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block animate-pulse"></span>
                    শিখনারী অতিরিক্ত অপশন
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                className="w-8 h-8 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Speed Dial Menu Items */}
            <div className="p-3.5 space-y-1.5 overflow-y-auto max-h-[60vh] no-scrollbar">
              {filteredSpeedDialItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMoreOpen(false)}
                    className={cn(
                      "flex items-center justify-between p-2.5 rounded-2xl transition-all duration-150 active:scale-98 group cursor-pointer",
                      active
                        ? "bg-primary/10 border border-primary/25 text-primary shadow-xs"
                        : "hover:bg-muted/50 border border-transparent"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
                          item.iconBg
                        )}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 text-left">
                        <div className="flex items-center gap-2">
                          <p
                            className={cn(
                              "text-xs font-bold font-headline truncate leading-tight",
                              active ? "text-primary font-black" : "text-foreground"
                            )}
                          >
                            {item.title}
                          </p>
                          {item.badge && (
                            <span
                              className={cn(
                                "text-[9px] px-1.5 py-0.2 rounded-md font-bold border leading-none",
                                item.badgeColor
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-muted-foreground font-body truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-muted-foreground/60 shrink-0 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Main Mobile Bottom Navigation Bar ─────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-background/95 backdrop-blur-2xl border-t border-border/80 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] px-2 pt-1.5 pb-safe">
        <div className="flex items-center justify-between max-w-md mx-auto gap-0.5">
          {/* Slot 1 & 2: Left Nav Items (Home, Question Papers) */}
          {leftNavItems.map((item) => {
            const active = isActive(item.url);
            const Icon = item.icon;

            return (
              <Link
                key={item.url}
                href={item.url}
                onClick={() => setIsMoreOpen(false)}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center py-1 px-0.5 rounded-2xl transition-all duration-200 relative group active:scale-95 select-none",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* Modern Soft Active Pill with Indicator Dot */}
                <div
                  className={cn(
                    "flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200 relative",
                    active
                      ? "bg-primary/12 text-primary"
                      : "group-hover:bg-muted/50 text-muted-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4.5 h-4.5 transition-transform duration-200",
                      active ? "text-primary scale-110" : "text-muted-foreground group-hover:text-foreground"
                    )}
                  />
                  {active && (
                    <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary animate-in zoom-in duration-150" />
                  )}
                </div>

                <span
                  className={cn(
                    "text-[10px] tracking-tight truncate max-w-[62px] font-solaiman mt-1 transition-all duration-200",
                    active
                      ? "text-primary font-bold"
                      : "text-muted-foreground font-medium group-hover:text-foreground"
                  )}
                >
                  {item.title}
                </span>
              </Link>
            );
          })}

          {/* Slot 3: Center Raised Action Button (+ তৈরি করুন) */}
          <Link
            href="/question-papers/create"
            onClick={() => setIsMoreOpen(false)}
            className="flex-1 flex flex-col items-center justify-center -mt-5 select-none group shrink-0"
            title="নতুন প্রশ্নপত্র তৈরি করুন"
          >
            <div
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg border-4 border-background active:scale-90",
                isActive("/question-papers/create")
                  ? "bg-primary text-white ring-2 ring-primary/40 shadow-primary/35 scale-105"
                  : "bg-primary text-white shadow-primary/30 hover:scale-105"
              )}
            >
              <Plus className="w-6 h-6 stroke-[2.5] transition-transform group-hover:rotate-90 duration-200" />
            </div>

            <span
              className={cn(
                "text-[10px] tracking-tight font-solaiman mt-0.5 transition-all duration-200",
                isActive("/question-papers/create") ? "text-primary font-black" : "text-foreground font-bold"
              )}
            >
              তৈরি করুন
            </span>
          </Link>

          {/* Slot 4: Right Nav Item (Question Bank) */}
          {rightNavItems.map((item) => {
            const active = isActive(item.url);
            const Icon = item.icon;

            return (
              <Link
                key={item.url}
                href={item.url}
                onClick={() => setIsMoreOpen(false)}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center py-1 px-0.5 rounded-2xl transition-all duration-200 relative group active:scale-95 select-none",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200 relative",
                    active
                      ? "bg-primary/12 text-primary"
                      : "group-hover:bg-muted/50 text-muted-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4.5 h-4.5 transition-transform duration-200",
                      active ? "text-primary scale-110" : "text-muted-foreground group-hover:text-foreground"
                    )}
                  />
                  {active && (
                    <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary animate-in zoom-in duration-150" />
                  )}
                </div>

                <span
                  className={cn(
                    "text-[10px] tracking-tight truncate max-w-[62px] font-solaiman mt-1 transition-all duration-200",
                    active
                      ? "text-primary font-bold"
                      : "text-muted-foreground font-medium group-hover:text-foreground"
                  )}
                >
                  {item.title}
                </span>
              </Link>
            );
          })}

          {/* Slot 5: More Options Trigger (আরও) */}
          <button
            type="button"
            onClick={() => setIsMoreOpen((prev) => !prev)}
            className={cn(
              "flex-1 flex flex-col items-center justify-center py-1 px-0.5 rounded-2xl transition-all duration-200 relative group active:scale-95 cursor-pointer select-none",
              isMoreOpen || isMoreActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
            title="আরও অপশন ও সেটিংস দেখুন"
          >
            <div
              className={cn(
                "flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200 relative",
                isMoreOpen
                  ? "bg-primary/20 text-primary"
                  : isMoreActive
                  ? "bg-primary/12 text-primary"
                  : "group-hover:bg-muted/50 text-muted-foreground"
              )}
            >
              <LayoutGrid
                className={cn(
                  "w-4.5 h-4.5 transition-all duration-200",
                  isMoreOpen
                    ? "rotate-45 text-primary scale-110"
                    : isMoreActive
                    ? "text-primary scale-110"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {isMoreActive && !isMoreOpen && (
                <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary animate-in zoom-in duration-150" />
              )}
            </div>

            <span
              className={cn(
                "text-[10px] tracking-tight truncate max-w-[62px] font-solaiman mt-1 transition-all duration-200",
                isMoreOpen || isMoreActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground font-medium group-hover:text-foreground"
              )}
            >
              আরও
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
