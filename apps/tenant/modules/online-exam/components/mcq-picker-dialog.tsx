"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col font-solaiman">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <ListChecks className="w-5 h-5 text-indigo-600" />
            এমসিকিউ প্রশ্ন বাছাই করুন
          </DialogTitle>
          <DialogDescription>
            অধ্যায় ও কঠিন্য অনুযায়ী ফিল্টার করে পরীক্ষার জন্য প্রয়োজনীয় এমসিকিউ নির্বাচন করুন।
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1">
          <McqPickerPanel
            subjectId={subjectId}
            selectedIds={selectedIds}
            onChangeSelectedIds={onChangeSelectedIds}
            marksPerQuestion={marksPerQuestion}
          />
        </div>

        <DialogFooter className="pt-3 border-t">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl h-10 px-5"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            নির্বাচন নিশ্চিত করুন
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
