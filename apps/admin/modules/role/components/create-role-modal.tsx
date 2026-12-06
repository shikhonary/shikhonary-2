"use client"

import { useEffect, useState } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { normalizeRoleCode } from "@workspace/utils"
import { toast } from "@workspace/ui/components/sonner"
import { Switch } from "@workspace/ui/components/switch"
import { useCreateRole } from "../services/use-role"
import { useCreateRoleModalStore } from "../store/use-create-role-modal-store"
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

const createRoleSchema = z.object({
  name: z.string().min(1, "Role name is required"),
  code: z.string().min(2, "Role code must be at least 2 characters").optional().or(z.literal("")),
  description: z.string().max(500, "Description cannot exceed 500 characters").optional().or(z.literal("")),
  isAdminAccess: z.boolean(),
})

type CreateRoleFormData = z.infer<typeof createRoleSchema>

export function CreateRoleModal() {
  const { isOpen, closeModal } = useCreateRoleModalStore()
  const createMutation = useCreateRole()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [codeEditedManually, setCodeEditedManually] = useState(false)

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateRoleFormData>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      isAdminAccess: true,
    },
  })

  const watchedName = watch("name")

  useEffect(() => {
    if (!codeEditedManually) {
      setValue("code", normalizeRoleCode(watchedName || ""))
    }
  }, [watchedName, codeEditedManually, setValue])

  const isSubmitting = createMutation.isPending || isFormSubmitting

  const onSubmit = async (data: CreateRoleFormData) => {
    setErrorMessage(null)

    try {
      await createMutation.mutateAsync({
        name: data.name.trim(),
        code: data.code?.trim() ? normalizeRoleCode(data.code) : undefined,
        description: data.description?.trim() || undefined,
        isAdminAccess: data.isAdminAccess,
      })

      toast.success("Role created successfully.")
      setCodeEditedManually(false)
      reset()
      closeModal()
    } catch (err: any) {
      const msg = err.message || "Failed to create role"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setCodeEditedManually(false)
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
        className="overflow-hidden rounded-2xl border border-outline-variant/40 bg-white p-5 sm:p-6 shadow-xl text-left gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle className="font-headline-md text-lg font-bold tracking-tight text-on-surface normal-case">
              Create New Role
            </DialogTitle>
            <p className="text-xs text-outline mt-0.5">
              Define a new system role and configure its admin portal access
            </p>
          </div>
        </div>

        <DialogHeader className="pt-1">
          <DialogDescription className="font-body-md text-sm leading-relaxed text-on-surface-variant">
            After creating the role, click <strong>Permissions</strong> in the roles table to customize module access.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="flex items-center gap-3 rounded-xl border border-error/30 bg-error-container/20 p-3 text-error">
            <span className="material-symbols-outlined text-lg">error</span>
            <span className="font-body-md text-xs font-medium">{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="block font-label-sm text-xs font-medium uppercase tracking-wider text-on-surface-variant">
                Role Name
              </Label>
              <Input
                type="text"
                disabled={isSubmitting}
                placeholder="e.g. Content Moderator"
                {...register("name")}
                className="w-full rounded-lg border border-outline-variant py-2.5 px-4 font-body-md text-sm text-on-surface bg-white h-10"
              />
              {errors.name && <p className="text-xs text-error">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label className="block font-label-sm text-xs font-medium uppercase tracking-wider text-on-surface-variant">
                Role Code
              </Label>
              <Input
                type="text"
                disabled={isSubmitting}
                placeholder="e.g. CONTENT_MODERATOR"
                {...register("code", {
                  onChange: () => setCodeEditedManually(true),
                })}
                className="w-full rounded-lg border border-outline-variant py-2.5 px-4 font-mono text-xs text-on-surface bg-white h-10 uppercase"
              />
              {errors.code && <p className="text-xs text-error">{errors.code.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="block font-label-sm text-xs font-medium uppercase tracking-wider text-on-surface-variant">
              Description
            </Label>
            <Textarea
              disabled={isSubmitting}
              placeholder="Explain what access privileges users with this role possess..."
              {...register("description")}
              rows={3}
              className="w-full rounded-lg border border-outline-variant py-2 px-3 font-body-md text-sm text-on-surface bg-white min-h-[80px]"
            />
            {errors.description && (
              <p className="text-xs text-error">{errors.description.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-outline-variant/50 bg-surface-container-low p-3.5">
            <div className="pr-4">
              <p className="text-sm font-semibold text-on-surface">Admin Panel Access</p>
              <p className="text-xs text-on-surface-variant">
                Allow users with this role to sign into the Admin portal
              </p>
            </div>
            <Controller
              name="isAdminAccess"
              control={control}
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isSubmitting}
                />
              )}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-4 border-t border-outline-variant/30">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleOpenChange(false)}
              className="w-full sm:w-auto rounded-lg border border-outline-variant px-5 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high cursor-pointer h-10"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-bold text-white hover:bg-primary/90 cursor-pointer h-10 disabled:opacity-50 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Role</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
