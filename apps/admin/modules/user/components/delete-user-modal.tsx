"use client"

import { toast } from "@workspace/ui/components/sonner"
import { useDeleteUser } from "../services/use-user"
import { useDeleteUserModalStore } from "../store/use-delete-user-modal-store"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { AlertTriangle, Info, Loader2, Trash2 } from "lucide-react"

export function DeleteUserModal() {
  const { isOpen, userId, userName, closeModal } =
    useDeleteUserModalStore()

  const deleteMutation = useDeleteUser()

  const handleConfirmDelete = async () => {
    if (!userId) return

    try {
      await deleteMutation.mutateAsync({ id: userId })
      toast.success(
        `ব্যবহারকারী "${userName || "ব্যবহারকারী"}" সফলভাবে মুছে ফেলা হয়েছে।`
      )
      closeModal()
    } catch (err: any) {
      toast.error(err.message || "ব্যবহারকারী মুছতে সমস্যা হয়েছে")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent
        showCloseButton={false}
        style={{ minWidth: "320px", maxWidth: "480px", width: "calc(100vw - 2rem)" }}
        className="overflow-hidden rounded-2xl border border-border/80 bg-white p-5 sm:p-6 shadow-xl text-left gap-4"
      >
        {/* Warning Header Icon */}
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-red-500/10 text-red-600 shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <DialogTitle className="font-headline text-lg font-bold tracking-tight text-foreground normal-case">
              ব্যবহারকারী মুছতে চান?
            </DialogTitle>
            <p className="text-xs text-outline mt-0.5">
              এই কাজের জন্য নিশ্চিতকরণ প্রয়োজন
            </p>
          </div>
        </div>

        {/* Textual Description */}
        <DialogHeader className="pt-1">
          <DialogDescription className=" text-sm leading-relaxed text-muted-foreground">
            আপনি কি নিশ্চিত যে{" "}
            <span className="font-bold text-foreground">
              &quot;{userName || "নির্বাচিত ব্যবহারকারী"}&quot;
            </span>{" "}
            মুছে ফেলতে চান? সংশ্লিষ্ট সকল সেশন রেকর্ড, অ্যাকাউন্ট লিংক এবং রোল স্থায়ীভাবে মুছে যাবে।
          </DialogDescription>
        </DialogHeader>

        {/* Informational Alert Box */}
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-700">
          <Info className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <p className="leading-snug">
            এই কাজটি আর ফেরানো যাবে না। ব্যবহারকারী লগআউট হয়ে যাবেন এবং সকল অ্যাক্সেস হারাবেন।
          </p>
        </div>

        {/* Actions Footer */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={closeModal}
            className="w-full sm:w-auto rounded-lg border border-border/80 px-5 py-2 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer h-10 normal-case tracking-normal"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={handleConfirmDelete}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer h-10 normal-case tracking-normal disabled:opacity-50"
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>মুছে ফেলা হচ্ছে...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                <span>ব্যবহারকারী মুছুন</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
