"use client"

import React from "react"
import Link from "next/link"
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
  Edit,
  X,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  toBengaliDigits,
  formatBengaliDate,
} from "@/modules/subscription-plan/utils"
import {
  getRoleMeta,
  getMemberInitial,
  canEditMember,
  type TeamFilterTab,
  type TeamMemberItem,
  type TeamInvitationItem,
} from "./team-helpers"

interface DesktopTeamViewProps {
  members: TeamMemberItem[]
  invitations: TeamInvitationItem[]
  totalMembers: number
  adminCount: number
  teacherCount: number
  operatorCount: number
  pendingCount: number
  activeTab: TeamFilterTab
  onTabChange: (tab: TeamFilterTab) => void
  searchQuery: string
  onSearchChange: (q: string) => void
  canManageMembers: boolean
  isOwner: boolean
  isMembersLoading?: boolean
  isInvitationsLoading?: boolean
  onEditRole: (member: TeamMemberItem) => void
  onRemoveMember: (member: TeamMemberItem) => void
  onResendInvitation: (invitationId: string) => void
  onRevokeInvitation: (inv: TeamInvitationItem) => void
  isResendPending?: boolean
  isRevokePending?: boolean
}

const RoleIcon: React.FC<{ role: string }> = ({ role }) => {
  switch (role) {
    case "OWNER":
      return <Crown className="size-3.5 shrink-0" />
    case "ADMIN":
      return <Shield className="size-3.5 shrink-0" />
    case "TEACHER":
      return <GraduationCap className="size-3.5 shrink-0" />
    case "OPERATOR":
      return <Printer className="size-3.5 shrink-0" />
    default:
      return null
  }
}

export const DesktopTeamView: React.FC<DesktopTeamViewProps> = ({
  members,
  invitations,
  totalMembers,
  adminCount,
  teacherCount,
  operatorCount,
  pendingCount,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  canManageMembers,
  isOwner,
  isMembersLoading,
  isInvitationsLoading,
  onEditRole,
  onRemoveMember,
  onResendInvitation,
  onRevokeInvitation,
  isResendPending,
  isRevokePending,
}) => {
  const tabs: { id: TeamFilterTab; label: string; count?: number }[] = [
    { id: "ALL", label: "সবগুলো", count: totalMembers },
    { id: "ADMIN", label: "প্রশাসক", count: adminCount },
    { id: "TEACHER", label: "শিক্ষক", count: teacherCount },
    { id: "OPERATOR", label: "অপারেটর", count: operatorCount },
    ...(canManageMembers
      ? [{ id: "INVITATIONS" as const, label: "আমন্ত্রণসমূহ", count: pendingCount }]
      : []),
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full min-w-0">
      {/* 1. Editorial Header */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground tracking-normal">
            টিম ও শিক্ষক ব্যবস্থাপনা
          </h1>
          <p className="text-sm text-muted-foreground">
            শিক্ষক, কোঅর্ডিনেটর ও স্টাফদের দায়িত্ব বণ্টন এবং অ্যাক্সেস পারমিশন
            নিয়ন্ত্রণ করুন
          </p>
        </div>

        {canManageMembers && (
          <Button
            asChild
            className="h-10 px-4 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
          >
            <Link href="/team/invite">
              <UserPlus className="size-4 mr-1.5" />
              <span>নতুন সদস্য যোগ করুন</span>
            </Link>
          </Button>
        )}
      </header>

      {/* 2. Unified 4-Cell Hairline Status Strip */}
      <section className="grid grid-cols-4 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden">
        <div className="p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users className="size-3.5 text-primary" />
            <span>মোট সদস্য</span>
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(totalMembers)} জন
          </p>
          <p className="text-xs text-muted-foreground">
            সক্রিয় শিক্ষক ও কর্মকর্তা
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="size-3.5 text-sky-500" />
            <span>অ্যাকাডেমিক প্রশাসক</span>
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(adminCount)} জন
          </p>
          <p className="text-xs text-muted-foreground">প্রধান ও কোঅর্ডিনেটর</p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <GraduationCap className="size-3.5 text-primary" />
            <span>বিষয়ভিত্তিক শিক্ষক</span>
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(teacherCount)} জন
          </p>
          <p className="text-xs text-muted-foreground">
            প্রশ্নপত্র প্রণয়ন ও মূল্যায়ন
          </p>
        </div>

        <button
          type="button"
          onClick={() => canManageMembers && onTabChange("INVITATIONS")}
          className={`p-5 space-y-1 text-left transition-colors ${
            canManageMembers ? "hover:bg-muted/20 cursor-pointer" : ""
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5 text-amber-500" />
            <span>অপেক্ষমাণ আমন্ত্রণ</span>
          </div>
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(pendingCount)} টি
          </p>
          <p className="text-xs text-muted-foreground">
            অ্যাক্টিভেশনের অপেক্ষায়
          </p>
        </button>
      </section>

      {/* 3. Unified Flat Team Directory Surface (zero nested cards) */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {/* Toolbar: Role/Invitation Tabs + Inline Search */}
        <div className="px-5 py-3.5 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap" role="tablist">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onTabChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-card text-foreground border border-border/70 shadow-2xs"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`tabular-nums text-xs ${
                        tab.id === "INVITATIONS" && tab.count > 0
                          ? "text-amber-600 dark:text-amber-400 font-bold"
                          : isActive
                          ? "text-primary"
                          : "text-muted-foreground/80"
                      }`}
                    >
                      ({toBengaliDigits(tab.count)})
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {activeTab !== "INVITATIONS" && (
            <div className="relative w-64 shrink-0">
              <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="নাম, ইমেইল বা ফোন খুঁজুন..."
                className="pl-8 pr-7 h-9 rounded-xl bg-background border-border/70 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="খোঁজা মুছুন"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Members Table OR Invitations Table */}
        {activeTab !== "INVITATIONS" ? (
          isMembersLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-1.5">
              <Users className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold text-foreground">
                কোনো সদস্য পাওয়া যায়নি
              </p>
              <p className="text-xs text-muted-foreground">
                {searchQuery
                  ? "অন্য কোনো নাম বা ইমেইল দিয়ে চেষ্টা করুন।"
                  : "নতুন শিক্ষক বা স্টাফ যুক্ত করতে উপরের বাটনে ক্লিক করুন।"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/10 text-muted-foreground font-semibold">
                    <th className="py-3 pl-6 pr-3">সদস্য</th>
                    <th className="py-3 px-3">ভূমিকা</th>
                    <th className="py-3 px-3">যোগাযোগ</th>
                    <th className="py-3 px-3 text-center">যোগদান</th>
                    <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                    {canManageMembers && (
                      <th className="py-3 pl-3 pr-6 text-right">অ্যাকশন</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {members.map((member) => {
                    const roleMeta = getRoleMeta(member.role)
                    const editable = canEditMember(
                      member,
                      canManageMembers,
                      isOwner
                    )
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <td className="py-3.5 pl-6 pr-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="size-9 rounded-xl bg-muted/60 border border-border/60 flex items-center justify-center shrink-0 text-xs font-bold text-foreground overflow-hidden">
                              {member.user.image ? (
                                <img
                                  src={member.user.image}
                                  alt={member.user.name || "User"}
                                  className="size-full object-cover"
                                />
                              ) : (
                                getMemberInitial(member)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">
                                {member.user.name || "নাম নির্ধারিত নয়"}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {member.user.email || "—"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${roleMeta.badgeClass}`}
                          >
                            <RoleIcon role={member.role} />
                            <span>{roleMeta.label}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-muted-foreground tabular-nums">
                          {member.user.phoneNumber
                            ? toBengaliDigits(member.user.phoneNumber)
                            : "—"}
                        </td>

                        <td className="py-3.5 px-3 text-center text-muted-foreground">
                          {formatBengaliDate(
                            member.joinedAt || member.createdAt
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/25">
                            <CheckCircle2 className="size-3" />
                            <span>সক্রিয়</span>
                          </span>
                        </td>

                        {canManageMembers && (
                          <td className="py-3.5 pl-3 pr-6 text-right">
                            {editable ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0 rounded-lg cursor-pointer"
                                    aria-label="সদস্য অ্যাকশন"
                                  >
                                    <MoreVertical className="size-4 text-muted-foreground" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-44 rounded-xl"
                                >
                                  <DropdownMenuItem
                                    onClick={() => onEditRole(member)}
                                    className="text-xs font-medium cursor-pointer"
                                  >
                                    <Edit className="size-3.5 mr-2" />
                                    <span>ভূমিকা পরিবর্তন</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => onRemoveMember(member)}
                                    className="text-xs font-medium text-destructive focus:text-destructive cursor-pointer"
                                  >
                                    <Trash2 className="size-3.5 mr-2" />
                                    <span>ডিলিট করুন</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : isInvitationsLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : invitations.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-1.5">
            <Mail className="size-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm font-semibold text-foreground">
              কোনো অপেক্ষমাণ আমন্ত্রণ নেই
            </p>
            <p className="text-xs text-muted-foreground">
              নতুন সদস্যকে আমন্ত্রণ জানালে সেটি এখানে দেখা যাবে।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border/60 bg-muted/10 text-muted-foreground font-semibold">
                  <th className="py-3 pl-6 pr-3">ইমেইল ও নাম</th>
                  <th className="py-3 px-3">নির্ধারিত ভূমিকা</th>
                  <th className="py-3 px-3 text-center">তারিখ</th>
                  <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                  <th className="py-3 pl-3 pr-6 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {invitations.map((inv) => {
                  const roleMeta = getRoleMeta(inv.role)
                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="text-sm font-semibold text-foreground">
                          {inv.email}
                        </p>
                        {inv.name && (
                          <p className="text-xs text-muted-foreground">
                            {inv.name}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${roleMeta.badgeClass}`}
                        >
                          <RoleIcon role={inv.role} />
                          <span>{roleMeta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center text-muted-foreground">
                        {formatBengaliDate(inv.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                          <Clock className="size-3" />
                          <span>অপেক্ষমাণ</span>
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onResendInvitation(inv.id)}
                            disabled={isResendPending}
                            className="h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            <RotateCw className="size-3.5 mr-1" />
                            <span>পুনরায় পাঠান</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onRevokeInvitation(inv)}
                            disabled={isRevokePending}
                            className="h-8 px-2.5 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 cursor-pointer"
                          >
                            <Trash2 className="size-3.5 mr-1" />
                            <span>বাতিল</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
