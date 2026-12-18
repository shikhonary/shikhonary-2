"use client"

import React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"

export type ModalShellSize = "sm" | "md" | "lg" | "xl"
export type ModalShellTone = "default" | "primary" | "warning" | "destructive"

const SIZE_CLASSES: Record<ModalShellSize, string> = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-3xl",
}

const TONE_ICON_CLASSES: Record<ModalShellTone, string> = {
  default: "bg-muted/70 text-foreground border-border/70",
  primary: "bg-primary/15 text-primary border-primary/25",
  warning:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
  destructive: "bg-destructive/15 text-destructive border-destructive/25",
}

export interface ModalShellProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  tone?: ModalShellTone
  size?: ModalShellSize
  showCloseButton?: boolean
  headerExtra?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  bodyClassName?: string
  contentClassName?: string
}

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onOpenChange,
  title,
  description,
  icon,
  tone = "default",
  size = "sm",
  showCloseButton = true,
  headerExtra,
  footer,
  children,
  bodyClassName,
  contentClassName,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={showCloseButton}
        className={cn(
          "w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] max-h-[88dvh] flex flex-col p-0 gap-0 rounded-2xl border border-border/70 bg-card text-foreground overflow-hidden shadow-xl",
          SIZE_CLASSES[size],
          contentClassName
        )}
      >
        {/* 1. Header Band */}
        <DialogHeader className="px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60 bg-muted/20 text-left space-y-0 shrink-0">
          <div className="flex items-start justify-between gap-2.5 pr-6">
            <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
              {icon && (
                <div
                  className={cn(
                    "size-8 sm:size-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                    TONE_ICON_CLASSES[tone]
                  )}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0 space-y-0.5">
                <DialogTitle className="text-sm sm:text-base font-bold text-foreground tracking-normal leading-snug">
                  {title}
                </DialogTitle>
                {description && (
                  <DialogDescription className="text-xs text-muted-foreground leading-snug">
                    {description}
                  </DialogDescription>
                )}
              </div>
            </div>
            {headerExtra && <div className="shrink-0">{headerExtra}</div>}
          </div>
        </DialogHeader>

        {/* 2. Scrollable Body */}
        <div
          className={cn(
            "px-4 py-3 sm:px-5 sm:py-4 flex-1 min-h-0 overflow-y-auto text-sm text-foreground",
            bodyClassName
          )}
        >
          {children}
        </div>

        {/* 3. Footer Bar */}
        {footer && (
          <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-t border-border/60 bg-muted/15 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
