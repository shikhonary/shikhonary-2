"use client"

import { Badge } from "@workspace/ui/components/badge"
import { QuestionAttachments } from "@workspace/ui/components/question-attachments"
import { RenderMath } from "@workspace/ui/components/render-math"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Trophy,
  XCircle,
} from "lucide-react"
import {
  OPTION_LETTERS,
  ROMAN_NUMERALS,
  type SubmitResult,
  resolveQuestionMedia,
  toBengaliDigits,
} from "./exam-runner-shared"

interface ExamResultViewProps {
  tenantName: string
  examTitle: string
  finalResult: SubmitResult
}

export function ExamResultView({
  tenantName,
  examTitle,
  finalResult,
}: ExamResultViewProps) {
  const result = finalResult.result

  return (
    <div className="flex-1 bg-background text-foreground py-6 sm:py-10 px-4 font-solaiman">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Top Submission Header Card */}
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-6 sm:p-8 text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/40 mx-auto flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold font-headline text-foreground">
              {finalResult.status === "AUTO_SUBMITTED"
                ? "সময় বা সতর্কতা সীমা পূর্ণ হওয়ায় পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়েছে"
                : finalResult.status === "DISQUALIFIED"
                ? "নিয়ম ভঙ্গের কারণে পরীক্ষাটি বাতিল হিসেবে নথিভুক্ত হয়েছে"
                : "আপনার পরীক্ষা সফলভাবে জমা হয়েছে!"}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-body">
              {tenantName} • {examTitle}
            </p>
          </div>
          {finalResult.submittedAt && (
            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-body bg-muted/40 px-3 py-1 rounded-full">
              <Clock className="w-3.5 h-3.5" />
              <span>
                জমার সময়:{" "}
                {new Date(finalResult.submittedAt).toLocaleString("bn-BD", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          )}
        </div>

        {/* Result Breakdown OR Held Confirmation */}
        {finalResult.showResultImmediately && result ? (
          <>
            {/* 4 KPI Stat Cards matching Design System */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4.5">
              <div className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between">
                <p className="text-xs font-medium text-muted-foreground font-body">
                  প্রাপ্ত নম্বর
                </p>
                <p className="text-xl sm:text-2xl font-bold font-headline text-primary mt-1.5">
                  {toBengaliDigits(result.score)} /{" "}
                  {toBengaliDigits(result.totalMarks)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-slate-100 dark:border-white/[0.05] font-body">
                  পাস নম্বর: {toBengaliDigits(result.passMarks)}
                </p>
              </div>

              <div className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between">
                <p className="text-xs font-medium text-muted-foreground font-body">
                  সঠিক উত্তর
                </p>
                <p className="text-xl sm:text-2xl font-bold font-headline text-emerald-600 dark:text-emerald-400 mt-1.5">
                  {toBengaliDigits(result.correctCount)}টি
                </p>
                <p className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-slate-100 dark:border-white/[0.05] font-body">
                  অনুত্তরিত: {toBengaliDigits(result.unansweredCount)}টি
                </p>
              </div>

              <div className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between">
                <p className="text-xs font-medium text-muted-foreground font-body">
                  ভুল উত্তর
                </p>
                <p className="text-xl sm:text-2xl font-bold font-headline text-rose-600 dark:text-rose-400 mt-1.5">
                  {toBengaliDigits(result.wrongCount)}টি
                </p>
                <p className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-slate-100 dark:border-white/[0.05] font-body">
                  সঠিক ও ভুলের তুলনা
                </p>
              </div>

              <div className="bg-card rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between">
                <p className="text-xs font-medium text-muted-foreground font-body">
                  ফলাফল অবস্থা
                </p>
                <div className="mt-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-bold font-headline border",
                      result.passed
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40"
                        : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
                    )}
                  >
                    {result.passed ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>{result.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}</span>
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-2 pt-2 border-t border-slate-100 dark:border-white/[0.05] font-body">
                  চূড়ান্ত মূল্যায়ন
                </p>
              </div>
            </div>

            {/* Rank Strip */}
            {result.rank !== null && (
              <div className="bg-card rounded-2xl border border-indigo-200/80 dark:border-indigo-800/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 flex items-center justify-center gap-2 text-sm font-body shadow-2xs">
                <Award className="w-5 h-5 text-primary shrink-0" />
                <span>
                  আপনার মেধাক্রম:{" "}
                  <strong className="text-primary font-headline text-base">
                    #{toBengaliDigits(result.rank)}
                  </strong>{" "}
                  (মোট {toBengaliDigits(result.totalParticipants)} জন অংশগ্রহণকারীর মধ্যে)
                </span>
              </div>
            )}

            {/* Security Event Log Notice */}
            {result.violationCount > 0 && (
              <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/40 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-body">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  পরীক্ষা চলাকালে {toBengaliDigits(result.tabSwitchCount)} বার পর্দা পরিবর্তন এবং মোট{" "}
                  {toBengaliDigits(result.violationCount)}টি নিরাপত্তা সতর্কতা নথিভুক্ত হয়েছে।
                </span>
              </div>
            )}

            {/* Top 10 Leaderboard (Desktop Table + Mobile Cards) */}
            {finalResult.showLeaderboard &&
              finalResult.leaderboard &&
              finalResult.leaderboard.length > 0 && (
                <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/60 dark:bg-white/[0.02] flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <h2 className="font-bold text-sm sm:text-base font-headline text-foreground">
                      মেধাতালিকা (শীর্ষ ১০)
                    </h2>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader className="bg-slate-50/70 dark:bg-card/70">
                        <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06]">
                          <TableHead className="px-6 py-3 font-bold text-xs text-muted-foreground font-headline">
                            মেধাক্রম
                          </TableHead>
                          <TableHead className="px-6 py-3 font-bold text-xs text-muted-foreground font-headline">
                            শিক্ষার্থীর নাম
                          </TableHead>
                          <TableHead className="px-6 py-3 font-bold text-xs text-muted-foreground text-right font-headline">
                            প্রাপ্ত নম্বর
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                        {finalResult.leaderboard.map((row) => (
                          <TableRow
                            key={`${row.rank}-${row.studentName}`}
                            className={cn(
                              row.isCurrentStudent && "bg-primary/[0.06] font-bold",
                            )}
                          >
                            <TableCell className="py-3.5 px-6 font-bold font-headline text-primary">
                              #{toBengaliDigits(row.rank)}
                            </TableCell>
                            <TableCell className="py-3.5 px-6 font-body text-sm">
                              {row.studentName}
                              {row.isCurrentStudent && (
                                <Badge className="ml-2 text-[10px] rounded-full bg-primary text-primary-foreground font-headline">
                                  আপনি
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="py-3.5 px-6 text-right font-bold font-headline">
                              {toBengaliDigits(row.score)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Leaderboard Cards */}
                  <div className="md:hidden p-3 space-y-2">
                    {finalResult.leaderboard.map((row) => (
                      <div
                        key={`${row.rank}-${row.studentName}`}
                        className={cn(
                          "rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden flex",
                          row.isCurrentStudent
                            ? "bg-primary/[0.06] border-primary/30"
                            : "bg-background/50",
                        )}
                      >
                        <div
                          className={cn(
                            "w-[3px] flex-shrink-0",
                            row.isCurrentStudent ? "bg-primary" : "bg-muted",
                          )}
                        />
                        <div className="flex-1 p-3 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold font-headline text-primary">
                              #{toBengaliDigits(row.rank)}
                            </span>
                            <span className="font-bold truncate font-body">
                              {row.studentName}
                            </span>
                            {row.isCurrentStudent && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-primary/15 text-primary font-bold">
                                আপনি
                              </span>
                            )}
                          </div>
                          <span className="font-bold font-headline text-foreground shrink-0">
                            {toBengaliDigits(row.score)} নম্বর
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Answer Key Review */}
            {finalResult.answerKey && finalResult.answerKey.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-bold text-base sm:text-lg font-headline text-foreground px-1">
                  উত্তরপত্র পর্যালোচনা ও সঠিক সমাধান
                </h2>

                {finalResult.answerKey.map((item) => {
                  const isAnswered = Boolean(item.selectedOption)
                  const isCorrect =
                    isAnswered &&
                    item.selectedOption?.trim() === item.correctAnswer.trim()
                  const { contextText, mediaAttachments } = resolveQuestionMedia(item)

                  return (
                    <div
                      key={item.number}
                      className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs overflow-hidden flex"
                    >
                      <div
                        className={cn(
                          "w-[3px] flex-shrink-0",
                          !isAnswered
                            ? "bg-muted"
                            : isCorrect
                            ? "bg-emerald-500"
                            : "bg-destructive",
                        )}
                      />

                      <div className="flex-1 p-4 sm:p-5 space-y-3 min-w-0 font-body text-xs sm:text-sm">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary font-bold font-headline text-xs">
                            প্রশ্ন #{toBengaliDigits(item.number)}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold font-headline border",
                              !isAnswered
                                ? "bg-muted text-muted-foreground border-border"
                                : isCorrect
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400",
                            )}
                          >
                            {!isAnswered
                              ? "অনুত্তরিত"
                              : isCorrect
                              ? "সঠিক উত্তর"
                              : "ভুল উত্তর"}
                          </span>
                        </div>

                        {contextText && (
                          <div className="text-xs text-foreground/90 bg-muted/30 p-3 rounded-r-xl border-l-2 border-primary whitespace-pre-wrap">
                            <span className="font-bold text-primary block mb-1 text-[11px] font-headline">
                              উদ্দীপক:
                            </span>
                            <RenderMath text={contextText.trim()} isMath={item.isMath} />
                          </div>
                        )}

                        {mediaAttachments.length > 0 && (
                          <QuestionAttachments
                            attachments={mediaAttachments}
                            isMath={item.isMath}
                            compact
                          />
                        )}

                        <div className="font-bold text-foreground font-headline text-sm sm:text-base">
                          <RenderMath text={item.question} isMath={item.isMath} />
                        </div>

                        {Array.isArray(item.statements) && item.statements.length > 0 && (
                          <div className="space-y-1 pl-3 border-l-2 border-primary/50 text-xs text-foreground/90">
                            {item.statements.map((stmt, sIdx) => (
                              <div key={sIdx} className="flex items-start gap-2">
                                <span className="font-mono font-bold text-primary shrink-0">
                                  {ROMAN_NUMERALS[sIdx] || `${sIdx + 1}.`}
                                </span>
                                <RenderMath text={stmt} isMath={item.isMath} />
                              </div>
                            ))}
                          </div>
                        )}

                        {Array.isArray(item.options) && item.options.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {item.options.map((opt, oIdx) => {
                              const letter =
                                OPTION_LETTERS[oIdx] ?? toBengaliDigits(oIdx + 1)
                              const isExpected =
                                opt.trim() === item.correctAnswer.trim()
                              const isChosen =
                                item.selectedOption?.trim() === opt.trim()

                              return (
                                <div
                                  key={oIdx}
                                  className={cn(
                                    "flex items-start gap-2 p-2.5 rounded-xl border text-xs",
                                    isExpected
                                      ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-semibold"
                                      : isChosen
                                      ? "bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-200 font-semibold"
                                      : "bg-muted/20 border-border/50 text-foreground/80",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-5 h-5 rounded flex items-center justify-center text-[11px] font-bold shrink-0 font-headline",
                                      isExpected
                                        ? "bg-emerald-600 text-white"
                                        : isChosen
                                        ? "bg-rose-600 text-white"
                                        : "bg-muted text-muted-foreground",
                                    )}
                                  >
                                    {letter}
                                  </span>
                                  <div className="flex-1 leading-snug">
                                    <RenderMath text={opt} isMath={item.isMath} />
                                  </div>
                                  {isExpected && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  )}
                                  {!isExpected && isChosen && (
                                    <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-3 text-xs pt-1">
                            <span>
                              আপনার উত্তর:{" "}
                              <strong
                                className={
                                  isCorrect ? "text-emerald-600" : "text-rose-600"
                                }
                              >
                                {item.selectedOption ?? "উত্তর দেওয়া হয়নি"}
                              </strong>
                            </span>
                            <span>
                              সঠিক উত্তর:{" "}
                              <strong className="text-emerald-600">
                                {item.correctAnswer}
                              </strong>
                            </span>
                          </div>
                        )}

                        {item.explanation && (
                          <div className="p-2.5 sm:p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                            <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                              <strong className="font-bold font-headline mr-1">
                                ব্যাখ্যা:
                              </strong>
                              <RenderMath
                                text={item.explanation}
                                isMath={item.isMath}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-6 sm:p-8 text-center space-y-2">
            <AlertTriangle className="w-7 h-7 text-amber-500 mx-auto" />
            <h2 className="text-base font-bold font-headline text-foreground">
              ফলাফল বর্তমানে সংরক্ষিত আছে
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto font-body">
              আপনার উত্তরপত্র সফলভাবে জমা দেওয়া হয়েছে। আপনার শিক্ষক ফলাফল প্রকাশ করলে নম্বর ও বিস্তারিত জানতে পারবেন।
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
