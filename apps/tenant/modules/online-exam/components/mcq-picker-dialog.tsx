"use client"

import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { CheckCircle2, ListChecks } from "lucide-react"
import { McqPickerPanel } from "./mcq-picker-panel"

interface McqPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  subjectId?: string
  selectedIds: string[]
  onChangeSelectedIds: (ids: string[]) => void
  marksPerQuestion?: number
}

export function McqPickerDialog({
  open,
  onOpenChange,
  subjectId,
  selectedIds,
  onChangeSelectedIds,
  marksPerQuestion = 1,
}: McqPickerDialogProps) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      tone="primary"
      icon={<ListChecks className="size-4.5" />}
      title="এমসিকিউ প্রশ্ন বাছাই করুন"
      description="অধ্যায় ও ধরন অনুযায়ী ফিল্টার করে পরীক্ষার জন্য প্রয়োজনীয় এমসিকিউ নির্বাচন করুন"
      contentClassName="sm:max-w-4xl"
      bodyClassName="max-h-[70dvh]"
      footer={
        <Button
          type="button"
          onClick={() => onOpenChange(false)}
          className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
        >
          <CheckCircle2 className="size-3.5 mr-1.5" />
          <span>নির্বাচন নিশ্চিত করুন</span>
        </Button>
      }
    >
      <McqPickerPanel
        subjectId={subjectId}
        selectedIds={selectedIds}
        onChangeSelectedIds={onChangeSelectedIds}
        marksPerQuestion={marksPerQuestion}
      />
    </ModalShell>
  )
}
