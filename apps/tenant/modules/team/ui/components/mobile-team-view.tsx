"use client"

import React from "react"
import Link from "next/link"
import {
  Users,
  UserPlus,
  Search,
  MoreVertical,
  Mail,
  RotateCw,
  Trash2,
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

interface MobileTeamViewProps {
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

export const MobileTeamView: React.FC<MobileTeamViewProps> = ({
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
  const tabs: { id: TeamFilterTab; label: string; count: number }[] = [
    { id: "ALL", label: "সব", count: totalMembers },
    { id: "ADMIN", label: "অ্যাডমিন", count: adminCount },
    { id: "TEACHER", label: "শিক্ষক", count: teacherCount },
    { id: "OPERATOR", label: "অপারেটর", count: operatorCount },
    ...(canManageMembers
      ? [{ id: "INVITATIONS" as const, label: "আমন্ত্রণ", count: pendingCount }]
      : []),
  ]

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Mobile Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
            টিম ও শিক্ষক
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums truncate">
            মোট {toBengaliDigits(totalMembers)} জন সক্রিয় সদস্য
          </p>
        </div>

        {canManageMembers && (
          <Button
            asChild
            size="sm"
            className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
          >
            <Link href="/team/invite">
              <UserPlus className="size-3.5 mr-1" />
              <span>যোগ করুন</span>
            </Link>
          </Button>
        )}
      </header>

      {/* 2. Compact Unified 2×2 Status Grid (~58px/row, gap-px hairline) */}
      <section className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        <div className="bg-card px-3.5 py-2.5">
          <span className="text-xs text-muted-foreground block">মোট সদস্য</span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(totalMembers)} জন
          </span>
        </div>

        <div className="bg-card px-3.5 py-2.5">
          <span className="text-xs text-muted-foreground block">
            অ্যাডমিন / প্রধান
          </span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(adminCount)} জন
          </span>
        </div>

        <div className="bg-card px-3.5 py-2.5">
          <span className="text-xs text-muted-foreground block">
            বিষয়ভিত্তিক শিক্ষক
          </span>
          <span className="text-sm font-bold text-primary tabular-nums block mt-0.5">
            {toBengaliDigits(teacherCount)} জন
          </span>
        </div>

        <button
          type="button"
          onClick={() => canManageMembers && onTabChange("INVITATIONS")}
          className="bg-card px-3.5 py-2.5 text-left"
        >
          <span className="text-xs text-muted-foreground block">
            অপেক্ষমাণ আমন্ত্রণ
          </span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(pendingCount)} টি
          </span>
        </button>
      </section>

      {/* 3. Search + Horizontally Scrollable Role Filter Chips */}
      <div className="space-y-2.5 min-w-0">
        {activeTab !== "INVITATIONS" && (
          <div className="relative">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="নাম, ইমেইল বা ফোন খুঁজুন..."
              className="pl-8.5 pr-8 h-9 rounded-xl bg-card border-border/70 text-xs"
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

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x"
          role="tablist"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-primary/15 text-primary border-primary/30"
                    : "bg-card text-muted-foreground border-border/70"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">
                  ({toBengaliDigits(tab.count)})
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 4. Flat Hairline Directory List */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {activeTab !== "INVITATIONS" ? (
          isMembersLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <Users className="size-7 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-semibold text-foreground">
                কোনো সদস্য পাওয়া যায়নি
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {members.map((member) => {
                const roleMeta = getRoleMeta(member.role)
                const editable = canEditMember(member, canManageMembers, isOwner)

                return (
                  <div
                    key={member.id}
                    className="px-4 py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="size-9 rounded-xl bg-muted/60 border border-border/60 flex items-center justify-center shrink-0 text-xs font-bold text-foreground overflow-hidden mt-0.5">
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

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {member.user.name || "নাম নির্ধারিত নয়"}
                          </p>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${roleMeta.badgeClass}`}
                          >
                            {roleMeta.shortLabel}
                          </span>
                        </div>

                        <p className="text-xs text-muted-foreground truncate">
                          {member.user.email || "—"}
                        </p>

                        <p className="text-xs text-muted-foreground tabular-nums">
                          {member.user.phoneNumber
                            ? `${toBengaliDigits(member.user.phoneNumber)} • `
                            : ""}
                          যোগদান:{" "}
                          {formatBengaliDate(
                            member.joinedAt || member.createdAt
                          )}
                        </p>
                      </div>
                    </div>

                    {editable && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-8 p-0 rounded-lg shrink-0 cursor-pointer"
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
                    )}
                  </div>
                )
              })}
            </div>
          )
        ) : isInvitationsLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : invitations.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1.5">
            <Mail className="size-7 mx-auto text-muted-foreground/40" />
            <p className="text-xs font-semibold text-foreground">
              কোনো অপেক্ষমাণ আমন্ত্রণ নেই
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {invitations.map((inv) => {
              const roleMeta = getRoleMeta(inv.role)
              return (
                <div key={inv.id} className="px-4 py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {inv.email}
                      </p>
                      {inv.name && (
                        <p className="text-xs text-muted-foreground truncate">
                          {inv.name}
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.shortLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      {formatBengaliDate(inv.createdAt)}
                    </span>

                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onResendInvitation(inv.id)}
                        disabled={isResendPending}
                        className="h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        <RotateCw className="size-3 mr-1" />
                        <span>পুনরায় পাঠান</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onRevokeInvitation(inv)}
                        disabled={isRevokePending}
                        className="size-8 p-0 rounded-lg text-destructive hover:bg-destructive/10 cursor-pointer"
                        aria-label="বাতিল"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
