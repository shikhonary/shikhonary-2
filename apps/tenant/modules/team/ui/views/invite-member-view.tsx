"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Users,
  UserPlus,
  Mail,
  User,
  Phone,
  Shield,
  GraduationCap,
  Printer,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Sparkles,
  Info,
  Lock,
  Building2,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { trpc } from "@/trpc/client"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTenant } from "@/modules/layout/ui/components/tenant-provider"
import { toast } from "sonner"

type SelectableRole = "ADMIN" | "TEACHER" | "OPERATOR"

const ROLE_OPTIONS: {
  id: SelectableRole
  title: string
  subtitle: string
  icon: React.ElementType
  colorClass: string
  borderClass: string
  bgClass: string
  capabilities: string[]
}[] = [
  {
    id: "TEACHER",
    title: "বিষয়ভিত্তিক শিক্ষক (Teacher)",
    subtitle: "প্রশ্নপত্র তৈরি, প্রশ্নব্যাংক অ্যাক্সেস ও নিজস্ব কনটেন্ট সংরক্ষণ",
    icon: GraduationCap,
    colorClass: "text-emerald-600 dark:text-emerald-400",
    borderClass: "border-emerald-500/30",
    bgClass: "bg-emerald-50/60 dark:bg-emerald-950/20",
    capabilities: [
      "প্রশ্ন তৈরি ও প্রশ্নব্যাংক সার্চ",
      "নিজস্ব প্রশ্ন ড্রাফট ও ডাউনলোড",
      "রিসোর্স রিপোর্ট ও সাজেশন",
    ],
  },
  {
    id: "ADMIN",
    title: "অ্যাকাডেমিক কোঅর্ডিনেটর (Admin)",
    subtitle: "প্রতিষ্ঠানের সব পরীক্ষা পরিচালনা, শিক্ষক ইনভাইট ও ফলাফল তদারকি",
    icon: Shield,
    colorClass: "text-indigo-600 dark:text-indigo-400",
    borderClass: "border-indigo-500/30",
    bgClass: "bg-indigo-50/60 dark:bg-indigo-950/20",
    capabilities: [
      "সকল শিক্ষকের প্রশ্ন রিভিউ ও ডিলিট",
      "অন্যান্য শিক্ষক ও অপারেটর আমন্ত্রণ",
      "ব্র্যান্ডিং, OMR ও ওয়ান-স্টপ নিয়ন্ত্রণ",
    ],
  },
  {
    id: "OPERATOR",
    title: "কম্পিউটার অপারেটর (Operator)",
    subtitle: "ফাইনাল প্রশ্নপত্র প্রিন্ট ও OMR স্ক্যানিং সহায়তা",
    icon: Printer,
    colorClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/30",
    bgClass: "bg-blue-50/60 dark:bg-blue-950/20",
    capabilities: [
      "ফাইনাল প্রশ্নপত্র প্রিন্ট (DOCX/PDF)",
      "OMR ভেরিফিকেশন ও রেজাল্ট আপলোড",
      "প্রশ্নপত্র এডিট বা পরিবর্তন ব্লক",
    ],
  },
]

export function InviteMemberView() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { tenant } = useTenant()

  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [selectedRole, setSelectedRole] = useState<SelectableRole>("TEACHER")
  const [message, setMessage] = useState("")

  const inviteMutation = useMutation(
    trpc.team.invite.mutationOptions({
      onSuccess: () => {
        toast.success("আমন্ত্রণপত্র সফলভাবে প্রেরণ করা হয়েছে!")
        queryClient.invalidateQueries({ queryKey: trpc.team.listInvitations.queryKey() })
        queryClient.invalidateQueries({ queryKey: trpc.team.listMembers.queryKey() })
        router.push("/team")
      },
      onError: (err) => {
        toast.error(err.message || "আমন্ত্রণপত্র পাঠাতে সমস্যা হয়েছে")
      },
    })
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error("অনুগ্রহ করে ইমেইল ঠিকানা প্রদান করুন।")
      return
    }

    inviteMutation.mutate({
      email: email.trim(),
      name: name.trim() || undefined,
      role: selectedRole,
      message: message.trim() || undefined,
    })
  }

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-3.5 md:space-y-8 font-solaiman">
      {/* ── 1. Page Header (Matching Refer Hub Concept) ── */}
      <header className="w-full min-w-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 md:gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-2.5 md:gap-3.5 min-w-0 max-w-full">
          <Link
            href="/team"
            className="shrink-0 size-9 md:size-10 rounded-xl md:rounded-2xl bg-muted/50 hover:bg-muted border border-border/60 flex items-center justify-center text-foreground transition-all cursor-pointer shadow-2xs active:scale-95"
            title="টিম তালিকায় ফিরুন"
          >
            <ArrowLeft className="size-4 md:size-4.5" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg md:text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
                নতুন শিক্ষক বা কর্মকর্তা আমন্ত্রণ
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 shrink-0 font-headline">
                <Users className="size-3 text-indigo-500" />
                <span>অফিসিয়াল টিম এনরোলমেন্ট</span>
              </span>
            </div>
            <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground leading-relaxed line-clamp-1 max-w-2xl">
              {tenant.nameBn || tenant.name}-এর জন্য নির্দিষ্ট ভূমিকা ও পারমিশন নির্ধারণ করে আনুষ্ঠানিক আমন্ত্রণপত্র প্রেরণ করুন।
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            asChild
            className="h-10.5 px-4 rounded-xl border-border bg-card hover:bg-muted text-xs sm:text-sm font-bold font-headline cursor-pointer"
          >
            <Link href="/team">টিম তালিকায় ফিরুন</Link>
          </Button>
        </div>
      </header>

      {/* ── 2. Dual Studio Layout (Matching Refer Studio Hub) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-6">
        {/* Left Column (7 Cols): The Dedicated Invitation Form */}
        <div className="lg:col-span-7 rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-3.5 md:p-6 shadow-xs space-y-3.5 md:space-y-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 font-headline">
              <UserPlus className="size-3" />
              <span>আমন্ত্রণপত্র ফর্ম</span>
            </span>
            <h3 className="text-base sm:text-lg font-bold font-headline text-slate-900 dark:text-foreground tracking-tight">
              শিক্ষকের তথ্য ও ভূমিকা নির্ধারণ
            </h3>
            <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed font-body">
              আমন্ত্রণপত্র পাঠানো হলে শিক্ষকের ইমেইলে একটি সুরক্ষিত অ্যাক্টিভেশন লিংক চলে যাবে।
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4 pt-1">
            {/* Email Address */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 font-headline flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                <span>শিক্ষকের ইমেইল ঠিকানা <span className="text-destructive">*</span></span>
              </Label>
              <Input
                type="email"
                placeholder="teacher@school.edu.bd"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={inviteMutation.isPending}
                className="h-9 md:h-10.5 rounded-lg md:rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-body"
                required
              />
            </div>

            {/* Full Name & Phone Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 font-headline flex items-center gap-1.5">
                  <User className="size-3.5 text-muted-foreground" />
                  <span>শিক্ষকের পুরো নাম (ঐচ্ছিক)</span>
                </Label>
                <Input
                  placeholder="যেমন: ড. মাহফুজুর রহমান"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={inviteMutation.isPending}
                  className="h-9 md:h-10.5 rounded-lg md:rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-body"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 font-headline flex items-center gap-1.5">
                  <Phone className="size-3.5 text-muted-foreground" />
                  <span>যোগাযোগের মোবাইল নম্বর (ঐচ্ছিক)</span>
                </Label>
                <Input
                  placeholder="০১৭xxxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={inviteMutation.isPending}
                  className="h-9 md:h-10.5 rounded-lg md:rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-body"
                />
              </div>
            </div>

            {/* Role Selection Interactive Cards */}
            <div className="space-y-2 pt-1">
              <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 font-headline flex items-center gap-1.5">
                <Shield className="size-3.5 text-muted-foreground" />
                <span>দায়িত্ব ও ভূমিকা নির্বাচন করুন (Role) <span className="text-destructive">*</span></span>
              </Label>

              <div className="grid grid-cols-1 gap-2.5">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon
                  const isSelected = selectedRole === opt.id

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedRole(opt.id)}
                      className={cn(
                        "p-3 md:p-4 rounded-xl md:rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 md:gap-3.5 relative select-none",
                        isSelected
                          ? `${opt.bgClass} ${opt.borderClass} ring-2 ring-primary/30 shadow-xs`
                          : "bg-card border-border/70 hover:bg-muted/40"
                      )}
                    >
                      <div
                        className={cn(
                          "size-9.5 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                          isSelected
                            ? "bg-white dark:bg-card border-primary/30"
                            : "bg-muted/50 border-border/50 text-muted-foreground"
                        )}
                      >
                        <Icon className={cn("size-5", opt.colorClass)} />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs sm:text-sm text-foreground">
                            {opt.title}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="size-4.5 text-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {opt.subtitle}
                        </p>

                        <div className="flex items-center gap-1.5 flex-wrap pt-1">
                          {opt.capabilities.map((cap, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center text-[10px] px-2 py-0.5 rounded-md bg-background/80 border border-border/60 text-muted-foreground font-medium"
                            >
                              • {cap}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Custom Welcome Message */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-muted-foreground font-headline">
                ব্যক্তিগত বার্তা বা প্রাতিষ্ঠানিক নির্দেশনা (ঐচ্ছিক)
              </Label>
              <Input
                placeholder="আমাদের প্রতিষ্ঠানের প্রশ্নপত্র প্রণয়ন ও মূল্যায়ন পোর্টালে আপনাকে স্বাগতম..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={inviteMutation.isPending}
                className="h-10.5 rounded-xl bg-muted/30 border-border text-xs font-body"
              />
            </div>

            {/* Submit Toolbar */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-border/50">
              <Button
                type="button"
                variant="outline"
                asChild
                className="h-11 px-4.5 rounded-xl font-bold text-xs cursor-pointer"
              >
                <Link href="/team">বাতিল</Link>
              </Button>
              <Button
                type="submit"
                disabled={inviteMutation.isPending}
                className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs sm:text-sm gap-2 shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                {inviteMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>আমন্ত্রণপত্র পাঠানো হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    <span>আমন্ত্রণপত্র প্রেরণ করুন</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column (5 Cols): Guidance & Security Explanations */}
        <div className="lg:col-span-5 space-y-4">
          {/* Policy Card */}
          <div className="rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] font-headline">
                <Info className="size-3" />
                <span>এক্সেস ও সিকিউরিটি পলিসি</span>
              </span>
              <h3 className="text-base sm:text-lg font-bold font-headline text-slate-900 dark:text-foreground tracking-tight">
                পাসওয়ার্ড ও অ্যাকাউন্ট সুরক্ষা
              </h3>
            </div>

            <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Lock className="size-4 text-emerald-500" />
                  <span>পাসওয়ার্ড সম্পূর্ণ শিক্ষকের নিজস্ব নিয়ন্ত্রণাধীন</span>
                </div>
                <p className="text-[11px]">
                  অ্যাডমিনকে কোনো পাসওয়ার্ড ঠিক করতে হয় না। শিক্ষক তার ইমেইলে প্রাপ্ত সুরক্ষিত লিংকে ক্লিক করে নিজে পছন্দমতো গোপন পাসওয়ার্ড নির্ধারণ করবেন।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Building2 className="size-4 text-indigo-500" />
                  <span>বিদ্যমান ব্যবহারকারীদের জন্য ওয়ান-ক্লিক লিঙ্ক</span>
                </div>
                <p className="text-[11px]">
                  শিক্ষকের যদি ইতিমধ্যে শিখনারীতে অ্যাকাউন্ট থাকে, তবে তিনি শুধু সাইন-ইন করে এই প্রতিষ্ঠানে যুক্ত হতে পারবেন। নতুন পাসওয়ার্ড লাগবে না।
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Shield className="size-4 text-amber-500" />
                  <span>বিলিং ও প্রাতিষ্ঠানিক নিয়ন্ত্রণ সম্পূর্ণ সুরক্ষিত</span>
                </div>
                <p className="text-[11px]">
                  সাধারণ শিক্ষক বা অপারেটররা কখনোই প্রতিষ্ঠানের ক্রেডিট ক্রয়, সাবস্ক্রিপশন পরিবর্তন বা প্রাতিষ্ঠানিক ব্র্যান্ডিং পরিবর্তন করতে পারবেন না।
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
