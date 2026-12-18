"use client"

import React, { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { useTenantRole } from "@/modules/layout/ui/components/tenant-provider"
import { ChangeRoleDialog } from "../components/change-role-dialog"
import { DesktopTeamView } from "../components/desktop-team-view"
import { MobileTeamView } from "../components/mobile-team-view"
import type {
  TeamFilterTab,
  TeamMemberItem,
  TeamInvitationItem,
} from "../components/team-helpers"
import { toast } from "sonner"

export function TeamView() {
  const queryClient = useQueryClient()
  const { isOwner, canManageMembers } = useTenantRole()

  const [activeTab, setActiveTab] = useState<TeamFilterTab>("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [memberToEdit, setMemberToEdit] = useState<TeamMemberItem | null>(null)

  // Queries
  const { data: rawMembers = [], isLoading: isMembersLoading } = useQuery(
    trpc.team.listMembers.queryOptions()
  )
  const { data: rawInvitations = [], isLoading: isInvitationsLoading } =
    useQuery(trpc.team.listInvitations.queryOptions())

  const members = rawMembers as TeamMemberItem[]
  const invitations = rawInvitations as TeamInvitationItem[]

  // Mutations
  const removeMemberMutation = useMutation(
    trpc.team.removeMember.mutationOptions({
      onSuccess: () => {
        toast.success("সদস্যকে সফলভাবে প্রতিষ্ঠান থেকে ডিলিট করা হয়েছে")
        queryClient.invalidateQueries({
          queryKey: trpc.team.listMembers.queryKey(),
        })
      },
      onError: (err) => {
        toast.error(err.message || "ডিলিট করতে ব্যর্থ হয়েছে")
      },
    })
  )

  const revokeInvitationMutation = useMutation(
    trpc.team.revokeInvitation.mutationOptions({
      onSuccess: () => {
        toast.success("আমন্ত্রণপত্র সফলভাবে বাতিল করা হয়েছে")
        queryClient.invalidateQueries({
          queryKey: trpc.team.listInvitations.queryKey(),
        })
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
        queryClient.invalidateQueries({
          queryKey: trpc.team.listInvitations.queryKey(),
        })
      },
      onError: (err) => {
        toast.error(err.message || "পুনঃপ্রেরণ করতে ব্যর্থ হয়েছে")
      },
    })
  )

  const handleRemoveMember = (member: TeamMemberItem) => {
    if (
      confirm(
        `আপনি কি নিশ্চিত যে "${member.user.name || member.user.email}"-কে এই প্রতিষ্ঠান থেকে ডিলিট করতে চান?`
      )
    ) {
      removeMemberMutation.mutate({ memberId: member.id })
    }
  }

  const handleRevokeInvitation = (inv: TeamInvitationItem) => {
    if (confirm(`"${inv.email}"-এর আমন্ত্রণপত্রটি বাতিল করতে চান?`)) {
      revokeInvitationMutation.mutate({ invitationId: inv.id })
    }
  }

  const totalMembers = members.length
  const adminCount = useMemo(
    () =>
      members.filter((m) => m.role === "ADMIN" || m.role === "OWNER").length,
    [members]
  )
  const teacherCount = useMemo(
    () => members.filter((m) => m.role === "TEACHER").length,
    [members]
  )
  const operatorCount = useMemo(
    () => members.filter((m) => m.role === "OPERATOR").length,
    [members]
  )
  const pendingCount = invitations.length

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return members.filter((m) => {
      if (q) {
        const matchesSearch =
          (m.user.name || "").toLowerCase().includes(q) ||
          (m.user.email || "").toLowerCase().includes(q) ||
          (m.user.phoneNumber || "").includes(q)
        if (!matchesSearch) return false
      }

      if (activeTab === "ADMIN") return m.role === "ADMIN" || m.role === "OWNER"
      if (activeTab === "TEACHER") return m.role === "TEACHER"
      if (activeTab === "OPERATOR") return m.role === "OPERATOR"
      return true
    })
  }, [members, searchQuery, activeTab])

  const sharedProps = {
    members: filteredMembers,
    invitations,
    totalMembers,
    adminCount,
    teacherCount,
    operatorCount,
    pendingCount,
    activeTab,
    onTabChange: setActiveTab,
    searchQuery,
    onSearchChange: setSearchQuery,
    canManageMembers,
    isOwner,
    isMembersLoading,
    isInvitationsLoading,
    onEditRole: (member: TeamMemberItem) => setMemberToEdit(member),
    onRemoveMember: handleRemoveMember,
    onResendInvitation: (invitationId: string) =>
      resendInvitationMutation.mutate({ invitationId }),
    onRevokeInvitation: handleRevokeInvitation,
    isResendPending: resendInvitationMutation.isPending,
    isRevokePending: revokeInvitationMutation.isPending,
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <DesktopTeamView {...sharedProps} />
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileTeamView {...sharedProps} />
      </div>

      {/* Change Role Dialog */}
      <ChangeRoleDialog
        member={memberToEdit}
        open={!!memberToEdit}
        onOpenChange={(open) => !open && setMemberToEdit(null)}
      />
    </>
  )
}
