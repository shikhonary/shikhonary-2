"use client"

import React, { useState, useEffect } from "react"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import {
  Shield,
  GraduationCap,
  Printer,
  CheckCircle2,
  Loader2,
  AlertTriangle,
} from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { trpc } from "@/trpc/client"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

type ChangeableRole = "ADMIN" | "TEACHER" | "OPERATOR"

interface ChangeRoleDialogProps {
  member: {
    id: string
    role: string
    user: {
      name?: string | null
      email?: string | null
    }
  } | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ROLES: {
  id: ChangeableRole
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

export function ChangeRoleDialog({
  member,
  open,
  onOpenChange,
}: ChangeRoleDialogProps) {
  const queryClient = useQueryClient()
  const [selectedRole, setSelectedRole] = useState<ChangeableRole>("TEACHER")

  useEffect(() => {
    if (member && member.role !== "OWNER") {
      setSelectedRole(member.role as ChangeableRole)
    }
  }, [member])

  const updateMutation = useMutation(
    trpc.team.updateRole.mutationOptions({
      onSuccess: () => {
        toast.success("সদস্যের ভূমিকা সফলভাবে পরিবর্তন করা হয়েছে")
        queryClient.invalidateQueries({
          queryKey: trpc.team.listMembers.queryKey(),
        })
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(err.message || "ভূমিকা পরিবর্তন করতে সমস্যা হয়েছে")
      },
    })
  )

  if (!member) return null

  const handleConfirm = () => {
    updateMutation.mutate({
      memberId: member.id,
      role: selectedRole,
    })
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      tone="primary"
      icon={<Shield className="size-4.5" />}
      title="সদস্যের ভূমিকা পরিবর্তন"
      description={`${member.user.name || "ব্যবহারকারী"} (${member.user.email || ""})`}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={updateMutation.isPending}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={updateMutation.isPending || selectedRole === member.role}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>পরিবর্তন হচ্ছে...</span>
              </>
            ) : (
              <span>ভূমিকা নিশ্চিত করুন</span>
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="rounded-xl border border-border/70 divide-y divide-border/60 overflow-hidden">
          {ROLES.map((opt) => {
            const Icon = opt.icon
            const isSelected = selectedRole === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedRole(opt.id)}
                className={cn(
                  "w-full px-3.5 py-3 text-left transition-colors cursor-pointer flex items-start gap-3",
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
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span>
            ভূমিকা পরিবর্তনের পর ব্যবহারকারী পরবর্তী রিফ্রেশে নতুন পারমিশন
            পাবেন।
          </span>
        </div>
      </div>
    </ModalShell>
  )
}
