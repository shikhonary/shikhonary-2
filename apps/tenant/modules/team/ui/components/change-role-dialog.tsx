"use client"

import React, { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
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
  colorClass: string
  borderClass: string
  bgClass: string
}[] = [
  {
    id: "TEACHER",
    title: "বিষয়ভিত্তিক শিক্ষক (Teacher)",
    subtitle: "প্রশ্নপত্র তৈরি, প্রশ্নব্যাংক অ্যাক্সেস ও নিজস্ব কনটেন্ট সংরক্ষণ",
    icon: GraduationCap,
    colorClass: "text-emerald-600 dark:text-emerald-400",
    borderClass: "border-emerald-500/30",
    bgClass: "bg-emerald-50/60 dark:bg-emerald-950/20",
  },
  {
    id: "ADMIN",
    title: "অ্যাকাডেমিক কোঅর্ডিনেটর (Admin)",
    subtitle: "প্রতিষ্ঠানের সব পরীক্ষা পরিচালনা, শিক্ষক ইনভাইট ও ফলাফল তদারকি",
    icon: Shield,
    colorClass: "text-indigo-600 dark:text-indigo-400",
    borderClass: "border-indigo-500/30",
    bgClass: "bg-indigo-50/60 dark:bg-indigo-950/20",
  },
  {
    id: "OPERATOR",
    title: "কম্পিউটার অপারেটর (Operator)",
    subtitle: "ফাইনাল প্রশ্নপত্র প্রিন্ট ও ওএমআর স্ক্যানিং সহায়তা",
    icon: Printer,
    colorClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/30",
    bgClass: "bg-blue-50/60 dark:bg-blue-950/20",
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-3xl p-6 font-solaiman">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border/50 text-left">
          <DialogTitle className="text-lg font-bold text-foreground">
            সদস্যের ভূমিকা পরিবর্তন করুন
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            <span className="font-bold text-foreground">{member.user.name || "ব্যবহারকারী"}</span>{" "}
            ({member.user.email})-এর নতুন রোল নির্বাচন করুন
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-3">
          <div className="space-y-2">
            {ROLES.map((opt) => {
              const Icon = opt.icon
              const isSelected = selectedRole === opt.id

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedRole(opt.id)}
                  className={cn(
                    "w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative select-none",
                    isSelected
                      ? `${opt.bgClass} ${opt.borderClass} ring-2 ring-primary/30 shadow-xs`
                      : "bg-card border-border/70 hover:bg-muted/40"
                  )}
                >
                  <div
                    className={cn(
                      "size-8.5 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                      isSelected
                        ? "bg-white dark:bg-card border-primary/30"
                        : "bg-muted/50 border-border/50 text-muted-foreground"
                    )}
                  >
                    <Icon className={cn("size-4", opt.colorClass)} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-foreground">
                        {opt.title}
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="size-4 text-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            <span>
              ভূমিকা পরিবর্তনের সাথে সাথে ব্যবহারকারী পরবর্তী রিফ্রেশে নতুন রোলের পারমিশন পাবেন।
            </span>
          </div>
        </div>

        <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-2 border-t border-border/50">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={updateMutation.isPending}
            className="h-10 px-4 rounded-xl font-bold text-xs cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={updateMutation.isPending || selectedRole === member.role}
            className="h-10 px-4.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>পরিবর্তন হচ্ছে...</span>
              </>
            ) : (
              <span>ভূমিকা নিশ্চিত করুন</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
