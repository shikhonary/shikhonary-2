"use client"

import React from "react"
import {
  GraduationCap,
  MapPin,
  User,
  Image as ImageIcon,
  Save,
  Loader2,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import { ProfileFormSections } from "./profile-form-sections"
import type { ProfileSharedViewProps, ProfileTab } from "./profile-types"

const DESKTOP_TABS: {
  id: ProfileTab
  label: string
  icon: React.ElementType
}[] = [
  { id: "basic", label: "মৌলিক তথ্য", icon: GraduationCap },
  { id: "location", label: "ঠিকানা ও যোগাযোগ", icon: MapPin },
  { id: "officials", label: "কর্মকর্তা ও স্বাক্ষর", icon: User },
  { id: "branding", label: "লোগো ও ব্র্যান্ডিং", icon: ImageIcon },
]

export const DesktopProfileView: React.FC<ProfileSharedViewProps> = (props) => {
  const { activeTab, onTabChange, values, isSaving, isUploadingLogo, onSubmit } =
    props

  const displayName =
    values.nameBn || values.name || "আপনার শিক্ষা প্রতিষ্ঠান"
  const locationLine = [values.upazilaName, values.districtName]
    .filter(Boolean)
    .join(", ")

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-6 max-w-7xl mx-auto w-full min-w-0"
    >
      {/* 1. Editorial Header */}
      <header className="flex items-center justify-between gap-4 pb-1">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="size-11 rounded-2xl bg-card border border-border/70 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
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
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground truncate tracking-normal">
                {displayName}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/25 shrink-0">
                <ShieldCheck className="size-3.5" />
                <span>সক্রিয় প্রতিষ্ঠান</span>
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              প্রতিষ্ঠানের পরিচয়, ঠিকানা, কর্মকর্তা ও ব্র্যান্ডিং ব্যবস্থাপনা
            </p>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isSaving || isUploadingLogo}
          className="h-10 px-5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 className="size-4 mr-1.5 animate-spin" />
          ) : (
            <Save className="size-4 mr-1.5" />
          )}
          <span>সংরক্ষণ করুন</span>
        </Button>
      </header>

      {/* 2. 2-Column Settings Studio (3 / 9 cols, items-stretch) */}
      <div className="grid grid-cols-12 gap-6 items-stretch">
        {/* Left Sticky Rail: Vertical Nav + Live Paper Header Preview */}
        <aside className="col-span-3 min-w-0">
          <div className="sticky top-20 z-20 space-y-4">
            {/* Vertical Navigation */}
            <nav
              aria-label="প্রোফাইল সেটিংস বিভাগ"
              className="rounded-2xl border border-border/70 bg-card p-1.5 space-y-0.5"
            >
              {DESKTOP_TABS.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-left ${
                      isActive
                        ? "bg-primary/12 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                )
              })}
            </nav>

            {/* Live Question-Paper Header Preview */}
            <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border/60 bg-muted/20">
                <p className="text-xs font-semibold text-muted-foreground">
                  প্রশ্নপত্র হেডার প্রিভিউ
                </p>
              </div>
              <div className="p-4 text-center space-y-1.5">
                {values.logo && (
                  <div className="size-10 mx-auto rounded-lg overflow-hidden flex items-center justify-center">
                    <img
                      src={values.logo}
                      alt=""
                      className="size-full object-contain"
                    />
                  </div>
                )}
                <p className="text-sm font-bold text-foreground leading-snug break-words">
                  {displayName}
                </p>
                {(locationLine || values.establishedYear) && (
                  <p className="text-xs text-muted-foreground leading-snug">
                    {[
                      locationLine,
                      values.establishedYear
                        ? `স্থাপিত: ${toBengaliDigits(values.establishedYear)}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                )}
                <div className="pt-2 mt-2 border-t border-dashed border-border/70 flex items-center justify-between text-xs text-muted-foreground">
                  <span>সময়: ২ ঘণ্টা ৩০ মি.</span>
                  <span>পূর্ণমান: ১০০</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right: Single Flat Form Surface */}
        <section className="col-span-9 min-w-0">
          <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
            <ProfileFormSections {...props} />

            {/* Clean Footer Save Bar */}
            <div className="px-6 py-4 border-t border-border/60 bg-muted/15 flex items-center justify-between gap-4">
              <p className="text-xs text-muted-foreground">
                পরিবর্তনগুলো সংরক্ষণ করলে তা তাৎক্ষণিকভাবে নতুন প্রশ্নপত্রে
                প্রতিফলিত হবে।
              </p>
              <Button
                type="submit"
                disabled={isSaving || isUploadingLogo}
                className="h-9 px-4 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Save className="size-3.5 mr-1.5" />
                )}
                <span>সংরক্ষণ করুন</span>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </form>
  )
}
