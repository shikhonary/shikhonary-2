"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, GraduationCap, KeyRound, Loader2, Plus } from "lucide-react";
import { toBengaliDigits, OMR_OPTION_LABELS_BN } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Switch } from "@workspace/ui/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

type SourceType = "QUESTION_PAPER" | "ONLINE_EXAM" | "CUSTOM";
type OptionLetter = "ক" | "খ" | "গ" | "ঘ";

interface CreateOmrSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (sessionId: string) => void;
}

const QUICK_COUNTS = [20, 30, 40, 50, 60, 80, 100] as const;

export const CreateOmrSessionDialog: React.FC<CreateOmrSessionDialogProps> = ({
  open,
  onOpenChange,
  onCreated,
}) => {
  const queryClient = useQueryClient();

  const [sourceType, setSourceType] = useState<SourceType>("QUESTION_PAPER");
  const [title, setTitle] = useState("");
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [selectedExamId, setSelectedExamId] = useState("");

  const [columns, setColumns] = useState<2 | 3 | 4>(4);
  const [totalQuestions, setTotalQuestions] = useState<number>(40);
  const [hasRollNumber, setHasRollNumber] = useState(true);
  const [hasSetCode, setHasSetCode] = useState(false);

  const [marksPerCorrect, setMarksPerCorrect] = useState("1");
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [negativeMarkPerWrong, setNegativeMarkPerWrong] = useState("0.25");
  const [passMarks, setPassMarks] = useState("0");

  const [customKeyMap, setCustomKeyMap] = useState<Record<string, OptionLetter>>({});
  const [bulkKeyText, setBulkKeyText] = useState("");

  const { data: sourcePapers = [], isLoading: loadingPapers } = useQuery({
    ...trpc.omr.listSourcePapers.queryOptions(),
    enabled: open,
  });

  const { data: sourceExams = [], isLoading: loadingExams } = useQuery({
    ...trpc.omr.listSourceExams.queryOptions(),
    enabled: open,
  });

  const createMutation = useMutation(
    trpc.omr.createSession.mutationOptions({
      onSuccess: (created) => {
        toast.success("OMR মূল্যায়ন সেশন তৈরি হয়েছে!");
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
        onCreated(created.id);
        onOpenChange(false);
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleSelectPaper = (paperId: string) => {
    setSelectedPaperId(paperId);
    const found = sourcePapers.find((p) => p.id === paperId);
    if (found) {
      if (!title.trim()) setTitle(`${found.title} — OMR মূল্যায়ন`);
      setColumns(found.columns);
      setHasRollNumber(found.includeRollNumber);
      setHasSetCode(found.includeSetCode);
      if (found.mcqCount > 0) setTotalQuestions(found.mcqCount);
    }
  };

  const handleSelectExam = (examId: string) => {
    setSelectedExamId(examId);
    const found = sourceExams.find((e) => e.id === examId);
    if (found) {
      if (!title.trim()) setTitle(`${found.title} — OMR মূল্যায়ন`);
      if (found.mcqCount > 0) setTotalQuestions(found.mcqCount);
      setNegativeMarking(found.negativeMarking);
      setNegativeMarkPerWrong(String(found.negativeMarkPerWrong));
      setPassMarks(String(found.passMarks));
    }
  };

  const applyBulkKey = () => {
    const bnToEn: Record<string, string> = {
      "০": "0",
      "১": "1",
      "২": "2",
      "৩": "3",
      "৪": "4",
      "৫": "5",
      "৬": "6",
      "৭": "7",
      "৮": "8",
      "৯": "9",
    };
    const cleaned = bulkKeyText
      .trim()
      .replace(/[০-৯]/g, (d) => bnToEn[d] ?? d);
    if (!cleaned) return;
    const map: Record<string, OptionLetter> = { ...customKeyMap };
    const letterConvert = (ch: string): OptionLetter | null => {
      const upper = ch.toUpperCase();
      if (ch === "ক" || upper === "A" || ch === "1") return "ক";
      if (ch === "খ" || upper === "B" || ch === "2") return "খ";
      if (ch === "গ" || upper === "C" || ch === "3") return "গ";
      if (ch === "ঘ" || upper === "D" || ch === "4") return "ঘ";
      return null;
    };

    const pairs = cleaned.match(/(\d+)\s*[:.\-)]\s*([কখগঘABCDabcd1234])/g);
    if (pairs && pairs.length > 0) {
      for (const pair of pairs) {
        const m = pair.match(/(\d+)\s*[:.\-)]\s*([কখগঘABCDabcd1234])/);
        if (m) {
          const letter = letterConvert(m[2]!);
          if (letter) map[m[1]!] = letter;
        }
      }
    } else {
      const tokens = cleaned.replace(/[\s,]+/g, "").split("");
      tokens.forEach((tok, idx) => {
        const letter = letterConvert(tok);
        if (letter && idx + 1 <= totalQuestions) {
          map[String(idx + 1)] = letter;
        }
      });
    }
    setCustomKeyMap(map);
    toast.success(`${toBengaliDigits(Object.keys(map).length)}টি প্রশ্নের উত্তর সেট করা হয়েছে।`);
  };

  const customQuestionNums = useMemo(
    () => Array.from({ length: Math.min(totalQuestions, 100) }, (_, i) => i + 1),
    [totalQuestions],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("অনুগ্রহ করে সেশনের একটি নাম দিন।");
      return;
    }
    if (sourceType === "QUESTION_PAPER" && !selectedPaperId) {
      toast.error("একটি প্রশ্নপত্র নির্বাচন করুন।");
      return;
    }
    if (sourceType === "ONLINE_EXAM" && !selectedExamId) {
      toast.error("একটি অনলাইন পরীক্ষা নির্বাচন করুন।");
      return;
    }

    createMutation.mutate({
      title: title.trim(),
      sourceType,
      questionPaperId: sourceType === "QUESTION_PAPER" ? selectedPaperId : undefined,
      onlineExamId: sourceType === "ONLINE_EXAM" ? selectedExamId : undefined,
      columns,
      totalQuestions: Math.min(totalQuestions, 100),
      hasRollNumber,
      hasSetCode,
      answerKey: sourceType === "CUSTOM" ? { default: customKeyMap } : undefined,
      marksPerCorrect: Number(marksPerCorrect) || 1,
      negativeMarking,
      negativeMarkPerWrong: Number(negativeMarkPerWrong) || 0.25,
      passMarks: Number(passMarks) || 0,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-2xl max-h-[88dvh] p-0 gap-0 rounded-2xl border border-border/70 bg-card text-foreground overflow-hidden shadow-xl flex flex-col">
        <DialogHeader className="px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60 bg-muted/20 text-left space-y-0.5 shrink-0">
          <DialogTitle className="text-sm sm:text-base font-bold text-foreground tracking-normal pr-6">
            নতুন OMR মূল্যায়ন সেশন তৈরি করুন
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            প্রশ্নপত্র, অনলাইন পরীক্ষা অথবা কাস্টম উত্তরপত্র নির্বাচন করে স্ক্যান ও ফলাফল তৈরি শুরু করুন।
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-4 py-3 sm:px-5 sm:py-4 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="space-y-1.5">
            <Label htmlFor="omr-session-title" className="text-xs font-semibold font-headline">
              সেশনের নাম
            </Label>
            <Input
              id="omr-session-title"
              placeholder="যেমন: ১০ম শ্রেণি পদার্থবিজ্ঞান মডেল টেস্ট - ১"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl h-10 font-body"
            />
          </div>

          <Tabs
            value={sourceType}
            onValueChange={(v) => setSourceType(v as SourceType)}
            className="w-full"
          >
            <TabsList className="grid grid-cols-3 w-full h-auto p-1 rounded-xl">
              <TabsTrigger value="QUESTION_PAPER" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs gap-1 sm:gap-1.5 font-headline rounded-lg min-w-0">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">প্রশ্নপত্র</span>
              </TabsTrigger>
              <TabsTrigger value="ONLINE_EXAM" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs gap-1 sm:gap-1.5 font-headline rounded-lg min-w-0">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  <span className="sm:hidden">অনলাইন</span>
                  <span className="hidden sm:inline">অনলাইন পরীক্ষা</span>
                </span>
              </TabsTrigger>
              <TabsTrigger value="CUSTOM" className="py-2 px-1.5 sm:px-3 text-[11px] sm:text-xs gap-1 sm:gap-1.5 font-headline rounded-lg min-w-0">
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">কাস্টম কী</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="QUESTION_PAPER" className="pt-3 space-y-2">
              <Label className="text-xs font-semibold font-headline">প্রশ্নপত্র নির্বাচন করুন</Label>
              {loadingPapers ? (
                <div className="text-xs text-muted-foreground flex items-center gap-2 py-2 font-body">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  প্রশ্নপত্র লোড হচ্ছে...
                </div>
              ) : (
                <Select value={selectedPaperId} onValueChange={handleSelectPaper}>
                  <SelectTrigger className="w-full h-10 rounded-xl font-body text-xs sm:text-sm">
                    <SelectValue placeholder="-- একটি প্রশ্নপত্র বেছে নিন --" />
                  </SelectTrigger>
                  <SelectContent>
                    {sourcePapers.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="font-body text-xs sm:text-sm">
                        {p.title} ({toBengaliDigits(p.mcqCount)}টি MCQ)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-[11px] text-muted-foreground font-body">
                নির্বাচিত প্রশ্নপত্রের সকল MCQ-এর সঠিক উত্তর স্বয়ংক্রিয়ভাবে যুক্ত হবে।
              </p>
            </TabsContent>

            <TabsContent value="ONLINE_EXAM" className="pt-3 space-y-2">
              <Label className="text-xs font-semibold font-headline">অনলাইন পরীক্ষা নির্বাচন করুন</Label>
              {loadingExams ? (
                <div className="text-xs text-muted-foreground flex items-center gap-2 py-2 font-body">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  পরীক্ষা লোড হচ্ছে...
                </div>
              ) : (
                <Select value={selectedExamId} onValueChange={handleSelectExam}>
                  <SelectTrigger className="w-full h-10 rounded-xl font-body text-xs sm:text-sm">
                    <SelectValue placeholder="-- একটি অনলাইন পরীক্ষা বেছে নিন --" />
                  </SelectTrigger>
                  <SelectContent>
                    {sourceExams.map((ex) => (
                      <SelectItem key={ex.id} value={ex.id} className="font-body text-xs sm:text-sm">
                        {ex.title} ({toBengaliDigits(ex.mcqCount)}টি প্রশ্ন)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </TabsContent>

            <TabsContent value="CUSTOM" className="pt-3 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-headline">প্রশ্ন সংখ্যা</Label>
                  <Select
                    value={String(totalQuestions)}
                    onValueChange={(v) => setTotalQuestions(Number(v))}
                  >
                    <SelectTrigger className="h-9 rounded-xl text-xs font-body">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUICK_COUNTS.map((c) => (
                        <SelectItem key={c} value={String(c)} className="text-xs font-body">
                          {toBengaliDigits(c)}টি MCQ{c === 40 ? " (ডিফল্ট)" : c > 50 ? " (২ পাতা)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-headline">কলাম</Label>
                  <Select
                    value={String(columns)}
                    onValueChange={(v) => {
                      const nextCols = Number(v) as 2 | 3 | 4;
                      setColumns(nextCols);
                    }}
                  >
                    <SelectTrigger className="h-9 rounded-xl text-xs font-body">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2" className="text-xs font-body">২ কলাম</SelectItem>
                      <SelectItem value="3" className="text-xs font-body">৩ কলাম</SelectItem>
                      <SelectItem value="4" className="text-xs font-body">৪ কলাম</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-headline">রোল গ্রিড</Label>
                  <div className="flex items-center justify-between border border-slate-200/80 dark:border-white/[0.08] rounded-xl px-2.5 h-9">
                    <span className="text-xs font-body text-muted-foreground">
                      {hasRollNumber ? "সক্রিয়" : "বন্ধ"}
                    </span>
                    <Switch checked={hasRollNumber} onCheckedChange={setHasRollNumber} />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-headline">সেট কোড</Label>
                  <div className="flex items-center justify-between border border-slate-200/80 dark:border-white/[0.08] rounded-xl px-2.5 h-9">
                    <span className="text-xs font-body text-muted-foreground">
                      {hasSetCode ? "সক্রিয়" : "বন্ধ"}
                    </span>
                    <Switch checked={hasSetCode} onCheckedChange={setHasSetCode} />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="দ্রুত পেস্ট: কখগঘ... অথবা ১:ক ২:খ ৩:গ (ঐচ্ছিক)"
                  value={bulkKeyText}
                  onChange={(e) => setBulkKeyText(e.target.value)}
                  className="text-xs rounded-xl font-body h-9"
                />
                <Button type="button" variant="outline" size="sm" onClick={applyBulkKey} className="rounded-xl font-headline h-9 w-full sm:w-auto shrink-0">
                  বসান
                </Button>
              </div>

              <div className="max-h-44 overflow-y-auto border border-slate-200/80 dark:border-white/[0.06] rounded-xl p-2 sm:p-2.5 grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-4 gap-2 bg-muted/20">
                {customQuestionNums.map((qNum) => {
                  const selected = customKeyMap[String(qNum)];
                  return (
                    <div
                      key={qNum}
                      className="flex items-center justify-between gap-1 bg-card border border-slate-200/60 dark:border-white/[0.06] rounded-lg px-2 py-1"
                    >
                      <span className="text-[11px] font-bold w-6 font-solaiman shrink-0">
                        {toBengaliDigits(qNum)}.
                      </span>
                      <div className="flex gap-1 shrink-0">
                        {OMR_OPTION_LABELS_BN.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setCustomKeyMap((prev) => ({
                                ...prev,
                                [String(qNum)]: opt,
                              }))
                            }
                            className={`w-6 h-6 sm:w-5 sm:h-5 rounded-full text-[10px] border transition-colors cursor-pointer ${
                              selected === opt
                                ? "bg-primary text-primary-foreground border-primary font-bold"
                                : "border-slate-200/80 dark:border-white/[0.1] hover:bg-muted text-muted-foreground"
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border/60">
            <div className="space-y-1">
              <Label className="text-xs font-headline">প্রতি সঠিক নম্বর</Label>
              <Input
                type="number"
                step="0.25"
                min="0.25"
                value={marksPerCorrect}
                onChange={(e) => setMarksPerCorrect(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-headline">পাস নম্বর</Label>
              <Input
                type="number"
                step="0.5"
                min="0"
                value={passMarks}
                onChange={(e) => setPassMarks(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-headline">নেগেটিভ মার্ক</Label>
              <div className="flex items-center justify-between border border-slate-200/80 dark:border-white/[0.08] rounded-xl px-2.5 h-9">
                <span className="text-xs font-body text-muted-foreground">
                  {negativeMarking ? "চালু" : "বন্ধ"}
                </span>
                <Switch checked={negativeMarking} onCheckedChange={setNegativeMarking} />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-headline">ভুলে কাটা নম্বর</Label>
              <Input
                type="number"
                step="0.05"
                min="0"
                disabled={!negativeMarking}
                value={negativeMarkPerWrong}
                onChange={(e) => setNegativeMarkPerWrong(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl font-headline w-full sm:w-auto">
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 w-full sm:w-auto"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              সেশন তৈরি করুন
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
