"use client"

import React, { useState } from "react"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  UserPlus,
  Shield,
  GraduationCap,
  Printer,
  CheckCircle2,
  Loader2,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { trpc } from "@/trpc/client"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

interface InviteMemberModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type SelectableRole = "ADMIN" | "TEACHER" | "OPERATOR"

const ROLE_OPTIONS: {
  id: SelectableRole
  title: string
  subtitle: string
  icon: React.ElementType
}[] = [
  {
    id: "TEACHER",
    title: "বিষয়ভিত্তিক শিক্ষক",
    subtitle: "প্রশ্নপত্র তৈরি, প্রশ্নব্যাংক অ্যাক্সেস ও নিজস্ব কনটেন্ট সংরক্ষণ",
    icon: GraduationCap,
  },
  {
    id: "ADMIN",
    title: "অ্যাকাডেমিক কোঅর্ডিনেটর",
    subtitle: "সব পরীক্ষা পরিচালনা, শিক্ষক আমন্ত্রণ ও ফলাফল তদারকি",
    icon: Shield,
  },
  {
    id: "OPERATOR",
    title: "কম্পিউটার অপারেটর",
    subtitle: "ফাইনাল প্রশ্নপত্র প্রিন্ট ও OMR স্ক্যানিং সহায়তা",
    icon: Printer,
  },
]

export function InviteMemberModal({
  open,
  onOpenChange,
}: InviteMemberModalProps) {
  const queryClient = useQueryClient()
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [selectedRole, setSelectedRole] = useState<SelectableRole>("TEACHER")
  const [message, setMessage] = useState("")

  const inviteMutation = useMutation(
    trpc.team.invite.mutationOptions({
      onSuccess: () => {
        toast.success("আমন্ত্রণপত্র সফলভাবে পাঠানো হয়েছে!")
        queryClient.invalidateQueries({
          queryKey: trpc.team.listInvitations.queryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: trpc.team.listMembers.queryKey(),
        })
        setEmail("")
        setName("")
        setMessage("")
        setSelectedRole("TEACHER")
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(err.message || "আমন্ত্রণপত্র পাঠাতে সমস্যা হয়েছে")
      },
    })
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error("অনুগ্রহ করে ইমেইল ঠিকানা প্রদান করুন")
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
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      tone="primary"
      icon={<UserPlus className="size-4.5" />}
      title="নতুন সদস্যকে আমন্ত্রণ জানান"
      description="শিক্ষক বা স্টাফের ইমেইল ও ভূমিকা নির্ধারণ করে আমন্ত্রণপত্র পাঠান"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={inviteMutation.isPending}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="submit"
            form="invite-member-form"
            disabled={inviteMutation.isPending || !email.trim()}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {inviteMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>পাঠানো হচ্ছে...</span>
              </>
            ) : (
              <>
                <UserPlus className="size-3.5 mr-1.5" />
                <span>আমন্ত্রণ পাঠান</span>
              </>
            )}
          </Button>
        </>
      }
    >
      <form
        id="invite-member-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              ইমেইল ঠিকানা <span className="text-destructive">*</span>
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@school.edu.bd"
              disabled={inviteMutation.isPending}
              required
              className="h-10 rounded-xl bg-background border-border/70 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">
              সদস্যের নাম (ঐচ্ছিক)
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: মো. কামরুল হাসান"
              disabled={inviteMutation.isPending}
              className="h-10 rounded-xl bg-background border-border/70 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            ভূমিকা নির্বাচন করুন
          </Label>
          <div className="rounded-xl border border-border/70 divide-y divide-border/60 overflow-hidden">
            {ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const isSelected = selectedRole === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedRole(opt.id)}
                  className={cn(
                    "w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-start gap-2.5",
                    isSelected
                      ? "bg-primary/10"
                      : "bg-background hover:bg-muted/30"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0 mt-0.5",
                      isSelected ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        {opt.title}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="size-4 text-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">
            সংক্ষিপ্ত বার্তা (ঐচ্ছিক)
          </Label>
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="আমাদের প্রতিষ্ঠানের প্রশ্নপত্র টিমে স্বাগতম..."
            disabled={inviteMutation.isPending}
            className="h-10 rounded-xl bg-background border-border/70 text-xs"
          />
        </div>
      </form>
    </ModalShell>
  )
}
