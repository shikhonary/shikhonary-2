"use client";

import React, { useState } from "react";
import {
  Download,
  ChevronDown,
  FileCheck2,
  Copy,
  BookmarkPlus,
  Loader2,
  Share,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";

interface ExportMenuProps {
  isDownloading: boolean;
  isPaperComplete: boolean;
  showOMRSheet: boolean;
  onDownloadPdf: () => void;
  onDownloadOmr: () => void;
  onGenerateSets: () => void;
  onSaveAsTemplate: () => void;
}

export const DesktopExportMenu: React.FC<ExportMenuProps> = ({
  isDownloading,
  isPaperComplete,
  showOMRSheet,
  onDownloadPdf,
  onDownloadOmr,
  onGenerateSets,
  onSaveAsTemplate,
}) => {
  return (
    <div className="inline-flex items-center rounded-xl border border-border/80 bg-background overflow-hidden shrink-0 font-solaiman">
      {/* Primary Split Action: Download PDF */}
      <button
        type="button"
        onClick={onDownloadPdf}
        disabled={isDownloading}
        className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-bold text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50 cursor-pointer"
        title="প্রশ্নপত্র PDF ডাউনলোড করুন"
      >
        {isDownloading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
        ) : (
          <Download
            className={`h-3.5 w-3.5 shrink-0 ${
              !isPaperComplete ? "text-amber-500" : "text-primary"
            }`}
          />
        )}
        <span>PDF ডাউনলোড</span>
      </button>

      <div className="w-px h-5 bg-border/80" />

      {/* Dropdown Trigger: More Export Actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={isDownloading}
            className="h-9 px-2 inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50 cursor-pointer"
            aria-label="আরও এক্সপোর্ট অপশন"
            title="আরও এক্সপোর্ট অপশন"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={6}
          className="w-56 rounded-xl border border-border bg-popover p-1.5 shadow-xl font-solaiman z-50"
        >
          <DropdownMenuItem
            onClick={onDownloadPdf}
            disabled={isDownloading}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-foreground"
          >
            <Download className="h-4 w-4 text-primary shrink-0" />
            <span>প্রশ্নপত্র PDF ডাউনলোড</span>
          </DropdownMenuItem>

          {showOMRSheet && (
            <DropdownMenuItem
              onClick={onDownloadOmr}
              disabled={isDownloading}
              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground"
            >
              <FileCheck2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>OMR উত্তরপত্র (A4 PDF)</span>
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            onClick={onGenerateSets}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground"
          >
            <Copy className="h-4 w-4 text-sky-500 shrink-0" />
            <span>মাল্টিপল সেট তৈরি (ক, খ, গ)</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="my-1" />

          <DropdownMenuItem
            onClick={onSaveAsTemplate}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground"
          >
            <BookmarkPlus className="h-4 w-4 text-amber-500 shrink-0" />
            <span>টেমপ্লেট হিসেবে সংরক্ষণ</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export const MobileExportSheet: React.FC<ExportMenuProps> = ({
  isDownloading,
  isPaperComplete,
  showOMRSheet,
  onDownloadPdf,
  onDownloadOmr,
  onGenerateSets,
  onSaveAsTemplate,
}) => {
  const [open, setOpen] = useState(false);

  const runAction = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          disabled={isDownloading}
          className="h-8.5 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold font-solaiman inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        >
          {isDownloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
          ) : (
            <Share className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>এক্সপোর্ট</span>
        </button>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        className="rounded-t-2xl p-0 border-t border-border bg-card text-foreground overflow-hidden font-solaiman"
      >
        <div className="w-9 h-1 rounded-full bg-muted-foreground/30 mx-auto mt-2 shrink-0" />

        <SheetHeader className="px-4 py-3 border-b border-border/60 text-left">
          <SheetTitle className="text-sm font-bold tracking-normal">
            এক্সপোর্ট ও শেয়ার অপশন
          </SheetTitle>
        </SheetHeader>

        <div className="p-3 divide-y divide-border/50">
          <button
            type="button"
            onClick={() => runAction(onDownloadPdf)}
            className="w-full py-3 px-2 flex items-center gap-3 text-left active:bg-muted/40 rounded-xl transition-colors cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Download className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                প্রশ্নপত্র PDF ডাউনলোড
              </p>
              <p className="text-xs text-muted-foreground">
                {isPaperComplete
                  ? "প্রিন্ট-রেডি A4 ফরম্যাটে সংরক্ষণ করুন"
                  : "অসম্পূর্ণ প্রশ্নপত্র যাচাই বা ডাউনলোড"}
              </p>
            </div>
          </button>

          {showOMRSheet && (
            <button
              type="button"
              onClick={() => runAction(onDownloadOmr)}
              className="w-full py-3 px-2 flex items-center gap-3 text-left active:bg-muted/40 rounded-xl transition-colors cursor-pointer"
            >
              <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <FileCheck2 className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">
                  OMR উত্তরপত্র (A4 PDF)
                </p>
                <p className="text-xs text-muted-foreground">
                  আলাদা প্রিন্টযোগ্য OMR শিট ডাউনলোড করুন
                </p>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => runAction(onGenerateSets)}
            className="w-full py-3 px-2 flex items-center gap-3 text-left active:bg-muted/40 rounded-xl transition-colors cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Copy className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                মাল্টিপল সেট তৈরি
              </p>
              <p className="text-xs text-muted-foreground">
                সেট ক, খ, গ, ঘ স্বয়ংক্রিয়ভাবে শাফল করুন
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => runAction(onSaveAsTemplate)}
            className="w-full py-3 px-2 flex items-center gap-3 text-left active:bg-muted/40 rounded-xl transition-colors cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <BookmarkPlus className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                টেমপ্লেট হিসেবে সংরক্ষণ
              </p>
              <p className="text-xs text-muted-foreground">
                ভবিষ্যতের পরীক্ষার জন্য ব্লুপ্রিন্ট সংরক্ষণ করুন
              </p>
            </div>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
