"use client"

import { QuestionAttachments, type QuestionAttachmentItemData } from "@workspace/ui/components/question-attachments"
import { RenderMath } from "@workspace/ui/components/render-math"
import { cn } from "@workspace/ui/lib/utils"
import { CheckCircle2 } from "lucide-react"
import { OPTION_PREFIXES, isCorrectOption } from "./exam-details-shared"

const ROMAN_NUMERALS = ["i.", "ii.", "iii.", "iv.", "v.", "vi.", "vii.", "viii."]

export interface ExamQuestionItem {
  id: string
  orderIndex: number
  marks: number
  question: string
  options: string[]
  statements: string[]
  isMath: boolean
  mcqType?: string
  questionUrl?: string | null
  correctAnswer: string
  attachments?: QuestionAttachmentItemData[]
}

interface ExamQuestionBodyProps {
  question: ExamQuestionItem
  compact?: boolean
}

export function ExamQuestionBody({
  question: q,
  compact = false,
}: ExamQuestionBodyProps) {
  const attachments = Array.isArray(q.attachments) ? q.attachments : []

  // Text / Passage attachment (উদ্দীপক) matching McqPickerCard
  const passageAttachment = attachments.find(
    (att) =>
      ((att.type || "").toUpperCase() === "PASSAGE" ||
        (att.type || "").toUpperCase() === "TEXT") &&
      Boolean(att.content?.trim()),
  )

  const combinedContext =
    q.mcqType === "COMBINED"
      ? attachments.find((att) => att.caption)?.caption
      : null

  const contextText = passageAttachment?.content || combinedContext

  // Remaining attachments: image, table, or caption/mixed media
  const mediaAttachments: QuestionAttachmentItemData[] = attachments.filter((att) => {
    if (att === passageAttachment && !att.url && !att.table && !att.caption) {
      return false
    }
    const t = (att.type || "").toUpperCase()
    if (t === "PASSAGE" && !att.url && !att.table) {
      return att !== passageAttachment && Boolean(att.content?.trim())
    }
    if (t === "TEXT" && !att.url && !att.table) {
      return att !== passageAttachment && Boolean(att.content?.trim() || att.caption)
    }
    return Boolean(att.url || att.table || att.caption || att.content || att.bottomContent)
  })

  // Fallback for direct questionUrl image if not already included in attachments
  if (
    q.questionUrl &&
    !mediaAttachments.some((att) => att.url === q.questionUrl)
  ) {
    mediaAttachments.unshift({
      id: `${q.id}-question-url`,
      type: "image",
      url: q.questionUrl,
    })
  }

  const isShortOptions =
    q.options.length <= 4 && q.options.every((opt) => opt.length < 35)

  return (
    <div className={cn("space-y-3 font-body", compact ? "text-xs" : "text-sm")}>
      {/* 1. Text / Stimulus Context (উদ্দীপক) */}
      {contextText && (
        <div className="text-xs text-foreground/90 bg-muted/30 dark:bg-white/[0.02] p-3 rounded-r-xl border-l-2 border-primary whitespace-pre-wrap">
          <span className="font-bold text-primary block mb-1 text-[11px] font-headline">
            উদ্দীপক:
          </span>
          <RenderMath text={contextText.trim()} isMath={q.isMath} />
        </div>
      )}

      {/* 2. Image, Table & Rich Attachments */}
      {mediaAttachments.length > 0 && (
        <div className="space-y-1.5">
          {!contextText && q.mcqType === "COMBINED" && (
            <span className="font-bold text-primary block text-[11px] font-headline">
              উদ্দীপক (চিত্র / ছক):
            </span>
          )}
          <QuestionAttachments
            attachments={mediaAttachments}
            isMath={q.isMath}
            compact={compact}
            imageClassName={compact ? "max-h-32" : "max-h-44"}
          />
        </div>
      )}

      {/* 3. Question Stem */}
      <div className="text-foreground font-semibold leading-relaxed">
        <RenderMath text={q.question} isMath={q.isMath} />
      </div>

      {/* 4. Statements for Multiple-Type MCQ (i. ii. iii.) */}
      {q.statements && q.statements.length > 0 && (
        <div className="space-y-1.5 pl-3 border-l-2 border-primary/50 py-1.5 bg-muted/15 dark:bg-white/[0.02] rounded-r-xl pr-3 text-xs sm:text-sm text-foreground/90">
          {q.statements.map((stmt, sIdx) => (
            <div key={sIdx} className="flex items-start gap-2">
              <span className="font-mono font-bold text-primary shrink-0">
                {ROMAN_NUMERALS[sIdx] || `${sIdx + 1}.`}
              </span>
              <div className="flex-1 leading-relaxed">
                <RenderMath text={stmt} isMath={q.isMath} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. Options */}
      <div
        className={cn(
          "grid pt-1 font-body",
          compact
            ? "gap-1.5 text-xs grid-cols-1"
            : cn(
                "gap-2.5 text-xs sm:text-sm",
                isShortOptions
                  ? "grid-cols-2 lg:grid-cols-4"
                  : "grid-cols-1 sm:grid-cols-2",
              ),
        )}
      >
        {q.options.map((opt, oIdx) => {
          const prefix = OPTION_PREFIXES[oIdx] || `${oIdx + 1}`
          const isCorrect = isCorrectOption(opt, oIdx, q.correctAnswer)

          return (
            <div
              key={oIdx}
              className={cn(
                "flex items-start gap-2 rounded-xl border transition-colors",
                compact ? "p-2 rounded-lg" : "p-3 gap-2.5",
                isCorrect
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-semibold shadow-2xs"
                  : compact
                  ? "bg-muted/20 border-border/50 text-foreground/85"
                  : "bg-card border-slate-200/70 dark:border-white/[0.06] text-foreground/85",
              )}
            >
              <span
                className={cn(
                  "w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 font-headline",
                  compact && "rounded text-[11px]",
                  isCorrect
                    ? "bg-emerald-600 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {prefix}
              </span>
              <div className="flex-1 leading-snug">
                <RenderMath text={opt} isMath={q.isMath} />
              </div>
              {isCorrect && (
                <CheckCircle2
                  className={cn(
                    "text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5",
                    compact ? "w-3.5 h-3.5" : "w-4 h-4",
                  )}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
