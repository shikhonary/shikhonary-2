"use client"

import React from "react"
import { cn } from "@workspace/ui/lib/utils"

export interface QuestionCardWrapperProps {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}

export const QuestionCardWrapper: React.FC<QuestionCardWrapperProps> = ({
  children,
  className,
  onClick,
}) => {
  return (
    <article
      onClick={onClick}
      className={cn(
        "rounded-2xl border border-border/70 bg-card p-0 select-none [&_img]:pointer-events-none",
        "transition-colors duration-200 hover:border-primary/45 flex flex-col justify-between overflow-hidden relative font-display",
        className
      )}
    >
      {children}
    </article>
  )
}
