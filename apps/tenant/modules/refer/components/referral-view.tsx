"use client"

import React, { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { SocialShareModal } from "./social-share-modal"
import { DesktopReferralView } from "./desktop-referral-view"
import { MobileReferralView } from "./mobile-referral-view"
import type {
  ReferralFilter,
  ReferralHistoryItem,
  ReferralStatsData,
} from "./referral-helpers"

export function ReferralView() {
  const queryClient = useQueryClient()
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState<ReferralFilter>("ALL")

  // Direct peer invite form state
  const [institutionName, setInstitutionName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")

  // Fetch tenant referral code & link
  const { data: codeData, isLoading: isCodeLoading } = useQuery(
    trpc.referral.getMyCode.queryOptions()
  )

  // Fetch referral statistics
  const { data: statsData, isLoading: isStatsLoading } = useQuery(
    trpc.referral.getStats.queryOptions({})
  )

  // Fetch referral conversion history
  const { data: historyData, isLoading: isHistoryLoading } = useQuery(
    trpc.referral.getHistory.queryOptions({
      status: activeFilter === "ALL" ? undefined : activeFilter,
      limit: 20,
    })
  )

  const baseDomain =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_TENANT_URL ||
    (typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://localhost:3001")

  const referralCode = codeData?.code || "SHIK-SCHOOL"
  const effectiveReferralLink = codeData?.code
    ? `${baseDomain.replace(/\/$/, "")}/join?ref=${codeData.code}`
    : codeData?.referralLink || `${baseDomain.replace(/\/$/, "")}/join?ref=...`

  const inviteMutation = useMutation(
    trpc.referral.invitePeer.mutationOptions({
      onSuccess: () => {
        toast.success(
          "সহকর্মী প্রতিষ্ঠানের কাছে রেফারেল আমন্ত্রণ সফলভাবে পাঠানো হয়েছে!"
        )
        setInstitutionName("")
        setEmail("")
        setPhone("")
        queryClient.invalidateQueries(trpc.referral.getHistory.pathFilter())
        queryClient.invalidateQueries(trpc.referral.getStats.pathFilter())
      },
      onError: (err: any) => {
        toast.error(err?.message || "আমন্ত্রণ পাঠাতে ব্যর্থ হয়েছে।")
      },
    })
  )

  const handleCopyCode = () => {
    if (!codeData?.code) return
    navigator.clipboard.writeText(codeData.code)
    setCopiedCode(true)
    toast.success("রেফারেল কোড ক্লিপবোর্ডে কপি করা হয়েছে!")
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const handleCopyLink = () => {
    if (!effectiveReferralLink) return
    navigator.clipboard.writeText(effectiveReferralLink)
    setCopiedLink(true)
    toast.success("রেফারেল লিংক ক্লিপবোর্ডে কপি করা হয়েছে!")
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!institutionName.trim() || !email.trim()) {
      toast.error("প্রতিষ্ঠানের নাম ও ইমেইল ঠিকানা প্রদান করুন।")
      return
    }
    inviteMutation.mutate({
      institutionName: institutionName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
    })
  }

  const historyItems = (historyData?.items as ReferralHistoryItem[]) ?? []
  const stats = statsData as ReferralStatsData | undefined

  const sharedProps = {
    referralCode,
    referralLink: effectiveReferralLink,
    stats,
    historyItems,
    activeFilter,
    onFilterChange: setActiveFilter,
    isCodeLoading,
    isStatsLoading,
    isHistoryLoading,
    copiedCode,
    copiedLink,
    onCopyCode: handleCopyCode,
    onCopyLink: handleCopyLink,
    onOpenShareModal: () => setIsShareModalOpen(true),
    institutionName,
    email,
    phone,
    onInstitutionNameChange: setInstitutionName,
    onEmailChange: setEmail,
    onPhoneChange: setPhone,
    onInviteSubmit: handleInviteSubmit,
    isInvitePending: inviteMutation.isPending,
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <DesktopReferralView {...sharedProps} />
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileReferralView {...sharedProps} />
      </div>

      {/* Social Share Modal */}
      <SocialShareModal
        open={isShareModalOpen}
        onOpenChange={setIsShareModalOpen}
        referralCode={referralCode}
        referralLink={effectiveReferralLink}
        institutionName={codeData?.tenant?.nameBn || codeData?.tenant?.name}
      />
    </>
  )
}
