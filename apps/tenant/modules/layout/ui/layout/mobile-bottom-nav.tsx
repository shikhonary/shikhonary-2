"use client"

import React, { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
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
  Users,
  Plus,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import {
  useTenant,
  useTenantRole,
} from "@/modules/layout/ui/components/tenant-provider"
import { TenantLogo } from "@/modules/layout/ui/components/tenant-logo"

const MORE_ITEMS = [
  {
    href: "/omr-verifier",
    icon: ScanLine,
    title: "OMR ভেরিফায়ার",
    subtitle: "খাতা মূল্যায়ন ও রেজাল্ট",
  },
  {
    href: "/online-exam",
    icon: Globe,
    title: "অনলাইন পরীক্ষা",
    subtitle: "লাইভ পরীক্ষা পরিচালনা",
  },
  {
    href: "/subscription",
    icon: Sparkles,
    title: "সাবস্ক্রিপশন ও প্ল্যান",
    subtitle: "প্যাকেজ, কোটা ও ইনভয়েস",
  },
  {
    href: "/credits",
    icon: Coins,
    title: "ক্রেডিট ওয়ালেট",
    subtitle: "ব্যালেন্স ও রিচার্জ ইতিহাস",
  },
  {
    href: "/resource-pricing",
    icon: Calculator,
    title: "ক্রেডিট মূল্যতালিকা",
    subtitle: "প্রশ্ন রেট ও লাইভ হিসাব",
  },
  {
    href: "/refer",
    icon: Share2,
    title: "রেফার ও রিওয়ার্ডস",
    subtitle: "বোনাস ক্রেডিট অর্জন",
  },
  {
    href: "/team",
    icon: Users,
    title: "টিম ও শিক্ষক",
    subtitle: "সদস্য ও অ্যাক্সেস নিয়ন্ত্রণ",
  },
  {
    href: "/profile",
    icon: Settings,
    title: "প্রতিষ্ঠান প্রোফাইল",
    subtitle: "তথ্য, লোগো ও ব্র্যান্ডিং",
  },
]

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname()
  const { tenant } = useTenant()
  const { canManageBilling, canManageBranding, canManageMembers } =
    useTenantRole()
  const [isMoreOpen, setIsMoreOpen] = useState(false)

  const filteredMoreItems = MORE_ITEMS.filter((item) => {
    if (
      (item.href === "/subscription" ||
        item.href === "/credits" ||
        item.href === "/refer") &&
      !canManageBilling
    ) {
      return false
    }
    if (item.href === "/profile" && !canManageBranding) return false
    if (item.href === "/team" && !canManageMembers) return false
    return true
  })

  const isQuestionPaperDetailRoute =
    pathname.startsWith("/question-papers/") &&
    !pathname.startsWith("/question-papers/create")

  if (isQuestionPaperDetailRoute) return null

  const isActive = (url: string) => {
    if (url === "/") return pathname === "/" || pathname === "/admin"
    return pathname === url || pathname.startsWith(url + "/")
  }

  const isMoreActive = filteredMoreItems.some((item) => isActive(item.href))

  return (
    <>
      {/* Flat Hairline 'আরও' Bottom Sheet */}
      {isMoreOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsMoreOpen(false)}
        >
          <div
            className="fixed inset-x-0 bottom-0 z-50 bg-card border-t border-border/70 rounded-t-2xl shadow-2xl flex flex-col max-h-[80dvh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-8 rounded-xl border border-border/70 bg-card flex items-center justify-center p-1 shrink-0 overflow-hidden">
                  <TenantLogo src={tenant.logo} alt={tenant.name} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    আরও মডিউল
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {tenant.nameBn || tenant.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                className="size-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Flat Hairline Destination List (zero nested cards) */}
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/50 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
              {filteredMoreItems.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMoreOpen(false)}
                    className={cn(
                      "px-4 py-3 flex items-center justify-between gap-3 transition-colors",
                      active ? "bg-primary/10" : "hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "size-9 rounded-xl border flex items-center justify-center shrink-0",
                          active
                            ? "bg-primary/15 border-primary/30 text-primary"
                            : "bg-muted/40 border-border/60 text-muted-foreground"
                        )}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "text-sm font-semibold truncate",
                            active ? "text-primary" : "text-foreground"
                          )}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* 5-Slot Mobile Bottom Dock */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-card/95 backdrop-blur-md border-t border-border/70 z-40 px-2 pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="h-full grid grid-cols-5 items-center max-w-md mx-auto">
          <Link
            href="/"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors",
              isActive("/") ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Home className="size-5" />
            <span className="text-xs font-semibold leading-none">হোম</span>
          </Link>

          <Link
            href="/question-papers"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors",
              isActive("/question-papers")
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <FileText className="size-5" />
            <span className="text-xs font-semibold leading-none">প্রশ্নপত্র</span>
          </Link>

          {/* Center Create Action */}
          <div className="flex items-center justify-center">
            <Link
              href="/question-papers/create"
              className="size-11 rounded-2xl bg-primary text-primary-foreground shadow-md flex items-center justify-center active:scale-95 transition-transform"
              aria-label="নতুন প্রশ্নপত্র তৈরি করুন"
            >
              <Plus className="size-5 stroke-[2.5]" />
            </Link>
          </div>

          <Link
            href="/question-bank"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors",
              isActive("/question-bank")
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <BookOpen className="size-5" />
            <span className="text-xs font-semibold leading-none">ব্যাংক</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsMoreOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors cursor-pointer",
              isMoreActive || isMoreOpen
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <LayoutGrid className="size-5" />
            <span className="text-xs font-semibold leading-none">আরও</span>
          </button>
        </div>
      </nav>
    </>
  )
}
