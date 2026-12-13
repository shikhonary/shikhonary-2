"use client"

import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"
import { RenderMath } from "@workspace/ui/components/render-math"

export interface QuestionAttachmentTableData {
  headers?: (string | number)[]
  rows?: (string | number)[][]
  columns?: { label: string; align?: "left" | "center" | "right" }[]
  [key: string]: any
}

export interface QuestionAttachmentItemData {
  id?: string
  type?: string | null
  caption?: string | null
  content?: string | null
  url?: string | null
  table?: QuestionAttachmentTableData | any
  bottomContent?: string | null
  tableBorder?: boolean | null
  position?: number | null
}

export type QuestionAttachmentTextRenderer = (params: {
  text: string
  itemKey: string
  isMath?: boolean
  singleLine?: boolean
  disableStyleToolbar?: boolean
  className?: string
}) => React.ReactNode

export const QuestionAttachmentTextRendererContext =
  React.createContext<QuestionAttachmentTextRenderer | null>(null)

export type QuestionAttachmentImageRenderer = (params: {
  src: string
  alt: string
  itemKey: string
  compact?: boolean
  imageClassName?: string
}) => React.ReactNode

export const QuestionAttachmentImageRendererContext =
  React.createContext<QuestionAttachmentImageRenderer | null>(null)

export interface QuestionAttachmentsProps {
  attachments?: QuestionAttachmentItemData[] | null
  isMath?: boolean
  className?: string
  imageClassName?: string
  compact?: boolean
  itemKeyPrefix?: string
}

/**
 * Normalizes table data from JSON or object into a standard { headers, rows } structure.
 */
export function normalizeTableData(rawTable: any): {
  headers: string[]
  rows: string[][]
} | null {
  if (!rawTable) return null

  let parsed = rawTable
  if (typeof rawTable === "string") {
    try {
      parsed = JSON.parse(rawTable)
    } catch {
      return null
    }
  }

  if (!parsed || typeof parsed !== "object") return null

  // Format 1: { headers: [...], rows: [[...]] }
  if (Array.isArray(parsed.rows)) {
    const headers = Array.isArray(parsed.headers)
      ? parsed.headers.map((h: any) => String(h ?? ""))
      : []
    const rows = parsed.rows.map((row: any) =>
      Array.isArray(row) ? row.map((cell: any) => String(cell ?? "")) : [String(row ?? "")]
    )
    return { headers, rows }
  }

  // Format 2: Array of arrays [ [...headers], [...row1] ] or just rows
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return null

    if (Array.isArray(parsed[0])) {
      // 2D Array
      return {
        headers: parsed[0].map((h: any) => String(h ?? "")),
        rows: parsed.slice(1).map((r: any) =>
          Array.isArray(r) ? r.map((c: any) => String(c ?? "")) : [String(r ?? "")]
        ),
      }
    }

    if (typeof parsed[0] === "object" && parsed[0] !== null) {
      // Array of objects [{ colA: 1, colB: 2 }]
      const headers = Object.keys(parsed[0])
      const rows = parsed.map((obj: any) =>
        headers.map((k) => String(obj?.[k] ?? ""))
      )
      return { headers, rows }
    }
  }

  return null
}

export function QuestionAttachmentItem({
  attachment,
  isMath = false,
  className,
  imageClassName,
  compact = false,
  itemKeyPrefix,
  attachmentIndex = 0,
}: {
  attachment: QuestionAttachmentItemData
  isMath?: boolean
  className?: string
  imageClassName?: string
  compact?: boolean
  itemKeyPrefix?: string
  attachmentIndex?: number
}) {
  const customTextRenderer = React.useContext(QuestionAttachmentTextRendererContext)
  const customImageRenderer = React.useContext(QuestionAttachmentImageRendererContext)
  const attBaseKey = `${itemKeyPrefix ? `${itemKeyPrefix}-` : ""}att-${attachment.id || attachmentIndex}`
  const renderText = (
    text: string,
    fieldKey: string,
    opts?: { singleLine?: boolean; disableStyleToolbar?: boolean; className?: string }
  ) => {
    if (customTextRenderer) {
      return customTextRenderer({
        text,
        itemKey: `${attBaseKey}-${fieldKey}`,
        isMath,
        singleLine: opts?.singleLine,
        disableStyleToolbar: opts?.disableStyleToolbar,
        className: opts?.className,
      })
    }
    return <RenderMath text={text} isMath={isMath} />
  }
  const type = (attachment.type || "").toLowerCase()
  const hasUrl = Boolean(attachment.url && attachment.url !== "text-context")
  const isTable = type === "table" || (Boolean(attachment.table) && !hasUrl)
  const isImage =
    type === "image" ||
    type === "img" ||
    (hasUrl && !isTable && type !== "text" && type !== "passage" && type !== "context") ||
    Boolean(hasUrl && /\.(jpeg|jpg|gif|png|webp|svg)($|\?)/i.test(attachment.url!))
  const isText = type === "text" || type === "passage" || type === "context" || (!isImage && !isTable)

  const tableData = isTable && attachment.table ? normalizeTableData(attachment.table) : null
  const hasBorder = attachment.tableBorder ?? true

  const hasAnyContent = Boolean(
    attachment.caption ||
    attachment.content ||
    (isImage && attachment.url) ||
    (isTable && tableData) ||
    attachment.bottomContent
  )

  if (!hasAnyContent) return null

  return (
    <div
      className={cn(
        "space-y-0.5 w-full max-w-full",
        className
      )}
    >
      {/* 1. Attachment Caption (Top) */}
      {attachment.caption && (
        <div
          className={cn(
            "font-semibold text-foreground mb-0.5",
            compact && "text-xs"
          )}
        >
          {renderText(attachment.caption.trim(), "caption")}
        </div>
      )}

      {/* 2. Attachment Content */}
      {attachment.content && (
        <div
          className={cn(
            "text-foreground whitespace-pre-wrap",
            isText && "text-justify",
            compact && "text-xs"
          )}
        >
          {renderText(attachment.content.trim(), "content", {
            className: isText ? "text-justify" : undefined,
          })}
        </div>
      )}

      {/* 3. Image (if present) */}
      {isImage && attachment.url && attachment.url !== "text-context" && (
        customImageRenderer && !compact ? (
          customImageRenderer({
            src: attachment.url,
            alt: attachment.caption || "Question Attachment",
            itemKey: `${attBaseKey}-img`,
            compact,
            imageClassName,
          })
        ) : (
          <div className="relative group/att-img inline-block my-0">
            <img
              src={attachment.url}
              alt={attachment.caption || "Question Attachment"}
              className={cn(
                "rounded-md border border-foreground/40 object-contain bg-muted/20 block",
                compact ? "max-h-16" : "max-h-24",
                imageClassName
              )}
            />
          </div>
        )
      )}

      {/* 4. Table (if present) */}
      {isTable && tableData && tableData.rows.length > 0 && (
        <div className="overflow-x-auto w-full my-0.5 p-px">
          <table
            className={cn(
              "w-full text-left border-collapse",
              compact && "text-xs",
              hasBorder ? "border border-foreground" : "border-b border-foreground"
            )}
            style={compact ? undefined : { fontSize: "inherit", lineHeight: "inherit" }}
          >
            {tableData.headers.length > 0 && (
              <thead className="bg-muted/40 font-semibold text-foreground">
                <tr>
                  {tableData.headers.map((header, idx) => (
                    <th
                      key={idx}
                      className={cn(
                        compact ? "px-1.5 py-px text-[10px]" : "px-2 py-0.5",
                        hasBorder ? "border border-foreground" : "border-b border-foreground font-bold"
                      )}
                      style={compact ? undefined : { fontSize: "inherit", lineHeight: "inherit" }}
                    >
                      {renderText(header, `th-${idx}`, { singleLine: true, disableStyleToolbar: true })}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {tableData.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/20 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={cn(
                        compact ? "px-1.5 py-px text-[10px]" : "px-2 py-0.5 text-foreground",
                        hasBorder ? "border border-foreground" : "border-b border-foreground/60"
                      )}
                      style={compact ? undefined : { fontSize: "inherit", lineHeight: "inherit" }}
                    >
                      {renderText(cell, `td-${rIdx}-${cIdx}`, { singleLine: true, disableStyleToolbar: true })}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. Attachment Bottom Content / Bottom Caption (End) */}
      {attachment.bottomContent && (
        <div
          className={cn(
            "text-foreground font-medium italic whitespace-pre-wrap mt-0.5 mb-0",
            compact && "text-[11px]"
          )}
        >
          {renderText(attachment.bottomContent.trim(), "bottom")}
        </div>
      )}
    </div>
  )
}

export function QuestionAttachments({
  attachments,
  isMath = false,
  className,
  imageClassName,
  compact = false,
  itemKeyPrefix,
}: QuestionAttachmentsProps) {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return null
  }

  const sorted = [...attachments].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  )

  return (
    <div className={cn("flex flex-col gap-0.5 w-full my-0", className)}>
      {sorted.map((att, idx) => (
        <QuestionAttachmentItem
          key={att.id || idx}
          attachment={att}
          isMath={isMath}
          imageClassName={imageClassName}
          compact={compact}
          itemKeyPrefix={itemKeyPrefix}
          attachmentIndex={idx}
        />
      ))}
    </div>
  )
}
