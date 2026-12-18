"use client";

import React from "react";
import Link from "next/link";
import { FileText, BookOpen, Globe, ScanLine } from "lucide-react";

const MOBILE_TOOLS = [
  {
    href: "/question-papers",
    label: "প্রশ্নপত্র",
    icon: FileText,
    tone: "bg-primary/10 text-primary border-primary/20",
  },
  {
    href: "/question-bank",
    label: "প্রশ্ন ব্যাংক",
    icon: BookOpen,
    tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  },
  {
    href: "/online-exam",
    label: "অনলাইন",
    icon: Globe,
    tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    href: "/omr-verifier",
    label: "OMR স্ক্যান",
    icon: ScanLine,
    tone: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
];

export const MobileStudioGrid: React.FC = () => {
  return (
    <section aria-label="দ্রুত টুলস" className="grid grid-cols-4 gap-2 w-full">
      {MOBILE_TOOLS.map((tool) => {
        const Icon = tool.icon;
        return (
          <Link
            key={tool.href}
            href={tool.href}
            className="min-w-0 rounded-xl border border-border/70 bg-card py-2.5 px-1.5 flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.97] transition-transform"
          >
            <div
              className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${tool.tone}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <span className="text-xs font-semibold text-foreground font-solaiman tracking-normal truncate max-w-full leading-tight">
              {tool.label}
            </span>
          </Link>
        );
      })}
    </section>
  );
};
