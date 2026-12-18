"use client"

import * as React from "react"
import { BookOpen, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  QUESTION_SOURCE_OPTIONS,
  DEFAULT_SOURCE,
  toBengaliDigits,
} from "@workspace/utils"

export interface ChangeSourceDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (source: string) => Promise<void> | void
  selectedCount: number
  isLoading?: boolean
  entityLabel?: string
  defaultSource?: string
}

export function ChangeSourceDialog({
  isOpen,
  onClose,
  onConfirm,
  selectedCount,
  isLoading = false,
  entityLabel = "MCQ প্রশ্ন",
  defaultSource = DEFAULT_SOURCE,
}: ChangeSourceDialogProps) {
  const [selectedSource, setSelectedSource] = React.useState<string>(defaultSource)

  React.useEffect(() => {
    if (isOpen) {
      setSelectedSource(defaultSource)
    }
  }, [isOpen, defaultSource])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSource.trim() || isLoading) return
    await onConfirm(selectedSource.trim())
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isLoading && onClose()}>
      <DialogContent
        showCloseButton={!isLoading}
        style={{ minWidth: "320px", maxWidth: "460px", width: "calc(100vw - 2rem)" }}
        className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-5 sm:p-6 shadow-xl text-left gap-4"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Icon & Title */}
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary shrink-0 border border-indigo-100 dark:border-primary/20">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-headline-md text-lg font-bold tracking-tight text-foreground font-headline">
                প্রশ্নের উৎস পরিবর্তন করুন
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5 font-body">
                নির্বাচিত {toBengaliDigits(selectedCount)}টি {entityLabel}-এর উৎস একসাথে আপডেট হবে
              </p>
            </div>
          </div>

          <DialogHeader className="sr-only">
            <DialogDescription>
              নির্বাচিত প্রশ্নগুলোর উৎস পরিবর্তন করার ডায়ালগ।
            </DialogDescription>
          </DialogHeader>

          {/* Source Select */}
          <div className="space-y-2 pt-1">
            <Label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              নতুন উৎস নির্বাচন করুন (Source) <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={selectedSource}
              onValueChange={setSelectedSource}
              disabled={isLoading}
            >
              <SelectTrigger className="w-full h-11 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.03] text-sm font-medium">
                <SelectValue placeholder="উৎস নির্বাচন করুন..." />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {QUESTION_SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-xl border-slate-200 dark:border-white/[0.08] px-4 py-2 text-xs font-semibold cursor-pointer h-10 hover:bg-slate-100 dark:hover:bg-white/[0.04]"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !selectedSource.trim()}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer gap-2 h-10"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>আপডেট হচ্ছে...</span>
                </>
              ) : (
                <span>উৎস পরিবর্তন করুন</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
