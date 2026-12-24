"use client"

import React from "react"
import { useQuery } from "@tanstack/react-query"
import { Check, ChevronsUpDown } from "lucide-react"
import { trpc } from "@/trpc/client"
import { useTenant } from "@/modules/layout/ui/components/tenant-provider"
import { TenantLogo } from "@/modules/layout/ui/components/tenant-logo"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

function buildTenantUrl(target: {
  slug: string
  subdomain?: string | null
  customDomain?: string | null
}): string {
  if (typeof window === "undefined") return "/"

  if (target.customDomain) {
    return `${window.location.protocol}//${target.customDomain}/`
  }

  const sub = target.subdomain || target.slug
  const { protocol, hostname, port } = window.location
  const portSuffix = port ? `:${port}` : ""

  // Handle localhost subdomains (e.g. school-a.localhost:3001 or localhost:3001)
  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return `${protocol}//${sub}.localhost${portSuffix}/`
  }

  const envBase =
    process.env.NEXT_PUBLIC_TENANT_URL || process.env.NEXT_PUBLIC_APP_URL
  if (envBase) {
    try {
      const baseHost = new URL(envBase).hostname.replace(/^www\./, "")
      return `${protocol}//${sub}.${baseHost}${portSuffix}/`
    } catch {
      // fall through to hostname derivation
    }
  }

  const parts = hostname.split(".")
  const rootDomain = parts.length >= 3 ? parts.slice(-2).join(".") : hostname
  return `${protocol}//${sub}.${rootDomain}${portSuffix}/`
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: "প্রতিষ্ঠান প্রধান",
  ADMIN: "অ্যাডমিন",
  TEACHER: "শিক্ষক",
  OPERATOR: "অপারেটর",
}

export const TenantSwitcher: React.FC = () => {
  const { tenant } = useTenant()
  const { data: tenants } = useQuery({
    ...trpc.tenant.myTenants.queryOptions(),
    staleTime: 5 * 60 * 1000,
  })

  const hasMultipleTenants = (tenants?.length ?? 0) > 1

  const triggerContent = (
    <div className="flex items-center gap-2.5 min-w-0 flex-1">
      <div className="size-9 rounded-xl overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 p-1">
        <TenantLogo src={tenant.logo} alt={tenant.name} />
      </div>
      <div className="min-w-0 flex-1 text-left">
        <h1
          className="text-sm font-bold text-foreground leading-tight truncate tracking-normal"
          title={tenant.nameBn || tenant.name}
        >
          {tenant.nameBn || tenant.name}
        </h1>
        <p className="text-xs text-muted-foreground leading-tight truncate mt-0.5">
          শিখনারী পোর্টাল
        </p>
      </div>
      {hasMultipleTenants && (
        <ChevronsUpDown className="size-3.5 text-muted-foreground shrink-0" />
      )}
    </div>
  )

  if (!hasMultipleTenants) {
    return triggerContent
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 min-w-0 flex-1 rounded-xl p-1 -ml-1 hover:bg-muted/60 transition-colors cursor-pointer focus:outline-none"
          title="প্রতিষ্ঠান পরিবর্তন করুন"
        >
          {triggerContent}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
          আপনার প্রতিষ্ঠানসমূহ ({tenants?.length})
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {tenants?.map((item) => {
          const isCurrent = item.id === tenant.id
          return (
            <DropdownMenuItem
              key={item.id}
              className="flex items-center gap-2.5 py-2 cursor-pointer"
              onClick={() => {
                if (isCurrent) return
                window.location.href = buildTenantUrl(item)
              }}
            >
              <div className="size-7 rounded-lg overflow-hidden shrink-0 border border-border/70 flex items-center justify-center bg-muted/40 p-0.5">
                <TenantLogo src={item.logo} alt={item.name} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">
                  {item.nameBn || item.name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {ROLE_LABELS[item.role] || item.role}
                </p>
              </div>
              {isCurrent && <Check className="size-3.5 text-primary shrink-0" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
