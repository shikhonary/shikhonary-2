"use client"

import { useState, useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { normalizeRoleCode } from "@workspace/utils"
import { toast } from "@workspace/ui/components/sonner"
import { Switch } from "@workspace/ui/components/switch"
import { useRoleById, useUpdateRole } from "../services/use-role"
import { useEditRoleModalStore } from "../store/use-edit-role-modal-store"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Shield, Loader2, Save } from "lucide-react"

const updateRoleSchema = z.object({
  name: z.string().min(1, "রোলের নাম আবশ্যক"),
  code: z.string().min(2, "রোল কোড আবশ্যক"),
  description: z.string().max(500, "বিবরণ ৫০০ অক্ষরের বেশি হতে পারবে না").optional().or(z.literal("")),
  isAdminAccess: z.boolean(),
})

type UpdateRoleFormData = z.infer<typeof updateRoleSchema>

export function EditRoleModal() {
  const { isOpen, roleId, closeModal } = useEditRoleModalStore()
  const { data: role, isLoading, isError } = useRoleById(roleId ?? "", isOpen && Boolean(roleId))
  const updateMutation = useUpdateRole()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<UpdateRoleFormData>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      isAdminAccess: false,
    },
  })

  useEffect(() => {
    if (role) {
      reset({
        name: role.name,
        code: role.code,
        description: role.description || "",
        isAdminAccess: role.isAdminAccess,
      })
    }
  }, [role, reset])

  const isSubmitting = updateMutation.isPending || isFormSubmitting
  const isSystemRole = Boolean(role?.isSystem)

  const onSubmit = async (data: UpdateRoleFormData) => {
    if (!roleId) return
    setErrorMessage(null)

    try {
      await updateMutation.mutateAsync({
        id: roleId,
        ...(isSystemRole
          ? {}
          : {
              name: data.name.trim(),
              code: normalizeRoleCode(data.code),
              isAdminAccess: data.isAdminAccess,
            }),
        description: data.description?.trim() || undefined,
      })

      toast.success("রোল সফলভাবে আপডেট হয়েছে।")
      closeModal()
    } catch (err: any) {
      const msg = err.message || "রোল আপডেট করতে সমস্যা হয়েছে"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      reset()
      setErrorMessage(null)
      closeModal()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        style={{ minWidth: "320px", maxWidth: "600px", width: "calc(100vw - 2rem)" }}
        className="overflow-hidden rounded-2xl border border-border/80 bg-white p-5 sm:p-6 shadow-xl text-left gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle className="font-headline text-lg font-bold tracking-tight text-foreground normal-case">
              রোল সম্পাদনা: {role?.name || "লোড হচ্ছে..."}
            </DialogTitle>
            <p className="text-xs text-outline mt-0.5">
              রোলের তথ্য ও অ্যাডমিন পোর্টাল অ্যাক্সেস পরিবর্তন করুন
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3  text-sm">রোলের তথ্য লোড হচ্ছে...</span>
          </div>
        ) : isError || !role ? (
          <div className="p-8 text-center text-destructive">
            <span className="material-symbols-outlined text-4xl">error</span>
            <p className="mt-2  font-medium">রোলের তথ্য লোড করা সম্ভব হয়নি।</p>
            <div className="mt-6">
              <Button type="button" onClick={() => handleOpenChange(false)}>
                বন্ধ করুন
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader className="pt-1">
              <DialogDescription className=" text-sm leading-relaxed text-muted-foreground">
                {isSystemRole
                  ? "সিস্টেম রোলের নাম, কোড এবং অ্যাক্সেস সংরক্ষিত। আপনি শুধুমাত্র বিবরণ আপডেট করতে পারবেন।"
                  : "নিচে রোলের তথ্য পরিবর্তন করুন। পরিবর্তনগুলো তাৎক্ষণিকভাবে সকল অ্যাক্সেস স্তরে কার্যকর হবে।"}
              </DialogDescription>
            </DialogHeader>

            {errorMessage && (
              <div className="flex items-center gap-3 rounded-xl border border-error/30 bg-error-container/20 p-3 text-destructive">
                <span className="material-symbols-outlined text-lg">error</span>
                <span className=" text-xs font-medium">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    রোলের নাম
                  </Label>
                  <Input
                    type="text"
                    disabled={isSubmitting || isSystemRole}
                    placeholder="যেমন: মডারেটর"
                    {...register("name")}
                    className="w-full rounded-lg border border-border/80 py-2.5 px-4  text-sm text-foreground bg-white h-10"
                  />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    রোল কোড
                  </Label>
                  <Input
                    type="text"
                    disabled={isSubmitting || isSystemRole}
                    placeholder="যেমন: MODERATOR"
                    {...register("code")}
                    className="w-full rounded-lg border border-border/80 py-2.5 px-4 font-mono text-xs text-foreground bg-white h-10 uppercase"
                  />
                  {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  বিবরণ
                </Label>
                <Textarea
                  disabled={isSubmitting}
                  placeholder="এই রোলের ব্যবহারকারীরা কী কী সুবিধা পাবেন তা লিখুন..."
                  {...register("description")}
                  rows={3}
                  className="w-full rounded-lg border border-border/80 py-2 px-3  text-sm text-foreground bg-white min-h-[80px]"
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/80/50 bg-muted/40 p-3.5">
                <div className="pr-4">
                  <p className="text-sm font-semibold text-foreground">অ্যাডমিন প্যানেল অ্যাক্সেস</p>
                  <p className="text-xs text-muted-foreground">
                    এই রোলের ব্যবহারকারীদের অ্যাডমিন পোর্টালে সাইন ইন করার অনুমতি দিন
                  </p>
                </div>
                <Controller
                  name="isAdminAccess"
                  control={control}
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isSubmitting || isSystemRole}
                    />
                  )}
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-4 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => handleOpenChange(false)}
                  className="w-full sm:w-auto rounded-lg border border-border/80 px-5 py-2 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer h-10"
                >
                  বাতিল
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-bold text-white hover:bg-primary/90 cursor-pointer h-10 disabled:opacity-50 shadow-sm"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>আপডেট হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>রোল আপডেট করুন</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
