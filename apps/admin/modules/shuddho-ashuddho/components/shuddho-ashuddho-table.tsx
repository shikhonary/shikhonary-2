"use client";

import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react";
import Link from "next/link";
import {
  FileQuestion,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Badge } from "@workspace/ui/components/badge";
import { toast } from "@workspace/ui/components/sonner";
import {
  ConfirmDeleteDialog,
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared";
import { cn } from "@workspace/ui/lib/utils";
import { QUESTION_DIFFICULTY } from "@workspace/utils";
import {
  useDeleteShuddhoAshuddho,
  useBulkDeleteShuddhoAshuddho,
  useBulkToggleShuddhoAshuddhoActive,
} from "../services/use-shuddho-ashuddho";

export interface ShuddhoAshuddhoItem {
  id: string;
  sentence: string;
  answer: string | null;
  difficulty: string;
  reference?: string[];
  popularityCount?: number;
  source?: string | null;
  session?: string | null;
  isActive: boolean;
  subject?: {
    id?: string;
    name?: string;
    nameEn?: string;
    nameBn?: string;
  } | null;
  academicChapter?: {
    id?: string;
    name?: string;
    nameEn?: string;
    nameBn?: string;
  } | null;
}

interface ShuddhoAshuddhoTableProps {
  items: ShuddhoAshuddhoItem[];
  isLoading: boolean;
  page?: number;
  limit?: number;
  listQueryString?: string;
}

const DIFFICULTY_STYLES: Record<string, string> = {
  [QUESTION_DIFFICULTY.EASY]:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  [QUESTION_DIFFICULTY.MEDIUM]:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  [QUESTION_DIFFICULTY.HARD]:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
};

export function ShuddhoAshuddhoTable({
  items,
  isLoading,
  page = 1,
  limit = 20,
  listQueryString = "",
}: ShuddhoAshuddhoTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    sentence: string;
  } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null);

  const deleteMutation = useDeleteShuddhoAshuddho();
  const bulkDeleteMutation = useBulkDeleteShuddhoAshuddho()
  const bulkToggleActiveMutation = useBulkToggleShuddhoAshuddhoActive();

  const buildEditHref = (id: string) =>
    listQueryString
      ? `/shuddho-ashuddho/${id}/edit?${listQueryString}`
      : `/shuddho-ashuddho/${id}/edit`;

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((item) => item.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    if (ids.length === 0) return
    await bulkToggleActiveMutation.mutateAsync(
      { ids, isActive },
      {
        onSuccess: (res: any) => {
          toast.success(`${res.updatedCount}টি প্রশ্ন ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
          setSelectedIds([])
        },
        onError: (err: any) => {
          toast.error(err.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে")
        },
      }
    )
  }

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return
    setBulkDeleteTarget(selectedIds)
  }

  const handleConfirmBulkDelete = () => {
    if (!bulkDeleteTarget || bulkDeleteTarget.length === 0) return

    bulkDeleteMutation.mutate(
      { ids: bulkDeleteTarget },
      {
        onSuccess: (res) => {
          toast.success(`${res.deletedCount}টি প্রশ্ন সফলভাবে ডিলিট করা হয়েছে`)
          setSelectedIds([])
          setBulkDeleteTarget(null)
        },
        onError: (err) => {
          toast.error(err.message || "ডিলিট করতে সমস্যা হয়েছে")
        },
      }
    )
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          toast.success("Question deleted successfully");
          setDeleteTarget(null);
        },
        onError: (err) => {
          toast.error(err.message || "Failed to delete question");
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-32 w-full rounded-xl border border-border/50 bg-muted/20 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/10 p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold">No questions found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          No Shuddho-Ashuddho questions match your current filters. Try
          adjusting your search or create a new question.
        </p>
        <Button asChild className="mt-6" size="sm">
          <Link href="/shuddho-ashuddho/create">
            <Plus className="mr-2 h-4 w-4" />
            Create Question
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <QuestionBulkToolbar
        totalCount={items.length}
        selectedIds={selectedIds}
        allSelected={items.length > 0 && selectedIds.length === items.length}
        onSelectAll={() => toggleSelectAll()}
        onBulkDelete={() => handleBulkDelete()}
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
      />

      {/* Question Cards */}
      <div className="space-y-3">
        {items.map((item, idx) => {
          const globalIndex = (page - 1) * limit + idx + 1;
          const isSelected = selectedIds.includes(item.id);
          const subjectName =
            item.subject?.nameBn || item.subject?.nameEn || item.subject?.name;
          const chapterName =
            item.academicChapter?.nameBn ||
            item.academicChapter?.nameEn ||
            item.academicChapter?.name;

          return (
            <div
              key={item.id}
              className={cn(
                "group relative rounded-xl border bg-card transition-all duration-200 hover:shadow-md",
                isSelected
                  ? "border-primary/50 bg-primary/[0.02] ring-1 ring-primary/20"
                  : "border-border/60 hover:border-border"
              )}
            >
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="pt-0.5">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelect(item.id)}
                      aria-label={`Select question ${globalIndex}`}
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <QuestionCardHeader
                        globalIndex={globalIndex}
                        academicClassName={(item as any).subject?.classSubjects?.[0]?.academicClass?.nameBn || (item as any).subject?.classSubjects?.[0]?.academicClass?.nameEn || ""}
                        subjectName={subjectName}
                        chapterName={chapterName}
                       />

                      <QuestionCardActions
                        editHref={buildEditHref(item.id)}
                        onDelete={() =>
                          setDeleteTarget({
                            id: item.id,
                            sentence: item.sentence,
                          })
                        }
                        editTitle="Edit Question"
                        deleteTitle="Delete Question"
                      />
                    </div>

                    {/* Sentence */}
                    <div className="text-base font-medium leading-relaxed text-foreground">
                      {item.sentence}
                    </div>

                    {/* Answer */}
                    {item.answer && (
                      <div className="pt-1">
                        {item.answer === "শুদ্ধ" ? (
                          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>উত্তর: শুদ্ধ</span>
                          </div>
                        ) : item.answer === "অশুদ্ধ" ? (
                          <div className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-500/20">
                            <XCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>উত্তর: অশুদ্ধ</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>উত্তর: {item.answer}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <QuestionCardFooter
                      source={item.source}
                      session={item.session}
                      references={item.reference}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="শুদ্ধ-অশুদ্ধ প্রশ্ন ডিলিট করতে চান?"
        itemName={deleteTarget?.sentence}
        warningText="এই প্রশ্নটি ডিলিট করলে এটি স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি শুদ্ধ-অশুদ্ধ প্রশ্ন ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্রশ্ন`}
        warningText="নির্বাচিত সকল প্রশ্ন স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
}
