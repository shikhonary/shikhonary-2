"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { useTenant, useTenantRole } from "@/modules/layout/ui/components/tenant-provider"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@workspace/ui/components/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Users,
  UserPlus,
  Shield,
  GraduationCap,
  Printer,
  Crown,
  Search,
  MoreVertical,
  Mail,
  RotateCw,
  Trash2,
  Clock,
  CheckCircle2,
  Building2,
  Edit,
  Sparkles,
  ArrowRight,
  Phone,
  Calendar,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits, formatBengaliDate } from "@/modules/subscription-plan/utils"
import { ChangeRoleDialog } from "../components/change-role-dialog"
import { toast } from "sonner"

type FilterTab = "ALL" | "ADMIN" | "TEACHER" | "OPERATOR" | "INVITATIONS"

export function TeamView() {
  const queryClient = useQueryClient()
  const { tenant } = useTenant()
  const { isOwner, isAdmin, canManageMembers } = useTenantRole()

  const [activeTab, setActiveTab] = useState<FilterTab>("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [memberToEdit, setMemberToEdit] = useState<any>(null)

  // ── Queries ──
  const { data: members = [], isLoading: isMembersLoading } = useQuery(
    trpc.team.listMembers.queryOptions()
  )

  const { data: invitations = [], isLoading: isInvitationsLoading } = useQuery(
    trpc.team.listInvitations.queryOptions()
  )

  // ── Mutations ──
  const removeMemberMutation = useMutation(
    trpc.team.removeMember.mutationOptions({
      onSuccess: () => {
        toast.success("সদস্যকে সফলভাবে প্রতিষ্ঠান থেকে অপসারণ করা হয়েছে")
        queryClient.invalidateQueries({ queryKey: trpc.team.listMembers.queryKey() })
      },
      onError: (err) => {
        toast.error(err.message || "অপসারণ করতে ব্যর্থ হয়েছে")
      },
    })
  )

  const revokeInvitationMutation = useMutation(
    trpc.team.revokeInvitation.mutationOptions({
      onSuccess: () => {
        toast.success("আমন্ত্রণপত্র সফলভাবে বাতিল করা হয়েছে")
        queryClient.invalidateQueries({ queryKey: trpc.team.listInvitations.queryKey() })
      },
      onError: (err) => {
        toast.error(err.message || "বাতিল করতে ব্যর্থ হয়েছে")
      },
    })
  )

  const resendInvitationMutation = useMutation(
    trpc.team.resendInvitation.mutationOptions({
      onSuccess: () => {
        toast.success("আমন্ত্রণপত্র সফলভাবে পুনঃপ্রেরণ করা হয়েছে")
        queryClient.invalidateQueries({ queryKey: trpc.team.listInvitations.queryKey() })
      },
      onError: (err) => {
        toast.error(err.message || "পুনঃপ্রেরণ করতে ব্যর্থ হয়েছে")
      },
    })
  )

  const handleRemoveMember = (member: any) => {
    if (confirm(`আপনি কি নিশ্চিত যে "${member.user.name || member.user.email}"-কে এই প্রতিষ্ঠান থেকে অপসারণ করতে চান?`)) {
      removeMemberMutation.mutate({ memberId: member.id })
    }
  }

  const handleRevokeInvitation = (inv: any) => {
    if (confirm(`"${inv.email}"-এর আমন্ত্রণপত্রটি বাতিল করতে চান?`)) {
      revokeInvitationMutation.mutate({ invitationId: inv.id })
    }
  }

  // ── Metrics Calculation ──
  const totalMembers = members.length
  const adminCount = members.filter((m: any) => m.role === "ADMIN" || m.role === "OWNER").length
  const teacherCount = members.filter((m: any) => m.role === "TEACHER").length
  const pendingCount = invitations.length

  // ── Filtered Members ──
  const filteredMembers = members.filter((m: any) => {
    const matchesSearch =
      (m.user.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.user.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.user.phoneNumber || "").includes(searchQuery)

    if (!matchesSearch) return false

    if (activeTab === "ADMIN") return m.role === "ADMIN" || m.role === "OWNER"
    if (activeTab === "TEACHER") return m.role === "TEACHER"
    if (activeTab === "OPERATOR") return m.role === "OPERATOR"
    return true
  })

  // ── Stats Array matching Refer View Concept ──
  const stats = [
    {
      title: "মোট টিম মেম্বার",
      value: `${toBengaliDigits(totalMembers)} জন`,
      subtitle: "সক্রিয় শিক্ষক ও কর্মকর্তা",
      icon: Users,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "অ্যাকাডেমিক প্রশাসক",
      mobileTitle: "অ্যাকাডেমিক অ্যাডমিন",
      value: `${toBengaliDigits(adminCount)} জন`,
      subtitle: "প্রধান ও কোঅর্ডিনেটর",
      icon: Shield,
      iconColor: "text-purple-600 dark:text-purple-400",
      iconBg: "bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800/40",
    },
    {
      title: "বিষয়ভিত্তিক শিক্ষক",
      value: `${toBengaliDigits(teacherCount)} জন`,
      subtitle: "প্রশ্নপত্র প্রণয়ন ও মূল্যায়ন",
      icon: GraduationCap,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "অপেক্ষমাণ আমন্ত্রণ",
      value: `${toBengaliDigits(pendingCount)} টি`,
      subtitle: "অ্যাক্টিভেশনের অপেক্ষায়",
      icon: Clock,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
  ]

  // ── Role Badges Renderer ──
  const renderRoleBadge = (role: string) => {
    switch (role) {
      case "OWNER":
        return (
          <Badge
            variant="outline"
            className="bg-amber-50/70 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40 font-bold font-solaiman text-[11px] px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1.5 shrink-0"
          >
            <Crown className="size-3.5 text-amber-500" />
            <span>প্রধান / স্বত্বাধিকারী</span>
          </Badge>
        )
      case "ADMIN":
        return (
          <Badge
            variant="outline"
            className="bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/40 font-bold font-solaiman text-[11px] px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1.5 shrink-0"
          >
            <Shield className="size-3.5 text-indigo-500" />
            <span>অ্যাকাডেমিক কোঅর্ডিনেটর</span>
          </Badge>
        )
      case "TEACHER":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40 font-bold font-solaiman text-[11px] px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1.5 shrink-0"
          >
            <GraduationCap className="size-3.5 text-emerald-500" />
            <span>বিষয়ভিত্তিক শিক্ষক</span>
          </Badge>
        )
      case "OPERATOR":
        return (
          <Badge
            variant="outline"
            className="bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/40 font-bold font-solaiman text-[11px] px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1.5 shrink-0"
          >
            <Printer className="size-3.5 text-blue-500" />
            <span>কম্পিউটার অপারেটর</span>
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-xs font-solaiman">
            {role}
          </Badge>
        )
    }
  }

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 font-solaiman">
      {/* ── 1. Page Header (Matching Refer View Concept) ── */}
      <header className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3.5 min-w-0 max-w-full">
          <div className="shrink-0 size-11 sm:size-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-xs">
            <Users className="size-5 sm:size-6 stroke-[1.8]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
                টিম ও শিক্ষক ব্যবস্থাপনা
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 shrink-0 font-headline">
                <Shield className="size-3 text-indigo-500" />
                <span>অ্যাক্সেস কন্ট্রোল ও দায়িত্ব বণ্টন</span>
              </span>
            </div>
            <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground font-body leading-relaxed md:line-clamp-1 max-w-2xl">
              প্রতিষ্ঠানের সহকারী শিক্ষক, কোঅর্ডিনেটর ও স্টাফদের দায়িত্ব বণ্টন করুন এবং তাদের প্রয়োজনীয় এক্সেস পারমিশন নিয়ন্ত্রণ করুন।
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 flex-wrap">
          {canManageMembers && (
            <Button
              asChild
              className="group relative h-11 px-5 rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-xs sm:text-sm shadow-md shadow-primary/25 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
            >
              <Link href="/team/invite">
                <UserPlus className="size-4" />
                <span>নতুন শিক্ষক / স্টাফ যোগ করুন</span>
                <ArrowRight className="size-4 ml-0.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          )}
        </div>
      </header>

      {/* ── 2. KPI Metrics Grid (Matching Refer KPI Cards) ── */}
      <section className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4.5 font-solaiman">
          {stats.map((s, idx) => {
            const Icon = s.icon
            return (
              <article
                key={idx}
                className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-muted-foreground font-solaiman">
                      {s.mobileTitle ? (
                        <>
                          <span className="md:hidden">{s.mobileTitle}</span>
                          <span className="hidden md:inline">{s.title}</span>
                        </>
                      ) : (
                        s.title
                      )}
                    </p>
                    <h3 className="text-xl sm:text-2xl font-bold font-solaiman text-foreground tracking-tight">
                      {s.value}
                    </h3>
                  </div>
                  <div
                    className={cn(
                      "size-9 sm:size-10 rounded-xl flex items-center justify-center shrink-0",
                      s.iconBg,
                      s.iconColor
                    )}
                  >
                    <Icon className="size-4 sm:size-5 stroke-[1.8]" />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.04] font-solaiman truncate">
                  {s.subtitle}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      {/* ── 3. Quick Action Hub Banner (Matching Refer Share Studio) ── */}
      {canManageMembers && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 font-headline">
              <Sparkles className="size-3" />
              <span>টিম অ্যাক্টিভেশন স্টুডিও</span>
            </span>
            <h3 className="text-base sm:text-lg font-bold font-headline text-slate-900 dark:text-foreground tracking-tight">
              সহকর্মী শিক্ষকদের সাথে যৌথভাবে প্রশ্নপত্র প্রণয়ন করুন
            </h3>
            <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed font-body">
              আপনার স্কুলের অন্যান্য বিষয়ের শিক্ষকদের আমন্ত্রণ জানান। শিক্ষকগণ নিজে প্রশ্নপত্র তৈরি করতে পারবেন কিন্তু প্রাতিষ্ঠানিক বিলিং ও সেটিংস সম্পূর্ণ সুরক্ষিত থাকবে।
            </p>
          </div>

          <Button
            asChild
            className="h-10.5 px-4.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs gap-1.5 shrink-0 cursor-pointer shadow-xs active:scale-95 transition-all"
          >
            <Link href="/team/invite">
              <UserPlus className="size-4" />
              <span>আমন্ত্রণ ফর্ম ওপেন করুন</span>
            </Link>
          </Button>
        </div>
      )}

      {/* ── 4. Main Table & Card Section ── */}
      <div className="space-y-4">
        {/* Section Header & Tab Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border/50">
          <div>
            <h3 className="font-headline font-bold text-base sm:text-lg text-slate-900 dark:text-foreground">
              সদস্য তালিকা ও অ্যাক্টিভিটি
            </h3>
            <p className="text-xs text-muted-foreground font-body">
              নিবন্ধিত শিক্ষক এবং তাদের বর্তমান দায়িত্ব ও ভূমিকার বিবরণ
            </p>
          </div>

          {/* Filter Tabs matching Refer / QuestionPaperFilterBar */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/70 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06] shrink-0 self-start sm:self-auto flex-wrap">
            <button
              onClick={() => setActiveTab("ALL")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-headline font-bold transition-all cursor-pointer",
                activeTab === "ALL"
                  ? "bg-white dark:bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              সবগুলো ({toBengaliDigits(totalMembers)})
            </button>
            <button
              onClick={() => setActiveTab("ADMIN")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-headline font-bold transition-all cursor-pointer",
                activeTab === "ADMIN"
                  ? "bg-white dark:bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="md:hidden">অ্যাডমিন ({toBengaliDigits(adminCount)})</span>
              <span className="hidden md:inline">প্রশাসক ({toBengaliDigits(adminCount)})</span>
            </button>
            <button
              onClick={() => setActiveTab("TEACHER")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-headline font-bold transition-all cursor-pointer",
                activeTab === "TEACHER"
                  ? "bg-white dark:bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              শিক্ষক ({toBengaliDigits(teacherCount)})
            </button>
            <button
              onClick={() => setActiveTab("OPERATOR")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-headline font-bold transition-all cursor-pointer",
                activeTab === "OPERATOR"
                  ? "bg-white dark:bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              অপারেটর
            </button>
            {canManageMembers && (
              <button
                onClick={() => setActiveTab("INVITATIONS")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-headline font-bold transition-all cursor-pointer flex items-center gap-1.5",
                  activeTab === "INVITATIONS"
                    ? "bg-white dark:bg-card text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>আমন্ত্রণসমূহ</span>
                {pendingCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 text-[10px] font-bold">
                    {toBengaliDigits(pendingCount)}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Search Bar for Members */}
        {activeTab !== "INVITATIONS" && (
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম, ইমেইল বা ফোন দিয়ে খুঁজুন..."
              className="h-10.5 pl-9 rounded-xl bg-card border-border text-xs sm:text-sm font-body"
            />
          </div>
        )}

        {/* ── Mobile View: Adaptive Card Grid (md:hidden) Matching Refer View ── */}
        <div className="space-y-3 md:hidden">
          {activeTab !== "INVITATIONS" ? (
            isMembersLoading ? (
              <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-8 text-center text-xs text-muted-foreground animate-pulse font-body">
                সদস্য তালিকা লোড হচ্ছে...
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-12 px-6 text-center">
                <div className="size-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-3">
                  <Users className="size-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-foreground font-headline">
                  কোনো সদস্য পাওয়া যায়নি
                </h3>
                <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto font-body">
                  {searchQuery
                    ? "আপনার অনুসন্ধান শব্দের সাথে মিল রেখে কোনো রেকর্ড পাওয়া যায়নি।"
                    : "উপরে '+ নতুন শিক্ষক / স্টাফ যোগ করুন' বাটনে ক্লিক করে শিক্ষকদের আমন্ত্রণ জানান।"}
                </p>
              </div>
            ) : (
              filteredMembers.map((member: any) => {
                const isTargetOwner = member.role === "OWNER"
                const canEditThisMember =
                  canManageMembers && !isTargetOwner && (isOwner || member.role !== "ADMIN")

                return (
                  <article
                    key={member.id}
                    className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] p-4 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="size-9 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 border border-primary/20 text-xs">
                          {member.user.image ? (
                            <img
                              src={member.user.image}
                              alt={member.user.name || "User"}
                              className="w-full h-full object-cover rounded-xl"
                            />
                          ) : (
                            (member.user.name || member.user.email || "U")[0].toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm font-headline text-foreground truncate">
                            {member.user.name || "শিক্ষক / কর্মকর্তা"}
                          </h4>
                          <span className="text-xs text-muted-foreground block font-body truncate">
                            {member.user.email}
                          </span>
                        </div>
                      </div>

                      {renderRoleBadge(member.role)}
                    </div>

                    {member.user.phoneNumber && (
                      <div className="text-xs text-muted-foreground font-body flex items-center gap-1.5">
                        <Phone className="size-3 text-muted-foreground" />
                        <span>{toBengaliDigits(member.user.phoneNumber)}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] text-xs font-headline">
                      <div className="flex items-center gap-1 text-muted-foreground font-body">
                        <Calendar className="size-3" />
                        <span>যোগদান: {formatBengaliDate(member.joinedAt)}</span>
                      </div>

                      {canEditThisMember && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setMemberToEdit(member)}
                            className="h-7 px-2 rounded-lg text-[11px] font-bold gap-1 cursor-pointer"
                          >
                            <Edit className="size-3 text-primary" />
                            <span>রোল বদল</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveMember(member)}
                            className="size-7 p-0 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer"
                            title="অপসারণ করুন"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })
            )
          ) : (
            /* Mobile Invitations Card List */
            isInvitationsLoading ? (
              <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-8 text-center text-xs text-muted-foreground animate-pulse font-body">
                আমন্ত্রণপত্র লোড হচ্ছে...
              </div>
            ) : invitations.length === 0 ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-12 px-6 text-center">
                <div className="size-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-2">
                  <Mail className="size-5" />
                </div>
                <h3 className="text-sm font-bold text-foreground">কোনো অপেক্ষমাণ আমন্ত্রণ নেই</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  নতুন কোনো শিক্ষককে যুক্ত করতে উপরে আমন্ত্রণ বাটন ব্যবহার করুন।
                </p>
              </div>
            ) : (
              invitations.map((inv: any) => (
                <article
                  key={inv.id}
                  className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] p-4 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-sm text-foreground block font-body truncate">
                        {inv.email}
                      </span>
                      {inv.name && (
                        <span className="text-xs text-muted-foreground block truncate">{inv.name}</span>
                      )}
                    </div>
                    {renderRoleBadge(inv.role)}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] text-xs font-headline">
                    <span className="text-muted-foreground font-body">
                      তারিখ: {formatBengaliDate(inv.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => resendInvitationMutation.mutate({ invitationId: inv.id })}
                        disabled={resendInvitationMutation.isPending}
                        className="h-7 px-2 rounded-lg text-[11px] font-bold gap-1 cursor-pointer"
                      >
                        <RotateCw className="size-3" />
                        <span>পুনরায় পাঠান</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRevokeInvitation(inv)}
                        disabled={revokeInvitationMutation.isPending}
                        className="size-7 p-0 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer"
                        title="বাতিল করুন"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))
            )
          )}
        </div>

        {/* ── Desktop Table View (hidden md:block) Matching Refer Desktop Table ── */}
        <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
          {activeTab !== "INVITATIONS" ? (
            <Table className="w-full text-left">
              <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
                <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06] hover:bg-transparent">
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline min-w-[220px]">
                    সদস্যের নাম ও বিবরণ
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline min-w-[160px]">
                    বর্তমান ভূমিকা (Role)
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline text-center">
                    যোগদানের তারিখ
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline text-center">
                    স্ট্যাটাস
                  </TableHead>
                  {canManageMembers && (
                    <TableHead className="px-6 py-3.5 text-right font-bold text-xs text-muted-foreground font-headline">
                      অ্যাকশন
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {isMembersLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground font-body">
                      টিম মেম্বার লোড হচ্ছে...
                    </TableCell>
                  </TableRow>
                ) : filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-14 text-center">
                      <div className="size-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-3">
                        <Users className="size-6" />
                      </div>
                      <h3 className="text-base font-bold text-foreground font-headline">
                        কোনো সদস্য পাওয়া যায়নি
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto font-body">
                        {searchQuery
                          ? "আপনার অনুসন্ধান শব্দের সাথে মিল রেখে কোনো রেকর্ড পাওয়া যায়নি।"
                          : "উপরে '+ নতুন শিক্ষক / স্টাফ যোগ করুন' বাটনে ক্লিক করে শিক্ষকদের আমন্ত্রণ জানান।"}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member: any) => {
                    const isTargetOwner = member.role === "OWNER"
                    const canEditThisMember =
                      canManageMembers && !isTargetOwner && (isOwner || member.role !== "ADMIN")

                    return (
                      <TableRow
                        key={member.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-100 dark:border-white/[0.04]"
                      >
                        {/* Name & Contact */}
                        <TableCell className="py-4 px-6 font-medium text-foreground">
                          <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/40 flex items-center justify-center shrink-0 font-bold text-sm">
                              {member.user.image ? (
                                <img
                                  src={member.user.image}
                                  alt={member.user.name || "User"}
                                  className="w-full h-full object-cover rounded-xl"
                                />
                              ) : (
                                (member.user.name || member.user.email || "U")[0].toUpperCase()
                              )}
                            </div>
                            <div>
                              <span className="font-bold font-headline text-slate-900 dark:text-foreground text-sm block">
                                {member.user.name || "শিক্ষক / কর্মকর্তা"}
                              </span>
                              <span className="text-xs text-muted-foreground font-body block">
                                {member.user.email}
                              </span>
                              {member.user.phoneNumber && (
                                <span className="text-[11px] text-muted-foreground/80 font-body block">
                                  📞 {toBengaliDigits(member.user.phoneNumber)}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        {/* Role Badge */}
                        <TableCell className="py-4 px-6">
                          {renderRoleBadge(member.role)}
                        </TableCell>

                        {/* Joined At */}
                        <TableCell className="py-4 px-6 text-center text-xs text-muted-foreground font-solaiman">
                          {formatBengaliDate(member.joinedAt)}
                        </TableCell>

                        {/* Status */}
                        <TableCell className="py-4 px-6 text-center">
                          <Badge
                            variant="outline"
                            className="bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40 text-xs px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1 font-headline font-semibold"
                          >
                            <CheckCircle2 className="size-3 text-emerald-500" />
                            <span>সক্রিয়</span>
                          </Badge>
                        </TableCell>

                        {/* Actions */}
                        {canManageMembers && (
                          <TableCell className="py-4 px-6 text-right">
                            {canEditThisMember ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0 rounded-lg hover:bg-muted cursor-pointer"
                                  >
                                    <MoreVertical className="size-4 text-muted-foreground" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="rounded-xl w-44 font-solaiman">
                                  <DropdownMenuItem
                                    onClick={() => setMemberToEdit(member)}
                                    className="cursor-pointer gap-2 text-xs"
                                  >
                                    <Edit className="size-3.5 text-primary" />
                                    <span>ভূমিকা পরিবর্তন করুন</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleRemoveMember(member)}
                                    className="cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="size-3.5" />
                                    <span>সদস্য অপসারণ করুন</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-[11px] text-muted-foreground italic font-body">
                                {isTargetOwner ? "স্বত্বাধিকারী" : "সুরক্ষিত"}
                              </span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          ) : (
            /* Desktop Invitations Table */
            <Table className="w-full text-left">
              <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
                <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06] hover:bg-transparent">
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline min-w-[200px]">
                    প্রাপকের ইমেইল ও নাম
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline min-w-[140px]">
                    বরাদ্দকৃত ভূমিকা
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline text-center">
                    আমন্ত্রণের তারিখ
                  </TableHead>
                  <TableHead className="px-6 py-3.5 font-bold text-xs text-muted-foreground font-headline text-center">
                    স্ট্যাটাস
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-right font-bold text-xs text-muted-foreground font-headline">
                    অ্যাকশন
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {isInvitationsLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground font-body">
                      আমন্ত্রণপত্র লোড হচ্ছে...
                    </TableCell>
                  </TableRow>
                ) : invitations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-14 text-center">
                      <div className="size-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-2">
                        <Mail className="size-5" />
                      </div>
                      <p className="text-sm font-bold text-foreground font-headline">কোনো অপেক্ষমাণ আমন্ত্রণ নেই</p>
                      <p className="text-xs text-muted-foreground mt-0.5 font-body">
                        নতুন কোনো শিক্ষককে যুক্ত করতে উপরে আমন্ত্রণ বাটন ব্যবহার করুন।
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  invitations.map((inv: any) => (
                    <TableRow
                      key={inv.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-100 dark:border-white/[0.04]"
                    >
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                            <Mail className="size-4" />
                          </div>
                          <div>
                            <span className="font-bold text-sm text-foreground block font-body">
                              {inv.email}
                            </span>
                            {inv.name && (
                              <span className="text-xs text-muted-foreground block">{inv.name}</span>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-4 px-6">
                        {renderRoleBadge(inv.role)}
                      </TableCell>

                      <TableCell className="py-4 px-6 text-center text-xs text-muted-foreground font-solaiman">
                        {formatBengaliDate(inv.createdAt)}
                      </TableCell>

                      <TableCell className="py-4 px-6 text-center">
                        <Badge
                          variant="outline"
                          className="bg-amber-50/70 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40 text-xs px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1 font-headline font-semibold"
                        >
                          <Clock className="size-3 text-amber-500" />
                          <span>অপেক্ষমাণ</span>
                        </Badge>
                      </TableCell>

                      <TableCell className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => resendInvitationMutation.mutate({ invitationId: inv.id })}
                            disabled={resendInvitationMutation.isPending}
                            className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 cursor-pointer"
                          >
                            <RotateCw className="size-3.5" />
                            <span>পুনরায় পাঠান</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRevokeInvitation(inv)}
                            disabled={revokeInvitationMutation.isPending}
                            className="h-8 px-2.5 rounded-lg text-xs font-bold text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                            <span>বাতিল</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* ── 5. Change Role Dialog ── */}
      <ChangeRoleDialog
        member={memberToEdit}
        open={!!memberToEdit}
        onOpenChange={(open) => !open && setMemberToEdit(null)}
      />
    </div>
  )
}
