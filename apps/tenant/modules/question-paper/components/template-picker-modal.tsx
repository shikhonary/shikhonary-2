"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@workspace/ui/components/sonner"
import {
  useTemplatesList,
  useCreateFromTemplate,
} from "../services/use-question-paper"
import { useTemplatePickerModalStore } from "../store/use-template-picker-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Bookmark,
  Loader2,
  Sparkles,
  Clock,
  Award,
  Search,
  ArrowRight,
  ArrowLeft,
  Layers,
} from "lucide-react"
import { trpc } from "@/trpc/client"
import { useQuery } from "@tanstack/react-query"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

function formatDurationBn(minutes: number): string {
  if (!minutes) return "০ মিনিট"
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0 && mins > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(mins)} মিনিট`
  }
  if (hours > 0) return `${toBengaliDigits(hours)} ঘণ্টা`
  return `${toBengaliDigits(mins)} মিনিট`
}

export function TemplatePickerModal() {
  const router = useRouter()
  const { isOpen, closeModal } = useTemplatePickerModalStore()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedClassId, setSelectedClassId] = useState<string>("All")
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null)
  const [chosenSubjectId, setChosenSubjectId] = useState<string>("")
  const [instantiatingId, setInstantiatingId] = useState<string | null>(null)

  const { data: templatesData, isLoading } = useTemplatesList({
    classId: selectedClassId === "All" ? undefined : selectedClassId,
    search: searchQuery.trim() || undefined,
  })
  const templates = templatesData?.templates || []

  const { data: classesData } = useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    retry: false,
    refetchOnWindowFocus: false,
  })
  const classes = (classesData?.academicClasses ?? []) as Array<{
    id: string
    nameBn: string
    nameEn: string
  }>

  const targetClassId = selectedTemplate?.classId
  const { data: subjectsData, isLoading: isSubjectsLoading } = useQuery({
    ...trpc.academicSubject.list.queryOptions({
      limit: 100,
      classId: targetClassId || undefined,
    }),
    enabled: Boolean(targetClassId),
    retry: false,
    refetchOnWindowFocus: false,
  })
  const availableSubjects = (subjectsData?.academicSubjects ?? []) as Array<{
    id: string
    nameBn: string
    nameEn: string
  }>

  const createFromTemplateMutation = useCreateFromTemplate()

  const isTemplateGeneric = (template: any) =>
    Boolean(
      template.subjects?.some(
        (s: any) =>
          s.subjectId === "generic" ||
          s.subjectName === "সাধারণ / বিষয় ছাড়া" ||
          s.subjectName?.toLowerCase().includes("generic") ||
          s.subjectName?.includes("সাধারণ")
      ) ||
        template.subjects?.length === 0 ||
        !template.subjects?.[0]?.subjectId
    )

  const executeInstantiation = async (
    templateId: string,
    subjectId?: string,
    subjectName?: string
  ) => {
    setInstantiatingId(templateId)
    try {
      const newPaper = await createFromTemplateMutation.mutateAsync({
        templateId,
        targetSubjectId: subjectId || undefined,
        targetSubjectName: subjectName || undefined,
      })

      toast.success("টেমপ্লেট থেকে সফলভাবে নতুন প্রশ্নপত্র তৈরি হয়েছে!")
      closeModal()
      setSelectedTemplate(null)
      router.push(`/question-papers/${newPaper.id}/builder`)
    } catch (err: any) {
      toast.error(err?.message || "টেমপ্লেট থেকে প্রশ্নপত্র তৈরি করা যায়নি")
    } finally {
      setInstantiatingId(null)
    }
  }

  const handleSelectTemplate = (template: any) => {
    if (isTemplateGeneric(template)) {
      setSelectedTemplate(template)
      setChosenSubjectId("")
    } else {
      executeInstantiation(template.id)
    }
  }

  const handleConfirmGenericSubject = () => {
    if (!selectedTemplate) return
    if (!chosenSubjectId) {
      toast.error("অনুগ্রহ করে একটি বিষয় নির্বাচন করুন")
      return
    }
    const subj = availableSubjects.find((s) => s.id === chosenSubjectId)
    executeInstantiation(
      selectedTemplate.id,
      chosenSubjectId,
      subj?.nameBn || subj?.nameEn
    )
  }

  const handleClose = () => {
    closeModal()
    setSelectedTemplate(null)
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && handleClose()}
      size={selectedTemplate ? "sm" : "lg"}
      tone="primary"
      icon={
        selectedTemplate ? (
          <Sparkles className="size-4.5" />
        ) : (
          <Bookmark className="size-4.5" />
        )
      }
      title={
        selectedTemplate ? "বিষয় নির্বাচন করুন" : "সংরক্ষিত টেমপ্লেটসমূহ"
      }
      description={
        selectedTemplate
          ? `"${selectedTemplate.title}" টেমপ্লেটের জন্য বিষয় নির্ধারণ করুন`
          : "সংরক্ষিত ব্লুপ্রিন্ট টেমপ্লেট থেকে দ্রুত নতুন প্রশ্নপত্র তৈরি করুন"
      }
      bodyClassName={selectedTemplate ? undefined : "p-0"}
      footer={
        selectedTemplate ? (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedTemplate(null)}
              disabled={Boolean(instantiatingId)}
              className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="size-3.5 mr-1.5" />
              <span>পেছনে</span>
            </Button>
            <Button
              type="button"
              onClick={handleConfirmGenericSubject}
              disabled={!chosenSubjectId || Boolean(instantiatingId)}
              className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {instantiatingId ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  <span>তৈরি হচ্ছে...</span>
                </>
              ) : (
                <>
                  <span>প্রশ্নপত্র তৈরি করুন</span>
                  <ArrowRight className="size-3.5 ml-1.5" />
                </>
              )}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বন্ধ করুন
          </Button>
        )
      }
    >
      {selectedTemplate ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              বিষয় ({selectedTemplate.className})
            </Label>
            {isSubjectsLoading ? (
              <div className="h-10 rounded-xl bg-muted/60 animate-pulse flex items-center px-3 text-xs text-muted-foreground">
                বিষয় তালিকা লোড হচ্ছে...
              </div>
            ) : availableSubjects.length === 0 ? (
              <div className="p-3 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                এই শ্রেণির অধীনে কোনো বিষয় পাওয়া যায়নি।
              </div>
            ) : (
              <Select
                value={chosenSubjectId}
                onValueChange={setChosenSubjectId}
              >
                <SelectTrigger className="h-10 rounded-xl bg-background border-border/70 text-xs">
                  <SelectValue placeholder="বিষয় নির্বাচন করুন..." />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {availableSubjects.map((sub) => (
                    <SelectItem key={sub.id} value={sub.id}>
                      {sub.nameBn || sub.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {/* Search & Class Filter Bar */}
          <div className="px-5 py-3 bg-muted/15 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="টেমপ্লেটের নাম খুঁজুন..."
                className="pl-8.5 h-9 rounded-xl bg-background border-border/70 text-xs"
              />
            </div>

            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="w-full sm:w-44 h-9 rounded-xl bg-background border-border/70 text-xs">
                <SelectValue placeholder="সকল শ্রেণি" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="All">সকল শ্রেণি</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.nameBn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Flat Hairline Template Rows */}
          {isLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : templates.length === 0 ? (
            <div className="py-12 px-5 text-center space-y-1.5">
              <Layers className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold text-foreground">
                কোনো টেমপ্লেট পাওয়া যায়নি
              </p>
              <p className="text-xs text-muted-foreground">
                প্রশ্নপত্র বিল্ডার থেকে যেকোনো প্রশ্নপত্র টেমপ্লেট হিসেবে সেভ
                করুন।
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {templates.map((tpl: any) => {
                const isBusy = instantiatingId === tpl.id
                const isGeneric = isTemplateGeneric(tpl)
                return (
                  <div
                    key={tpl.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {tpl.title}
                        </p>
                        {isGeneric && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary">
                            সাধারণ
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-muted-foreground flex-wrap tabular-nums">
                        {tpl.className && <span>{tpl.className}</span>}
                        {tpl.totalMarks ? (
                          <span className="inline-flex items-center gap-1">
                            <Award className="size-3" />
                            {toBengaliDigits(tpl.totalMarks)} নম্বর
                          </span>
                        ) : null}
                        {tpl.timeInMinutes ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatDurationBn(tpl.timeInMinutes)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      disabled={Boolean(instantiatingId)}
                      onClick={() => handleSelectTemplate(tpl)}
                      className="h-8 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <>
                          <span>ব্যবহার করুন</span>
                          <ArrowRight className="size-3.5 ml-1" />
                        </>
                      )}
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  )
}
