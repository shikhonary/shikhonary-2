"use client"

import React, { useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  Plus,
  FileText,
  BookOpen,
  ScanLine,
  Globe,
  Sparkles,
  Calculator,
  Share2,
  Users,
  Settings,
  Coins,
  ArrowRight,
  GraduationCap,
  UserPlus,
  LayoutDashboard,
  CheckCircle2,
} from "lucide-react"
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@workspace/ui/components/command"
import { useTenantRole } from "@/modules/layout/ui/components/tenant-provider"

interface GlobalCommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GlobalCommandPalette({
  open,
  onOpenChange,
}: GlobalCommandPaletteProps) {
  const router = useRouter()
  const { isOwner, isAdmin, canManageBilling, canManageMembers, canManageBranding } = useTenantRole()

  // Global Keyboard shortcut listener (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [open, onOpenChange])

  const handleNavigate = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="শিখনারী গ্লোবাল কমান্ড সার্চ"
      description="যেকোনো পেজে যেতে বা অ্যাকশন সম্পন্ন করতে সার্চ করুন"
      className="top-1/2 -translate-y-1/2 md:top-1/3 md:translate-y-0 max-w-xl font-solaiman rounded-2xl border border-border shadow-2xl overflow-hidden"
    >
      <CommandInput
        placeholder="পেজ, প্রশ্নপত্র বা তাৎক্ষণিক অ্যাকশন খুঁজুন..."
        className="font-solaiman text-xs md:text-sm h-10 md:h-12"
      />
      <CommandList className="max-h-[280px] md:max-h-[380px] p-1.5 md:p-2 no-scrollbar">
        <CommandEmpty className="py-8 text-center text-xs text-muted-foreground font-solaiman">
          কোনো পেজ বা অ্যাকশন খুঁজে পাওয়া যায়নি।
        </CommandEmpty>

        {/* ── 1. তাৎক্ষণিক অ্যাকশন (Quick Actions) ── */}
        <CommandGroup heading="তাৎক্ষণিক অ্যাকশন (Quick Actions)" className="text-muted-foreground font-bold text-xs">
          <CommandItem
            onSelect={() => handleNavigate("/question-papers/create")}
            className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer hover:bg-primary/10 hover:text-primary transition-colors group"
            keywords={["create", "paper", "new", "notun", "prosno", "question", "তৈরি", "নতুন"]}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="font-bold text-xs text-foreground group-hover:text-primary font-solaiman">
                  নতুন প্রশ্নপত্র তৈরি করুন
                </span>
                <span className="text-[10px] text-muted-foreground block font-body">
                  স্বয়ংক্রিয় AI ইঞ্জিন ও প্রশ্নব্যাংক বিল্ডার
                </span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
          </CommandItem>

          {canManageMembers && (
            <CommandItem
              onSelect={() => handleNavigate("/team/invite")}
              className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer hover:bg-primary/10 hover:text-primary transition-colors group"
              keywords={["invite", "team", "teacher", "staff", "amontron", "shikkhok", "আমন্ত্রণ", "শিক্ষক"]}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-foreground group-hover:text-primary font-solaiman">
                    সহকর্মী শিক্ষক আমন্ত্রণ জানান
                  </span>
                  <span className="text-[10px] text-muted-foreground block font-body">
                    ইমেইলের মাধ্যমে প্রাতিষ্ঠানিক টিমে যুক্ত করুন
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
            </CommandItem>
          )}

          <CommandItem
            onSelect={() => handleNavigate("/credits")}
            className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer hover:bg-amber-500/10 hover:text-amber-700 transition-colors group"
            keywords={["credit", "recharge", "topup", "balance", "টপআপ", "রিচার্জ", "ক্রেডিট"]}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs text-foreground group-hover:text-amber-700 font-solaiman">
                  ক্রেডিট রিচার্জ ও প্যাকেজ
                </span>
                <span className="text-[10px] text-muted-foreground block font-body">
                  জরুরি প্রশ্ন তৈরির জন্য ব্যালেন্স সংগ্রহ করুন
                </span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-amber-600 transition-transform group-hover:translate-x-0.5" />
          </CommandItem>

          {canManageBranding && (
            <CommandItem
              onSelect={() => handleNavigate("/profile")}
              className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer hover:bg-primary/10 hover:text-primary transition-colors group"
              keywords={["profile", "branding", "logo", "watermark", "লোগো", "ওয়াটারমার্ক", "প্রোফাইল"]}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-foreground group-hover:text-primary font-solaiman">
                    প্রতিষ্ঠান লোগো ও ব্র্যান্ডিং
                  </span>
                  <span className="text-[10px] text-muted-foreground block font-body">
                    প্রশ্নপত্রের হেডার ও ওয়াটারমার্ক সেটিংস
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
            </CommandItem>
          )}
        </CommandGroup>

        <CommandSeparator className="my-1.5" />

        {/* ── 2. পেজ ও নেভিগেশন (Pages & Navigation) ── */}
        <CommandGroup heading="পেজ ও নেভিগেশন (Navigation)" className="text-muted-foreground font-bold text-xs">
          <CommandItem
            onSelect={() => handleNavigate("/")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["dashboard", "home", "ড্যাশবোর্ড", "হোম"]}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-muted-foreground" />
              <span>ড্যাশবোর্ড ওভারভিউ</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-papers")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["question", "paper", "papers", "list", "প্রশ্নপত্র", "তালিকা"]}
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span>সকল প্রশ্নপত্র তালিকা</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/question-papers</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["question", "bank", "mcq", "cq", "প্রশ্নব্যাংক", "প্রশ্ন"]}
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-muted-foreground" />
              <span>প্রশ্ন ব্যাংক ও বিষয়ভিত্তিক রিসোর্স</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/question-bank</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/omr-verifier")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["omr", "verifier", "scan", "scanner", "স্ক্যান"]}
          >
            <div className="flex items-center gap-2.5">
              <ScanLine className="w-4 h-4 text-muted-foreground" />
              <span>OMR শিট ভেরিফায়ার ও ফলাফল</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/omr-verifier</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/resource-pricing")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["resource", "pricing", "rate", "calculator", "মূল্যতালিকা", "ক্যালকুলেটর", "রেট"]}
          >
            <div className="flex items-center gap-2.5">
              <Calculator className="w-4 h-4 text-muted-foreground" />
              <span>রিসোর্স ও ক্রেডিট মূল্যতালিকা</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/resource-pricing</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/refer")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["refer", "referral", "reward", "রেফার", "রিওয়ার্ড"]}
          >
            <div className="flex items-center gap-2.5">
              <Share2 className="w-4 h-4 text-muted-foreground" />
              <span>রেফারেল ও বোনাস রিওয়ার্ডস</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">/refer</span>
          </CommandItem>

          {canManageBilling && (
            <CommandItem
              onSelect={() => handleNavigate("/subscription")}
              className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
              keywords={["subscription", "plan", "billing", "invoice", "সাবস্ক্রিপশন", "বিলিং"]}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-muted-foreground" />
                <span>সাবস্ক্রিপশন প্ল্যান ও ইনভয়েস</span>
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">/subscription</span>
            </CommandItem>
          )}

          {canManageMembers && (
            <CommandItem
              onSelect={() => handleNavigate("/team")}
              className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
              keywords={["team", "teacher", "staff", "member", "টিম", "শিক্ষক", "সদস্য"]}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span>টিম ও শিক্ষক ম্যানেজমেন্ট</span>
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">/team</span>
            </CommandItem>
          )}
        </CommandGroup>

        <CommandSeparator className="my-1.5" />

        {/* ── 3. শ্রেণি ও পাঠ্যক্রম প্রশ্নব্যাংক (Classes & Subject Bank) ── */}
        <CommandGroup heading="শ্রেণিভিত্তিক প্রশ্নব্যাংক (Class Jump)" className="text-muted-foreground font-bold text-xs">
          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["class 6", "six", "ষষ্ঠ", "গণিত", "বাংলা", "ইংরেজি"]}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              <span>ষষ্ঠ শ্রেণি প্রশ্নব্যাংক (সকল বিষয়)</span>
            </div>
            <span className="text-[10px] text-indigo-600 font-bold font-solaiman">ক্লাস ৬</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["class 7", "seven", "সপ্তম"]}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              <span>সপ্তম শ্রেণি প্রশ্নব্যাংক (সকল বিষয়)</span>
            </div>
            <span className="text-[10px] text-indigo-600 font-bold font-solaiman">ক্লাস ৭</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["class 8", "eight", "অষ্টম"]}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              <span>অষ্টম শ্রেণি প্রশ্নব্যাংক (সকল বিষয়)</span>
            </div>
            <span className="text-[10px] text-indigo-600 font-bold font-solaiman">ক্লাস ৮</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["class 9", "class 10", "nine", "ten", "ssc", "নবম", "দশম", "এসএসসি"]}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-emerald-500" />
              <span>নবম-দশম ও এসএসসি প্রস্তুতি প্রশ্নব্যাংক</span>
            </div>
            <span className="text-[10px] text-emerald-600 font-bold font-solaiman">এসএসসি</span>
          </CommandItem>

          <CommandItem
            onSelect={() => handleNavigate("/question-bank")}
            className="flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-muted font-solaiman text-xs text-foreground"
            keywords={["class 11", "class 12", "hsc", "একাদশ", "দ্বাদশ", "এইচএসসি"]}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 text-amber-500" />
              <span>একাদশ-দ্বাদশ ও এইচএসসি প্রশ্নব্যাংক</span>
            </div>
            <span className="text-[10px] text-amber-600 font-bold font-solaiman">এইচএসসি</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
