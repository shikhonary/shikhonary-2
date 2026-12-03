"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Eye,
  Loader2,
  Printer,
  Save,
  Search,
} from "lucide-react";
import { OMR_OPTION_LABELS_BN, toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import type { OmrScanItem } from "./omr-review-queue";

type OptionLetter = "ক" | "খ" | "গ" | "ঘ";

interface ItemStat {
  questionNumber: number;
  correct: number;
  wrong: number;
  blank: number;
  accuracyPct: number;
  attemptedAccuracyPct: number;
}

interface OmrResultsMeritViewProps {
  session: {
    id: string;
    title: string;
    totalQuestions: number;
    marksPerCorrect: number;
    negativeMarking: boolean;
    negativeMarkPerWrong: number;
    passMarks: number;
    hasSetCode: boolean;
    answerKey: any;
    scans: OmrScanItem[];
    itemStats: ItemStat[];
  };
  onInspectScan: (scanId: string) => void;
  onUpdated: () => void;
}

export const OmrResultsMeritView: React.FC<OmrResultsMeritViewProps> = ({
  session,
  onInspectScan,
  onUpdated,
}) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editableKey, setEditableKey] = useState<Record<string, OptionLetter>>(
    () => (session.answerKey?.default || {}) as Record<string, OptionLetter>,
  );

  const updateKeyMutation = useMutation(
    trpc.omr.updateAnswerKey.mutationOptions({
      onSuccess: () => {
        toast.success("উত্তরপত্র কী আপডেট ও সকল খাতা পুনর্মূল্যায়ন সম্পন্ন হয়েছে!");
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
        onUpdated();
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const validScans = useMemo(
    () => session.scans.filter((s) => s.status !== "FAILED"),
    [session.scans],
  );

  const filteredScans = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return validScans;
    return validScans.filter(
      (s) =>
        (s.studentRoll || "").toLowerCase().includes(q) ||
        (s.studentName || "").toLowerCase().includes(q) ||
        s.sourceFilename.toLowerCase().includes(q),
    );
  }, [validScans, search]);

  const handleExportCsv = () => {
    const headers = [
      "Rank",
      "Roll",
      "Name",
      "Set",
      "Correct",
      "Wrong",
      "MultiMark",
      "Unanswered",
      "Score",
      "Status",
    ];
    const rows = validScans.map((s, idx) => [
      idx + 1,
      s.studentRoll || "",
      s.studentName || "",
      s.setCode || "",
      s.correctCount,
      s.wrongCount,
      s.multiMarkedCount,
      s.unansweredCount,
      s.score,
      s.status,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${session.title.replace(/[^\w\u0980-\u09FF-]+/g, "_")}_merit_list.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("মেরিট লিস্ট CSV ডাউনলোড হয়েছে!");
  };

  const renderStatusPill = (status: OmrScanItem["status"]) => {
    if (status === "VERIFIED") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40 font-headline">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>যাচাইকৃত</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40 font-headline">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>রিভিউ বাকি</span>
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="merit" className="w-full">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 print:hidden">
          <TabsList className="grid grid-cols-3 w-full lg:w-auto h-auto p-1 rounded-xl">
            <TabsTrigger value="merit" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs font-headline rounded-lg min-w-0">
              <span className="truncate">
                <span className="sm:hidden">মেরিট</span>
                <span className="hidden sm:inline">মেরিট লিস্ট ও নম্বরপত্র</span>
              </span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs font-headline rounded-lg min-w-0">
              <span className="truncate">
                <span className="sm:hidden">বিশ্লেষণ</span>
                <span className="hidden sm:inline">প্রশ্নভিত্তিক বিশ্লেষণ</span>
              </span>
            </TabsTrigger>
            <TabsTrigger value="key" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs font-headline rounded-lg min-w-0">
              <span className="truncate">
                <span className="sm:hidden">
                  উত্তর কী ({toBengaliDigits(Object.keys(editableKey).length)})
                </span>
                <span className="hidden sm:inline">
                  উত্তরপত্র কী ({toBengaliDigits(Object.keys(editableKey).length)}/
                  {toBengaliDigits(session.totalQuestions)})
                </span>
              </span>
            </TabsTrigger>
          </TabsList>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full lg:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={validScans.length === 0}
              className="gap-1.5 text-xs rounded-xl font-headline h-9 sm:h-8 justify-center"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">CSV</span>
                <span className="hidden sm:inline">এক্সেল (CSV)</span>
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              disabled={validScans.length === 0}
              className="gap-1.5 text-xs rounded-xl font-headline h-9 sm:h-8 justify-center"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">প্রিন্ট</span>
                <span className="hidden sm:inline">প্রিন্ট মেরিট লিস্ট</span>
              </span>
            </Button>
          </div>
        </div>

        <TabsContent value="merit" className="pt-3 space-y-3">
          <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 print:hidden">
            <div className="relative flex-1 w-full sm:max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="রোল, নাম বা ফাইল দিয়ে খুঁজুন..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-xs sm:text-sm rounded-xl font-body"
              />
            </div>
            <span className="text-xs text-muted-foreground font-body shrink-0 self-end sm:self-auto">
              মোট {toBengaliDigits(filteredScans.length)}টি ফলাফল
            </span>
          </div>

          {/* Mobile Card List (Matching QuestionPaperCardGrid) */}
          <div className="grid grid-cols-1 gap-3 md:hidden print:hidden">
            {filteredScans.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-8 text-center text-xs text-muted-foreground font-body">
                কোনো ফলাফল পাওয়া যায়নি।
              </div>
            ) : (
              filteredScans.map((scan, idx) => (
                <div
                  key={scan.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-xs font-bold font-solaiman">
                          #{toBengaliDigits(idx + 1)}
                        </span>
                        <span className="font-mono text-sm font-bold truncate font-solaiman">
                          {scan.studentRoll ? toBengaliDigits(scan.studentRoll) : "রোল নেই"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-1 font-body">
                        {scan.studentName || scan.sourceFilename}
                      </p>
                      {Array.isArray((scan as any).detectedData?.subjectBreakdown) &&
                        (scan as any).detectedData.subjectBreakdown.length > 1 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {(scan as any).detectedData.subjectBreakdown.map((sb: any) => (
                              <span
                                key={sb.subjectName}
                                className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-body"
                              >
                                {sb.subjectName}: {toBengaliDigits(sb.score)}/{toBengaliDigits(sb.maxMarks)}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                    {renderStatusPill(scan.status)}
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06] text-center text-xs">
                    <div>
                      <div className="text-[10px] text-muted-foreground">সঠিক</div>
                      <div className="font-bold text-emerald-500 font-solaiman">
                        {toBengaliDigits(scan.correctCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">ভুল</div>
                      <div className="font-bold text-rose-500 font-solaiman">
                        {toBengaliDigits(scan.wrongCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">ফাঁকা</div>
                      <div className="font-bold text-muted-foreground font-solaiman">
                        {toBengaliDigits(scan.unansweredCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">নম্বর</div>
                      <div className="font-bold text-primary font-solaiman">
                        {toBengaliDigits(scan.score)}
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onInspectScan(scan.id)}
                    className="w-full h-9 rounded-xl text-xs font-headline gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    খাতা পর্যালোচনা করুন
                  </Button>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (Matching QuestionPaperDataTable) */}
          <div className="hidden md:block print:block overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
            <Table>
              <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-headline font-bold text-xs">র‍্যাংক</TableHead>
                  <TableHead className="font-headline font-bold text-xs">রোল নম্বর</TableHead>
                  <TableHead className="font-headline font-bold text-xs">নাম / ফাইল</TableHead>
                  {session.hasSetCode && (
                    <TableHead className="font-headline font-bold text-xs">সেট</TableHead>
                  )}
                  <TableHead className="font-headline font-bold text-xs text-emerald-600 dark:text-emerald-400">
                    সঠিক
                  </TableHead>
                  <TableHead className="font-headline font-bold text-xs text-rose-600 dark:text-rose-400">
                    ভুল
                  </TableHead>
                  <TableHead className="font-headline font-bold text-xs">ফাঁকা</TableHead>
                  <TableHead className="font-headline font-bold text-xs">মোট নম্বর</TableHead>
                  <TableHead className="font-headline font-bold text-xs print:hidden">অবস্থা</TableHead>
                  <TableHead className="font-headline font-bold text-xs text-right print:hidden">
                    কার্যক্রম
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                {filteredScans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-10 text-center text-sm text-muted-foreground font-body">
                      কোনো ফলাফল পাওয়া যায়নি।
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredScans.map((scan, idx) => (
                    <TableRow key={scan.id} className="hover:bg-muted/30">
                      <TableCell className="font-bold font-solaiman">
                        #{toBengaliDigits(idx + 1)}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-solaiman">
                        {scan.studentRoll ? (
                          <span className={scan.studentRoll.includes("?") ? "text-amber-500 font-semibold" : ""}>
                            {toBengaliDigits(scan.studentRoll)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-body text-xs sm:text-sm">
                        <div>
                          {scan.studentName || (
                            <span className="text-muted-foreground">{scan.sourceFilename}</span>
                          )}
                        </div>
                        {Array.isArray((scan as any).detectedData?.subjectBreakdown) &&
                          (scan as any).detectedData.subjectBreakdown.length > 1 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {(scan as any).detectedData.subjectBreakdown.map((sb: any) => (
                                <span
                                  key={sb.subjectName}
                                  className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-body"
                                >
                                  {sb.subjectName}: {toBengaliDigits(sb.score)}/{toBengaliDigits(sb.maxMarks)}
                                </span>
                              ))}
                            </div>
                          )}
                      </TableCell>
                      {session.hasSetCode && (
                        <TableCell className="text-xs">{scan.setCode || "—"}</TableCell>
                      )}
                      <TableCell className="font-bold text-emerald-600 dark:text-emerald-400 font-solaiman">
                        {toBengaliDigits(scan.correctCount)}
                      </TableCell>
                      <TableCell className="font-bold text-rose-600 dark:text-rose-400 font-solaiman">
                        <span>{toBengaliDigits(scan.wrongCount)}</span>
                        {scan.multiMarkedCount > 0 && (
                          <span className="block text-[10px] text-rose-500/80 font-body font-normal">
                            ({toBengaliDigits(scan.multiMarkedCount)}টি একাধিক)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-solaiman">
                        {toBengaliDigits(scan.unansweredCount)}
                      </TableCell>
                      <TableCell className="font-bold text-primary font-solaiman">
                        <span>{toBengaliDigits(scan.score)}</span>
                        {session.passMarks > 0 && (
                          <span
                            className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full font-headline font-semibold ${
                              scan.score >= session.passMarks
                                ? "bg-emerald-500/15 text-emerald-500"
                                : "bg-rose-500/15 text-rose-500"
                            }`}
                          >
                            {scan.score >= session.passMarks ? "পাস" : "ফেল"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="print:hidden">
                        {renderStatusPill(scan.status)}
                      </TableCell>
                      <TableCell className="text-right print:hidden">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onInspectScan(scan.id)}
                          className="h-8 px-3 rounded-xl gap-1.5 text-xs font-headline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          পর্যালোচনা
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="pt-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {session.itemStats.map((item) => (
              <div
                key={item.questionNumber}
                className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-3 sm:p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold font-headline">
                  <span>প্রশ্ন {toBengaliDigits(item.questionNumber)}</span>
                  <span
                    className={
                      item.accuracyPct >= 70
                        ? "text-emerald-500"
                        : item.accuracyPct >= 40
                          ? "text-amber-500"
                          : "text-rose-500"
                    }
                  >
                    {toBengaliDigits(item.accuracyPct)}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full ${
                      item.accuracyPct >= 70
                        ? "bg-emerald-500"
                        : item.accuracyPct >= 40
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${item.accuracyPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-muted-foreground font-body flex justify-between">
                  <span>সঠিক: {toBengaliDigits(item.correct)}</span>
                  <span>ভুল: {toBengaliDigits(item.wrong)}</span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="key" className="pt-3 space-y-3">
          <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-muted-foreground font-body">
              যেকোনো প্রশ্নের সঠিক উত্তর পরিবর্তন করে সংরক্ষণ করলে সকল খাতা স্বয়ংক্রিয়ভাবে পুনর্মূল্যায়ন হবে।
            </p>
            <Button
              type="button"
              size="sm"
              disabled={updateKeyMutation.isPending}
              onClick={() =>
                updateKeyMutation.mutate({
                  sessionId: session.id,
                  answerKey: {
                    ...(session.answerKey || {}),
                    default: editableKey,
                  },
                })
              }
              className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 w-full sm:w-auto h-10 sm:h-9 shrink-0"
            >
              {updateKeyMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              কী সংরক্ষণ ও পুনর্মূল্যায়ন
            </Button>
          </div>

          <div className="grid grid-cols-1 min-[390px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5">
            {Array.from({ length: session.totalQuestions }, (_, i) => i + 1).map((qNum) => {
              const selected = editableKey[String(qNum)];
              return (
                <div
                  key={qNum}
                  className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-card px-2.5 py-2"
                >
                  <span className="text-xs font-bold font-solaiman shrink-0">{toBengaliDigits(qNum)}.</span>
                  <div className="flex gap-1 shrink-0">
                    {OMR_OPTION_LABELS_BN.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setEditableKey((prev) => ({
                            ...prev,
                            [String(qNum)]: opt,
                          }))
                        }
                        className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full text-[11px] border cursor-pointer transition-colors ${
                          selected === opt
                            ? "bg-primary text-primary-foreground border-primary font-bold"
                            : "border-slate-200/80 dark:border-white/[0.08] hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
