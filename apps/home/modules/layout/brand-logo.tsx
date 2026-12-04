import React from "react";
import Image from "next/image";
import { cn } from "@workspace/ui/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 rounded-lg",
  md: "h-10 w-10 rounded-xl",
  lg: "h-11 w-11 rounded-xl",
} as const;

/** Renders the official Shikhonary brand mark from /Logo.jpg inside a crisp framed badge. */
export function BrandLogo({
  size = "md",
  priority = false,
  className,
}: BrandLogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-border/80 bg-white shadow-2xs",
        SIZE_CLASSES[size],
        className
      )}
    >
      <Image
        src="/Logo.jpg"
        alt="শিখনারী লোগো"
        width={88}
        height={88}
        priority={priority}
        className="h-full w-full object-cover scale-[1.42]"
      />
    </span>
  );
}
