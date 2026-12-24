"use client"

import * as React from "react"
import { useMemo } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"

const UNDERLINE_TAG_RE = /<u>([\s\S]*?)<\/u>/i
const UNDERLINE_MD_RE = /(?<!_)__(?!_|\s)([^_\n]+?)(?<!\s)__(?!_)/
const UNDERLINE_COMBINED_GLOBAL_RE =
  /<u>([\s\S]*?)<\/u>|(?<!_)__(?!_|\s)([^_\n]+?)(?<!\s)__(?!_)/gi

export function hasUnderlineSyntax(text?: string | null): boolean {
  if (!text || typeof text !== "string") return false
  return UNDERLINE_TAG_RE.test(text) || UNDERLINE_MD_RE.test(text)
}

/**
 * Wraps or unwraps the selected text range with `<u>...</u>` tags.
 */
export function toggleUnderlineInText(
  value: string,
  selectionStart: number,
  selectionEnd: number
): { nextValue: string; nextStart: number; nextEnd: number } {
  const start = Math.max(0, Math.min(selectionStart, value.length))
  const end = Math.max(start, Math.min(selectionEnd, value.length))
  const selected = value.slice(start, end)

  // Case 1: Selected text itself is wrapped in <u>...</u>
  if (/^<u>[\s\S]*<\/u>$/i.test(selected)) {
    const inner = selected.slice(3, -4)
    const nextValue = value.slice(0, start) + inner + value.slice(end)
    return { nextValue, nextStart: start, nextEnd: start + inner.length }
  }

  // Case 2: Selection is immediately surrounded by <u> and </u>
  const before = value.slice(0, start)
  const after = value.slice(end)
  if (/<u>$/i.test(before) && /^<\/u>/i.test(after)) {
    const nextValue = before.slice(0, -3) + selected + after.slice(4)
    const nextStart = start - 3
    return { nextValue, nextStart, nextEnd: nextStart + selected.length }
  }

  // Case 3: Wrap selection (or insert empty <u></u> at caret)
  const wrapped = `<u>${selected}</u>`
  const nextValue = before + wrapped + after
  if (selected.length === 0) {
    return { nextValue, nextStart: start + 3, nextEnd: start + 3 }
  }
  return {
    nextValue,
    nextStart: start + 3,
    nextEnd: start + 3 + selected.length,
  }
}

function renderTextWithUnderlines(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  const regex = new RegExp(UNDERLINE_COMBINED_GLOBAL_RE.source, "gi")
  let lastIndex = 0
  let match: RegExpExecArray | null
  let keyIdx = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const underlinedContent = match[1] ?? match[2] ?? ""
    nodes.push(
      <u
        key={`u-${keyIdx++}`}
        className="underline underline-offset-4 decoration-[1.25px]"
      >
        {underlinedContent}
      </u>
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

export interface RenderMathProps {
  text?: string | null
  isMath?: boolean
  className?: string
  as?: React.ElementType
}

export function RenderMath({
  text,
  isMath,
  className = "",
  as: Component = "span",
}: RenderMathProps) {
  // Normalize escaped newlines "\\n" and "\\r\\n" -> "\n"
  const normalizedText =
    typeof text === "string"
      ? text.replace(/\\r\\n/g, "\n").replace(/\\n(?![a-zA-Z])/g, "\n").replace(/\r\n/g, "\n")
      : ""

  // If isMath is not explicitly false, auto-detect LaTeX math delimiters ($, $$, \(, \[)
  const hasMathDelimiters =
    normalizedText.length > 0 &&
    (/\$[^$\n]+\$/.test(normalizedText) ||
      /\$\$[\s\S]*?\$\$/.test(normalizedText) ||
      /\\\([\s\S]*?\\\)/.test(normalizedText) ||
      /\\\[[\s\S]*?\\\]/.test(normalizedText))

  const shouldRenderMath =
    normalizedText.length > 0 &&
    (isMath !== undefined ? isMath || hasMathDelimiters : hasMathDelimiters)

  const htmlContent = useMemo(() => {
    if (!shouldRenderMath) return ""
    try {
      const mathTokens: string[] = []
      const pushMathToken = (renderedHtml: string) => {
        const idx = mathTokens.length
        mathTokens.push(renderedHtml)
        return `@@SHIKHONARY_MATH_${idx}@@`
      }

      // 1. Replace \[...\] and $$...$$ (display mode math) with tokens
      let result = normalizedText
        .replace(/\\\[([\s\S]*?)\\\]/g, (_: string, expr: string) => {
          try {
            return pushMathToken(
              katex.renderToString(expr.trim(), {
                displayMode: true,
                throwOnError: false,
              })
            )
          } catch {
            return `\\[${expr}\\]`
          }
        })
        .replace(/\$\$([\s\S]*?)\$\$/g, (_: string, expr: string) => {
          try {
            return pushMathToken(
              katex.renderToString(expr.trim(), {
                displayMode: true,
                throwOnError: false,
              })
            )
          } catch {
            return `$$${expr}$$`
          }
        })

      // 2. Replace \(...\) and $...$ (inline math) with tokens
      result = result
        .replace(/\\\(([\s\S]*?)\\\)/g, (_: string, expr: string) => {
          try {
            return pushMathToken(
              katex.renderToString(expr.trim(), {
                displayMode: false,
                throwOnError: false,
              })
            )
          } catch {
            return `\\(${expr}\\)`
          }
        })
        .replace(/\$([^$\n]+?)\$/g, (_: string, expr: string) => {
          try {
            return pushMathToken(
              katex.renderToString(expr.trim(), {
                displayMode: false,
                throwOnError: false,
              })
            )
          } catch {
            return `$${expr}$`
          }
        })

      // 3. Render underline syntax (<u>...</u> or __...__) outside math tokens
      result = result.replace(
        new RegExp(UNDERLINE_COMBINED_GLOBAL_RE.source, "gi"),
        (_: string, tagInner?: string, mdInner?: string) => {
          const inner = tagInner ?? mdInner ?? ""
          return `<u class="underline underline-offset-4 decoration-[1.25px]">${inner}</u>`
        }
      )

      // 4. Convert newlines to <br /> tags for HTML rendering
      result = result.replace(/\n/g, "<br />")

      // 5. Restore KaTeX HTML tokens
      result = result.replace(
        /@@SHIKHONARY_MATH_(\d+)@@/g,
        (_: string, idxStr: string) => mathTokens[Number(idxStr)] ?? ""
      )

      return result
    } catch {
      return normalizedText
    }
  }, [normalizedText, shouldRenderMath])

  if (!text) return null

  if (!shouldRenderMath) {
    if (hasUnderlineSyntax(normalizedText)) {
      return (
        <Component className={`whitespace-pre-wrap ${className}`}>
          {renderTextWithUnderlines(normalizedText)}
        </Component>
      )
    }
    return (
      <Component className={`whitespace-pre-wrap ${className}`}>
        {normalizedText}
      </Component>
    )
  }

  return (
    <Component
      className={`katex-container whitespace-pre-wrap ${className}`}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  )
}
