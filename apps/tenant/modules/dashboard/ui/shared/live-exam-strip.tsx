"use client";

import React from "react";
import Link from "next/link";
import { Radio, Clock, ArrowRight } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardOnlineExam } from "./dashboard-types";

interface LiveExamStripProps {
  onlineExams: DashboardOnlineExam[];
}

export const LiveExamStrip: React.FC<LiveExamStripProps> = ({
  onlineExams,
}) => {
  // Prioritize any LIVE exam; otherwise check for a SCHEDULED exam within the next 24h
  const liveExam = onlineExams.find((exam) => exam.status === "LIVE");
  const nowMs = Date.now();
  const next24hMs = nowMs + 24 * 60 * 60 * 1000;

  const upcomingExam = !liveExam
    ? onlineExams.find((exam) => {
        if (exam.status !== "SCHEDULED" || !exam.startTime) return false;
        const startMs = new Date(exam.startTime).getTime();
        return startMs >= nowMs && startMs <= next24hMs;
      })
    : undefined;

  const targetExam = liveExam || upcomingExam;
  if (!targetExam) return null;

  const isLive = Boolean(liveExam);

  return (
    <Link
      href={`/online-exam/${targetExam.id}`}
      className={`group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 md:px-4 transition-colors ${
        isLive
          ? "border-emerald-500/30 bg-emerald-500/8 hover:bg-emerald-500/12"
          : "border-sky-500/30 bg-sky-500/8 hover:bg-sky-500/12"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold font-solaiman tracking-normal shrink-0 ${
            isLive
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              : "bg-sky-500/15 text-sky-700 dark:text-sky-400"
          }`}
        >
          {isLive ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              লাইভ
            </>
          ) : (
            <>
              <Clock className="h-3.5 w-3.5" />
              আসন্ন
            </>
          )}
        </span>

        <p className="text-xs md:text-sm font-bold text-foreground font-solaiman tracking-normal truncate">
          {targetExam.title}
        </p>

        <span className="hidden sm:inline text-xs text-muted-foreground font-body tracking-normal shrink-0">
          ·{" "}
          {isLive
            ? `${toBengaliDigits(targetExam.attemptCount)} জন অংশগ্রহণ`
            : `${toBengaliDigits(targetExam.durationMinutes)} মিনিট`}
        </span>
      </div>

      <span
        className={`inline-flex items-center gap-1 text-xs font-bold font-solaiman tracking-normal shrink-0 ${
          isLive
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-sky-700 dark:text-sky-400"
        }`}
      >
        <Radio className="h-3.5 w-3.5 hidden sm:inline" />
        <span>{isLive ? "মনিটর" : "বিস্তারিত"}</span>
        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
      </span>
    </Link>
  );
};
