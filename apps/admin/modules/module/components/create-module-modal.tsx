"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { normalizeRoleCode } from "@workspace/utils"
import { toast } from "@workspace/ui/components/sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Boxes, Loader2, Save } from "lucide-react"
import { useCreateModule } from "../services/use-module"

const createModuleSchema = z.object({
  key: z.string().min(2, "Module key is required"),
  name: z.string().min(1, "Module name (Bangla) is required"),
  nameEn: z.string().optional().or(z.literal("")),
  group: z.string().min(1, "Group is required"),
  sortOrder: z.coerce.number().int().min(0),
  description: z.string().max(500).optional().or(z.literal("")),
})

type CreateModuleFormValues = z.infer<typeof createModuleSchema>

interface CreateModuleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateModuleModal({ open, onOpenChange }: CreateModuleModalProps) {
  const createMutation = useCreateModule()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateModuleFormValues>({
    resolver: zodResolver(createModuleSchema) as any,
    defaultValues: {
      key: "",
      name: "",
      nameEn: "",
      group: "Administration",
      sortOrder: 60,
      description: "",
    },
  })

  const onSubmit = async (values: CreateModuleFormValues) => {
    setErrorMsg(null)
    try {
      await createMutation.mutateAsync({
        key: normalizeRoleCode(values.key),
        name: values.name.trim(),
        nameEn: values.nameEn?.trim() || undefined,
        group: values.group.trim(),
        sortOrder: values.sortOrder,
        description: values.description?.trim() || undefined,
        isActive: true,
      })
      toast.success("নতুন মডিউল তৈরি হয়েছে।")
      reset()
      onOpenChange(false)
    } catch (err: any) {
      const msg = err?.message || "মডিউল তৈরি করা যায়নি।"
      setErrorMsg(msg)
      toast.error(msg)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-foreground">
              Add System Module
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Register a custom RBAC module in the permission matrix
            </DialogDescription>
          </div>
        </div>

        <DialogHeader />

        {errorMsg && (
          <div className="rounded-xl border border-error/30 bg-error-container/20 p-3 text-xs text-destructive">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">
                Module Key
              </Label>
              <Input
                placeholder="e.g. AUDIT_LOG"
                {...register("key")}
                className="font-mono text-xs uppercase bg-white"
              />
              {errors.key && <p className="text-xs text-destructive">{errors.key.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">
                Group
              </Label>
              <Input
                placeholder="e.g. Administration"
                {...register("group")}
                className="text-sm bg-white"
              />
              {errors.group && <p className="text-xs text-destructive">{errors.group.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">
                Name (Bangla)
              </Label>
              <Input
                placeholder="অডিট লগ"
                {...register("name")}
                className="text-sm bg-white"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-muted-foreground">
                Name (English)
              </Label>
              <Input
                placeholder="Audit Logs"
                {...register("nameEn")}
                className="text-sm bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">
              Sort Order
            </Label>
            <Input
              type="number"
              {...register("sortOrder")}
              className="text-sm bg-white w-32"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">
              Description
            </Label>
            <Textarea
              rows={2}
              placeholder="Module purpose..."
              {...register("description")}
              className="text-sm bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending} className="gap-1.5">
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Create Module</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
