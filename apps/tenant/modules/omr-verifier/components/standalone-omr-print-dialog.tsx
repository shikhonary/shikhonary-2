"use client";

import React, { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Download, Loader2, Printer } from "lucide-react";
import { getRecommendedOmrColumns, toBengaliDigits } from "@workspace/utils";
import { OMRBlock } from "@/modules/question-paper-builder/ui/components/blocks/omr-block";
import { toast } from "@workspace/ui/components/sonner";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

interface StandaloneOmrPrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session?: {
    id: string;
    title: string;
    questionPaperId?: string | null;
    columns: number;
    totalQuestions: number;
    hasRollNumber: boolean;
    hasSetCode: boolean;
  } | null;
}

const STANDALONE_QUESTION_PRESETS = [20, 30, 40, 50, 60, 80, 100] as const;

export const StandaloneOmrPrintDialog: React.FC<StandaloneOmrPrintDialogProps> = ({
  open,
  onOpenChange,
  session,
}) => {
  const sheetContainerRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [blankTitle, setBlankTitle] = useState("মডেল টেস্ট — OMR উত্তরপত্র");
  const [blankQuestions, setBlankQuestions] = useState<number>(40);
  const [blankRoll, setBlankRoll] = useState(true);
  const [blankSetCode, setBlankSetCode] = useState(false);

  useEffect(() => {
    if (session) {
      setBlankTitle(session.title);
      setBlankQuestions(session.totalQuestions);
      setBlankRoll(session.hasRollNumber);
      setBlankSetCode(session.hasSetCode);
    } else if (open) {
      setBlankTitle("মূল্যায়ন পরীক্ষা — OMR উত্তরপত্র");
      setBlankQuestions(40);
      setBlankRoll(true);
      setBlankSetCode(false);
    }
  }, [session, open]);

  const effectiveQuestions = session ? session.totalQuestions : blankQuestions;
  const effectiveCols: 2 | 3 | 4 = session
    ? session.columns === 2 || session.columns === 3 || session.columns === 4
      ? session.columns
      : 4
    : getRecommendedOmrColumns(blankQuestions);
  const effectiveRoll = session ? session.hasRollNumber : blankRoll;
  const effectiveSetCode = session ? session.hasSetCode : blankSetCode;
  const effectiveTitle = session ? session.title : blankTitle;
  const expectedPages = effectiveQuestions > 50 ? 2 : 1;

  const handleDownloadPdf = async () => {
    if (!sheetContainerRef.current) return;
    setIsExporting(true);
    try {
      await document.fonts.ready;
      const sheetElements = Array.from(
        sheetContainerRef.current.querySelectorAll<HTMLElement>('[data-omr-sheet="true"]'),
      ).sort(
        (a, b) =>
          Number(a.getAttribute("data-omr-sheet-page") || 1) -
          Number(b.getAttribute("data-omr-sheet-page") || 1),
      );

      if (sheetElements.length === 0) {
        throw new Error("No OMR sheet pages rendered");
      }

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      for (let i = 0; i < sheetElements.length; i++) {
        const dataUrl = await toPng(sheetElements[i]!, {
          pixelRatio: 3,
          backgroundColor: "#ffffff",
        });
        if (i > 0) pdf.addPage("a4", "portrait");
        pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
      }

      const safeName = (effectiveTitle || "shikhonary")
        .replace(/[^\w\u0980-\u09FF-]+/g, "_")
        .slice(0, 60);
      pdf.save(`${safeName}_OMR_${effectiveQuestions}Q.pdf`);
      toast.success(
        sheetElements.length > 1
          ? `${toBengaliDigits(sheetElements.length)} পাতার OMR শিট PDF ডাউনলোড হয়েছে!`
          : "স্ট্যান্ডঅ্যালোন OMR শিট PDF ডাউনলোড হয়েছে!",
      );
    } catch (err) {
      console.error(err);
      toast.error("PDF তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে প্রিন্ট অপশন ব্যবহার করুন।");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-4xl max-h-[88dvh] overflow-y-auto p-3.5 sm:p-5 rounded-2xl border border-border/70 bg-card text-foreground shadow-xl">
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="min-w-0">
              <DialogTitle className="font-headline text-sm sm:text-base">
                প্রিন্টেবল OMR উত্তরপত্র ({toBengaliDigits(effectiveQuestions)}টি প্রশ্ন •{" "}
                {toBengaliDigits(expectedPages)} পাতা)
              </DialogTitle>
              <DialogDescription className="text-xs font-body mt-0.5">
                প্রিন্ট করার সময় ১০০% / প্রকৃত মাপ (A4) নির্বাচন করুন।{" "}
                {expectedPages > 1
                  ? "৫১–১০০ প্রশ্নের জন্য ১ম পাতায় (১–৫০) ও ২য় পাতায় (৫১–১০০) আলাদা থাকবে।"
                  : ""}
              </DialogDescription>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="gap-1.5 rounded-xl font-headline h-9"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>প্রিন্ট</span>
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isExporting}
                onClick={handleDownloadPdf}
                className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 h-9"
              >
                {isExporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">পিডিএফ ডাউনলোড</span>
              </Button>
            </div>
          </div>
        </DialogHeader>

        {!session && (
          <div className="space-y-2.5 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-headline font-semibold text-muted-foreground">
                দ্রুত বেস টেমপ্লেট:
              </span>
              <Button
                type="button"
                variant={blankQuestions === 40 ? "default" : "outline"}
                size="sm"
                onClick={() => setBlankQuestions(40)}
                className="h-7 px-2.5 text-[11px] rounded-lg font-headline"
              >
                ৪০ প্রশ্ন (১ পাতা — ডিফল্ট বেস)
              </Button>
              <Button
                type="button"
                variant={blankQuestions === 100 ? "default" : "outline"}
                size="sm"
                onClick={() => setBlankQuestions(100)}
                className="h-7 px-2.5 text-[11px] rounded-lg font-headline"
              >
                ১০০ প্রশ্ন (২ পাতা)
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-muted/20">
            <div className="sm:col-span-5 space-y-1">
              <Label className="text-[11px] font-headline">পরীক্ষার শিরোনাম</Label>
              <Input
                value={blankTitle}
                onChange={(e) => setBlankTitle(e.target.value)}
                className="h-8 text-xs rounded-lg font-body"
              />
            </div>

            <div className="sm:col-span-4 space-y-1">
              <Label className="text-[11px] font-headline">প্রশ্ন সংখ্যা (বেস OMR)</Label>
              <Select
                value={String(blankQuestions)}
                onValueChange={(v) => setBlankQuestions(Number(v))}
              >
                <SelectTrigger className="h-8 text-xs rounded-lg font-body">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STANDALONE_QUESTION_PRESETS.map((c) => (
                    <SelectItem key={c} value={String(c)} className="text-xs font-body">
                      {toBengaliDigits(c)}টি MCQ{c === 40 ? " (ডিফল্ট)" : c > 50 ? " (২ পাতা)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3 flex items-end gap-2">
              <label className="flex-1 flex items-center justify-between gap-1.5 border border-slate-200/80 dark:border-white/[0.08] rounded-lg px-2.5 h-8 bg-card text-[11px] cursor-pointer">
                <span>রোল</span>
                <Switch checked={blankRoll} onCheckedChange={setBlankRoll} />
              </label>
              <label className="flex-1 flex items-center justify-between gap-1.5 border border-slate-200/80 dark:border-white/[0.08] rounded-lg px-2.5 h-8 bg-card text-[11px] cursor-pointer">
                <span>সেট</span>
                <Switch checked={blankSetCode} onCheckedChange={setBlankSetCode} />
              </label>
            </div>
            </div>
          </div>
        )}

        <div className="bg-muted/30 p-2 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] flex justify-start lg:justify-center overflow-auto max-h-[62dvh] sm:max-h-[70dvh] print:p-0 print:border-0 print:bg-white print:overflow-visible print:max-h-none">
          <div
            ref={sheetContainerRef}
            className="w-[210mm] shrink-0 print:w-full"
          >
            <OMRBlock
              paperId={session ? session.questionPaperId || `omr:${session.id}` : "standalone"}
              mcqCount={effectiveQuestions}
              columns={effectiveCols}
              includeRollNumber={effectiveRoll}
              includeSetCode={effectiveSetCode}
              examName={effectiveTitle}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
