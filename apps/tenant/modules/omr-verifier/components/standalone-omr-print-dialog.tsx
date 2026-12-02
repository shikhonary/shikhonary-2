"use client";

import React, { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Download, Loader2, Printer } from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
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

interface StandaloneOmrPrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: {
    id: string;
    title: string;
    questionPaperId?: string | null;
    columns: number;
    totalQuestions: number;
    hasRollNumber: boolean;
    hasSetCode: boolean;
  };
}

export const StandaloneOmrPrintDialog: React.FC<StandaloneOmrPrintDialogProps> = ({
  open,
  onOpenChange,
  session,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const cols: 2 | 3 | 4 =
    session.columns === 2 || session.columns === 3 || session.columns === 4
      ? session.columns
      : 4;

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    setIsExporting(true);
    try {
      await document.fonts.ready;
      const dataUrl = await toPng(sheetRef.current, {
        pixelRatio: 3,
        backgroundColor: "#ffffff",
      });
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
      pdf.save(`${session.title.replace(/[^\w\u0980-\u09FF-]+/g, "_")}_OMR.pdf`);
      toast.success("স্ট্যান্ডঅ্যালোন OMR শিট PDF ডাউনলোড হয়েছে!");
    } catch (err) {
      console.error(err);
      toast.error("PDF তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে প্রিন্ট অপশন ব্যবহার করুন।");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-4xl max-h-[92dvh] overflow-y-auto p-3.5 sm:p-6 rounded-2xl border-slate-200/80 dark:border-white/[0.08]">
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-7">
            <div className="min-w-0">
              <DialogTitle className="font-headline text-sm sm:text-base">
                প্রিন্টেবল ওএমআর উত্তরপত্র ({toBengaliDigits(session.totalQuestions)}টি প্রশ্ন)
              </DialogTitle>
              <DialogDescription className="text-xs font-body mt-0.5">
                প্রিন্ট করার সময় ১০০% / প্রকৃত মাপ (A4) নির্বাচন করুন।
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

        <div className="bg-muted/30 p-2 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] flex justify-start lg:justify-center overflow-auto max-h-[62dvh] sm:max-h-[70dvh] print:p-0 print:border-0 print:bg-white print:overflow-visible print:max-h-none">
          <div
            ref={sheetRef}
            className="w-[210mm] bg-white shadow-lg shrink-0 print:shadow-none"
            style={{ aspectRatio: "210 / 297" }}
          >
            <OMRBlock
              paperId={session.questionPaperId || `omr:${session.id}`}
              mcqCount={session.totalQuestions}
              columns={cols}
              includeRollNumber={session.hasRollNumber}
              includeSetCode={session.hasSetCode}
              examName={session.title}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
