"use client"

import { useState, useEffect } from "react"
import { toast } from "@workspace/ui/components/sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { DatePicker } from "@workspace/ui/components/date-picker"
import { Calendar, Tag, CheckSquare, Loader2, Save } from "lucide-react"

import { useFiscalYearById, useUpdateFiscalYear } from "../services/use-fiscal-year"
import { useEditFiscalYearModalStore } from "../store/use-edit-fiscal-year-modal-store"

export function EditFiscalYearModal() {
  const { isOpen, yearId, closeModal } = useEditFiscalYearModalStore()
  const { data: year, isLoading, isError } = useFiscalYearById(yearId ?? "", isOpen && Boolean(yearId))
  const updateMutation = useUpdateFiscalYear()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Form State
  const [yearInput, setYearInput] = useState("")
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)
  const [isCurrent, setIsCurrent] = useState(false)

  useEffect(() => {
    if (year) {
      setYearInput(year.year)
      setStartDate(year.startDate ? new Date(year.startDate) : undefined)
      setEndDate(year.endDate ? new Date(year.endDate) : undefined)
      setIsCurrent(year.isCurrent)
    }
  }, [year])

  const isSubmitting = updateMutation.isPending

  const resetForm = () => {
    setYearInput("")
    setStartDate(undefined)
    setEndDate(undefined)
    setIsCurrent(false)
    setErrorMessage(null)
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm()
      closeModal()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!yearId) return
    setErrorMessage(null)

    if (!startDate || !endDate || !yearInput.trim()) {
      setErrorMessage("অনুগ্রহ করে সকল আবশ্যক তথ্য পূরণ করুন।")
      return
    }

    try {
      await updateMutation.mutateAsync({
        id: yearId,
        year: yearInput,
        startDate,
        endDate,
        isCurrent,
      })

      toast.success("অর্থবছর সফলভাবে আপডেট হয়েছে।")
      closeModal()
    } catch (err: any) {
      const msg = err.message || "অর্থবছর আপডেট করতে সমস্যা হয়েছে"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        style={{ minWidth: "320px", maxWidth: "500px", width: "calc(100vw - 2rem)" }}
        className="overflow-hidden rounded-2xl border border-border/80 bg-white p-0 shadow-xl text-left gap-0"
      >
        <CardHeader className="border-b border-border/80 bg-muted/30 p-6 flex flex-row items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="font-headline text-xl font-extrabold text-foreground normal-case tracking-normal">
              অর্থবছর সম্পাদনা
            </CardTitle>
            <p className="text-xs  text-muted-foreground mt-0.5">
              অর্থবছরের নাম, সময়কাল এবং সক্রিয় অবস্থা পরিবর্তন করুন।
            </p>
          </div>
        </CardHeader>

        <CardContent className="p-6 max-h-[calc(100vh-12rem)] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-3  text-sm">অর্থবছরের তথ্য লোড হচ্ছে...</span>
            </div>
          ) : isError ? (
            <div className="p-8 text-center text-destructive">
              <p className=" font-medium">অর্থবছরের তথ্য লোড করা সম্ভব হয়নি।</p>
              <Button className="mt-4" onClick={() => handleOpenChange(false)}>বন্ধ করুন</Button>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="flex items-center gap-3 rounded-xl border border-error/30 bg-error-container/20 p-3 mb-4 text-destructive">
                  <span className="material-symbols-outlined text-lg">error</span>
                  <span className=" text-xs font-medium">{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Year Label */}
                <div className="space-y-2">
                  <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    অর্থবছরের নাম *
                  </Label>
                  <div className="group relative">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors h-4.5 w-4.5" />
                    <Input
                      value={yearInput}
                      onChange={(e) => setYearInput(e.target.value)}
                      placeholder="যেমন: ২০২৬ বা ২০২৫-২০২৬"
                      disabled={isSubmitting}
                      required
                      className="w-full rounded-lg border border-border/80 py-2.5 pl-10 pr-4  text-sm text-foreground transition-all bg-white focus:border-primary focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-hidden h-auto disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Start Date & End Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      শুরুর তারিখ *
                    </Label>
                    <DatePicker
                      date={startDate}
                      setDate={setStartDate}
                      disabled={isSubmitting}
                      placeholder="শুরুর তারিখ নির্বাচন করুন"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      শেষের তারিখ *
                    </Label>
                    <DatePicker
                      date={endDate}
                      setDate={setEndDate}
                      disabled={isSubmitting}
                      placeholder="শেষের তারিখ নির্বাচন করুন"
                    />
                  </div>
                </div>

                {/* Checkbox */}
                <div className="flex items-center space-x-3 rounded-lg border border-border/80 p-3 bg-muted/40">
                  <input
                    type="checkbox"
                    id="isCurrent"
                    checked={isCurrent}
                    disabled={isSubmitting}
                    onChange={(e) => setIsCurrent(e.target.checked)}
                    className="size-4 rounded border-border/80 text-primary focus:ring-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <div className="grid gap-0.5 leading-none">
                    <label
                      htmlFor="isCurrent"
                      className="text-xs font-bold text-foreground cursor-pointer flex items-center gap-1.5"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-primary" />
                      বর্তমান সক্রিয় অর্থবছর হিসেবে নির্ধারণ করুন
                    </label>
                    <p className="text-[11px] text-muted-foreground">
                      পূর্ববর্তী সক্রিয় অর্থবছরটি স্বয়ংক্রিয়ভাবে আর্কাইভ হয়ে যাবে।
                    </p>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="flex items-center justify-end gap-3 pt-5 border-t border-border/80">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => handleOpenChange(false)}
                    className="rounded-lg border border-border px-6 py-2.5 font-bold text-primary hover:bg-muted/40 transition-all cursor-pointer h-auto text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    বাতিল
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting || !yearInput.trim() || !startDate || !endDate}
                    className="rounded-lg bg-indigo-600 px-8 py-2.5 font-bold text-white shadow-md hover:bg-primary hover:text-white transition-all cursor-pointer h-auto text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>আপডেট হচ্ছে...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Save className="h-4 w-4" />
                        <span>অর্থবছর আপডেট করুন</span>
                      </div>
                    )}
                  </Button>
                </div>
              </form>
            </>
          )}
        </CardContent>
      </DialogContent>
    </Dialog>
  )
}
