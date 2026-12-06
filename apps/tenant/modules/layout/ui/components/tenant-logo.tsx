"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@workspace/ui/lib/utils";

const DEFAULT_TENANT_LOGO = "/Logo.jpg";

interface TenantLogoProps {
  src?: string | null;
  alt: string;
  className?: string;
}

/**
 * Renders the tenant's logo image and falls back to `/Logo.jpg` from `public/`
 * when no tenant image URL is configured or the configured image fails to load.
 */
export function TenantLogo({
  src,
  alt,
  className,
}: TenantLogoProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const customSrc = !hasError && src?.trim() ? src.trim() : null;

  if (!customSrc) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-white p-0.5">
        <Image
          src={DEFAULT_TENANT_LOGO}
          alt={alt}
          width={96}
          height={96}
          priority
          className={cn(
            "h-full w-full object-contain contrast-[1.06] saturate-[1.08]",
            className
          )}
        />
      </span>
    );
  }

  return (
    <img
      src={customSrc}
      alt={alt}
      className={cn("h-full w-full object-cover", className)}
      onError={() => setHasError(true)}
    />
  );
}
