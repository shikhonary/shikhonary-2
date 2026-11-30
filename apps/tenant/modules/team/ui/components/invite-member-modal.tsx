"use client"

import React, { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  UserPlus,
  Mail,
  User,
  Shield,
  GraduationCap,
  Printer,
  CheckCircle2,
  Loader2,
  Sparkles,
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
      "ব্র্যান্ডিং, ওএমআর ও ওয়ান-স্টপ নিয়ন্ত্রণ",
    ],
  },
  {
    id: "OPERATOR",
    title: "কম্পিউটার অপারেটর (Operator)",
    subtitle: "ফাইনাল প্রশ্নপত্র প্রিন্ট ও ওএমআর স্ক্যানিং সহায়তা",
    icon: Printer,
    colorClass: "text-blue-600 dark:text-blue-400",
    borderClass: "border-blue-500/30",
    bgClass: "bg-blue-50/60 dark:bg-blue-950/20",
    capabilities: [
      "ফাইনাল প্রশ্নপত্র প্রিন্ট (DOCX/PDF)",
      "ওএমআর ভেরিফিকেশন ও রেজাল্ট আপলোড",
      "প্রশ্নপত্র এডিট বা পরিবর্তন ব্লক",
    ],
  },
]

export function InviteMemberModal({ open, onOpenChange }: InviteMemberModalProps) {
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl rounded-3xl p-6 font-solaiman max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border/50 text-left">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <UserPlus className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-foreground">
                নতুন শিক্ষক বা টিম মেম্বার যুক্ত করুন
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                প্রতিষ্ঠানের নির্দিষ্ট ভূমিকা ও দায়িত্ব নির্ধারণ করে অফিসিয়াল আমন্ত্রণ লিংক পাঠান
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Email & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                <span>শিক্ষকের ইমেইল ঠিকানা <span className="text-destructive">*</span></span>
              </Label>
              <Input
                type="email"
                placeholder="teacher@school.edu.bd"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={inviteMutation.isPending}
                className="h-10 rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-body"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <User className="size-3.5 text-muted-foreground" />
                <span>শিক্ষকের পুরো নাম (ঐচ্ছিক)</span>
              </Label>
              <Input
                placeholder="যেমন: ড. মাহফুজুর রহমান"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={inviteMutation.isPending}
                className="h-10 rounded-xl bg-muted/30 border-border text-xs sm:text-sm font-body"
              />
            </div>
          </div>

          {/* Role Selection Cards */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Shield className="size-3.5 text-muted-foreground" />
              <span>ভূমিকা ও এক্সেস স্তর নির্বাচন করুন (Role) <span className="text-destructive">*</span></span>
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
                      "p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative select-none",
                      isSelected
                        ? `${opt.bgClass} ${opt.borderClass} ring-2 ring-primary/30 shadow-xs`
                        : "bg-card border-border/70 hover:bg-muted/40"
                    )}
                  >
                    <div
                      className={cn(
                        "size-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                        isSelected
                          ? "bg-white dark:bg-card border-primary/30"
                          : "bg-muted/50 border-border/50 text-muted-foreground"
                      )}
                    >
                      <Icon className={cn("size-4.5", opt.colorClass)} />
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

                      {/* Capabilities pill tags */}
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

          {/* Optional Message */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-muted-foreground">
              ব্যক্তিগত বার্তা বা নির্দেশনা (ঐচ্ছিক)
            </Label>
            <Input
              placeholder="আমাদের স্কুলের প্রশ্নপত্র প্রণয়ন টিমে আপনাকে স্বাগতম..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={inviteMutation.isPending}
              className="h-10 rounded-xl bg-muted/30 border-border text-xs font-body"
            />
          </div>

          <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-3 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={inviteMutation.isPending}
              className="h-10.5 px-4 rounded-xl font-bold text-xs cursor-pointer"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={inviteMutation.isPending}
              className="h-10.5 px-5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              {inviteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>আমন্ত্রণ পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  <span>আমন্ত্রণপত্র প্রেরণ করুন</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
