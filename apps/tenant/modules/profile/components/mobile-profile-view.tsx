"use client"

import React from "react"
import { GraduationCap, Save, Loader2 } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { ProfileFormSections } from "./profile-form-sections"
import type { ProfileSharedViewProps, ProfileTab } from "./profile-types"

const MOBILE_TABS: { id: ProfileTab; label: string }[] = [
  { id: "basic", label: "মৌলিক" },
  { id: "location", label: "ঠিকানা" },
  { id: "officials", label: "কর্মকর্তা" },
  { id: "branding", label: "লোগো" },
]

export const MobileProfileView: React.FC<ProfileSharedViewProps> = (props) => {
  const { activeTab, onTabChange, values, isSaving, isUploadingLogo, onSubmit } =
    props

  const displayName =
    values.nameBn || values.name || "প্রতিষ্ঠান প্রোফাইল"

  return (
    <form onSubmit={onSubmit} className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Mobile Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-10 rounded-xl bg-card border border-border/70 flex items-center justify-center shrink-0 overflow-hidden p-1">
            {values.logo ? (
              <img
                src={values.logo}
                alt={displayName}
                className="size-full object-contain"
              />
            ) : (
              <GraduationCap className="size-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-foreground truncate tracking-normal">
              {displayName}
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              প্রতিষ্ঠান প্রোফাইল ও সেটিংস
            </p>
          </div>
        </div>

        <Button
          type="submit"
          size="sm"
          disabled={isSaving || isUploadingLogo}
          className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 className="size-3.5 mr-1 animate-spin" />
          ) : (
            <Save className="size-3.5 mr-1" />
          )}
          <span>সংরক্ষণ</span>
        </Button>
      </header>

      {/* 2. Horizontally Scrollable 4-Tab Pill Strip */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x"
        role="tablist"
      >
        {MOBILE_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                isActive
                  ? "bg-primary/15 text-primary border-primary/30"
                  : "bg-card text-muted-foreground border-border/70"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* 3. Single Flat Hairline Form Surface */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        <ProfileFormSections {...props} />
      </section>

      {/* 4. Full-Width Bottom Save Button */}
      <Button
        type="submit"
        disabled={isSaving || isUploadingLogo}
        className="w-full h-11 rounded-xl text-xs font-semibold cursor-pointer"
      >
        {isSaving ? (
          <Loader2 className="size-4 mr-1.5 animate-spin" />
        ) : (
          <Save className="size-4 mr-1.5" />
        )}
        <span>পরিবর্তন সংরক্ষণ করুন</span>
      </Button>
    </form>
  )
}
