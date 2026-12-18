"use client"

import React from "react"
import {
  Building2,
  Calendar,
  Mail,
  Phone,
  Globe,
  Upload,
  Loader2,
  Trash2,
  Image as ImageIcon,
  User,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Progress } from "@workspace/ui/components/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { ProfileSharedViewProps } from "./profile-types"

export const ProfileFormSections: React.FC<
  Omit<ProfileSharedViewProps, "onTabChange" | "onSubmit">
> = ({
  activeTab,
  values,
  onFieldChange,
  divisions,
  districts,
  upazilas,
  unions,
  onDivisionChange,
  onDistrictChange,
  onUpazilaChange,
  onUnionChange,
  isSaving,
  isUploadingLogo,
  logoUploadProgress,
  isLogoDragging,
  onLogoDraggingChange,
  logoInputRef,
  onLogoFiles,
  onClearLogo,
}) => {
  if (activeTab === "basic") {
    return (
      <div className="divide-y divide-border/60">
        <div className="px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-foreground tracking-normal">
            মৌলিক ও অ্যাকাডেমিক তথ্য
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            প্রতিষ্ঠানের নাম ও প্রতিষ্ঠা সাল প্রশ্নপত্রের হেডারে স্বয়ংক্রিয়ভাবে
            ব্যবহৃত হবে
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                প্রতিষ্ঠানের নাম (ইংরেজি){" "}
                <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Building2 className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.name}
                  onChange={(e) => onFieldChange("name", e.target.value)}
                  required
                  disabled={isSaving}
                  placeholder="e.g. Dhaka Residential Model College"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                প্রতিষ্ঠানের নাম (বাংলা)
              </Label>
              <div className="relative">
                <Building2 className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.nameBn}
                  onChange={(e) => onFieldChange("nameBn", e.target.value)}
                  disabled={isSaving}
                  placeholder="যেমন: ঢাকা রেসিডেন্সিয়াল মডেল কলেজ"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5 max-w-xs">
            <Label className="text-xs font-semibold text-foreground">
              প্রতিষ্ঠার সাল
            </Label>
            <div className="relative">
              <Calendar className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                value={values.establishedYear}
                onChange={(e) =>
                  onFieldChange("establishedYear", e.target.value)
                }
                disabled={isSaving}
                placeholder="যেমন: ১৯৬০"
                className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              প্রতিষ্ঠান পরিচিতি (ঐচ্ছিক)
            </Label>
            <Textarea
              value={values.description}
              onChange={(e) => onFieldChange("description", e.target.value)}
              disabled={isSaving}
              rows={3}
              placeholder="প্রতিষ্ঠানের সংক্ষিপ্ত বিবরণ, লক্ষ্য বা মূলমন্ত্র লিখুন..."
              className="rounded-xl bg-background border-border/70 text-xs sm:text-sm resize-none"
            />
          </div>
        </div>
      </div>
    )
  }

  if (activeTab === "location") {
    return (
      <div className="divide-y divide-border/60">
        <div className="px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-foreground tracking-normal">
            ঠিকানা ও যোগাযোগ
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            প্রতিষ্ঠানের ইমেইল, ফোন নম্বর ও প্রশাসনিক অবস্থান নির্ধারণ করুন
          </p>
        </div>

        {/* Contact Details */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground">
            যোগাযোগের তথ্য
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                অফিশিয়াল ইমেইল
              </Label>
              <div className="relative">
                <Mail className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="email"
                  value={values.email}
                  onChange={(e) => onFieldChange("email", e.target.value)}
                  disabled={isSaving}
                  placeholder="info@school.edu.bd"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                ফোন নম্বর
              </Label>
              <div className="relative">
                <Phone className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.phone}
                  onChange={(e) => onFieldChange("phone", e.target.value)}
                  disabled={isSaving}
                  placeholder="০১৭xxxxxxxx"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                ওয়েবসাইট (ঐচ্ছিক)
              </Label>
              <div className="relative">
                <Globe className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.website}
                  onChange={(e) => onFieldChange("website", e.target.value)}
                  disabled={isSaving}
                  placeholder="https://school.edu.bd"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Administrative Location */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground">
            প্রশাসনিক ঠিকানা
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                বিভাগ
              </Label>
              <Select
                value={values.divisionId}
                onValueChange={onDivisionChange}
                disabled={isSaving}
              >
                <SelectTrigger className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm">
                  <SelectValue placeholder="বিভাগ নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {divisions.map((div) => (
                    <SelectItem key={div.id} value={div.id}>
                      {div.nameBn || div.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                জেলা
              </Label>
              <Select
                value={values.districtId}
                onValueChange={onDistrictChange}
                disabled={isSaving || !values.divisionId}
              >
                <SelectTrigger className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm">
                  <SelectValue placeholder="জেলা নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((dist) => (
                    <SelectItem key={dist.id} value={dist.id}>
                      {dist.nameBn || dist.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                উপজেলা / থানা
              </Label>
              <Select
                value={values.upazilaId}
                onValueChange={onUpazilaChange}
                disabled={isSaving || !values.districtId}
              >
                <SelectTrigger className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm">
                  <SelectValue placeholder="উপজেলা নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {upazilas.map((upz) => (
                    <SelectItem key={upz.id} value={upz.id}>
                      {upz.nameBn || upz.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                ইউনিয়ন / পৌরসভা
              </Label>
              <Select
                value={values.unionId}
                onValueChange={onUnionChange}
                disabled={isSaving || !values.upazilaId}
              >
                <SelectTrigger className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm">
                  <SelectValue placeholder="ইউনিয়ন নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {unions.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.nameBn || u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (activeTab === "officials") {
    return (
      <div className="divide-y divide-border/60">
        <div className="px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-foreground tracking-normal">
            কর্মকর্তা ও ডিজিটাল স্বাক্ষর
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            অধ্যক্ষ ও উপাধ্যক্ষের নাম ও স্বাক্ষরের তথ্য প্রবেশপত্র ও রিপোর্টে
            ব্যবহৃত হয়
          </p>
        </div>

        {/* Principal */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground">
            অধ্যক্ষ / প্রধান শিক্ষক
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                অধ্যক্ষ / প্রধান শিক্ষকের নাম
              </Label>
              <div className="relative">
                <User className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.principalName}
                  onChange={(e) =>
                    onFieldChange("principalName", e.target.value)
                  }
                  disabled={isSaving}
                  placeholder="যেমন: প্রফেসর মো. আব্দুর রহমান"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                ডিজিটাল স্বাক্ষর লিংক (ঐচ্ছিক)
              </Label>
              <Input
                value={values.principalSignature}
                onChange={(e) =>
                  onFieldChange("principalSignature", e.target.value)
                }
                disabled={isSaving}
                placeholder="https://..."
                className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* Vice Principal */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground">
            উপাধ্যক্ষ / সহকারী প্রধান শিক্ষক
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                উপাধ্যক্ষের নাম
              </Label>
              <div className="relative">
                <User className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={values.vicePrincipalName}
                  onChange={(e) =>
                    onFieldChange("vicePrincipalName", e.target.value)
                  }
                  disabled={isSaving}
                  placeholder="যেমন: মো. সাইফুল ইসলাম"
                  className="pl-9 h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                ডিজিটাল স্বাক্ষর লিংক (ঐচ্ছিক)
              </Label>
              <Input
                value={values.vicePrincipalSignature}
                onChange={(e) =>
                  onFieldChange("vicePrincipalSignature", e.target.value)
                }
                disabled={isSaving}
                placeholder="https://..."
                className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Tab 4: Branding & Logo
  return (
    <div className="divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6">
        <h2 className="text-base font-bold text-foreground tracking-normal">
          লোগো ও ব্র্যান্ডিং
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          প্রতিষ্ঠানের লোগো আপলোড করুন — এটি প্রশ্নপত্র ও OMR শীটের হেডারে
          স্বয়ংক্রিয়ভাবে যুক্ত হবে
        </p>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            onLogoDraggingChange(true)
          }}
          onDragLeave={() => onLogoDraggingChange(false)}
          onDrop={(e) => {
            e.preventDefault()
            onLogoDraggingChange(false)
            onLogoFiles(e.dataTransfer.files)
          }}
          className={`rounded-2xl border border-dashed p-5 sm:p-6 transition-colors flex flex-col sm:flex-row items-center gap-5 ${
            isLogoDragging
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/20"
          }`}
        >
          <div className="size-20 rounded-2xl bg-card border border-border/70 flex items-center justify-center shrink-0 overflow-hidden p-2">
            {values.logo ? (
              <img
                src={values.logo}
                alt="প্রতিষ্ঠানের লোগো"
                className="size-full object-contain"
              />
            ) : (
              <ImageIcon className="size-8 text-muted-foreground/40" />
            )}
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
            <div>
              <p className="text-sm font-semibold text-foreground">
                প্রতিষ্ঠানের লোগো আপলোড করুন
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                PNG, JPG, SVG বা WebP (স্বচ্ছ ব্যাকগ্রাউন্ডযুক্ত বর্গাকার লোগো
                সেরা)
              </p>
            </div>

            {isUploadingLogo && (
              <div className="space-y-1 max-w-xs mx-auto sm:mx-0">
                <Progress value={logoUploadProgress} className="h-1.5" />
                <p className="text-xs text-muted-foreground tabular-nums">
                  আপলোড হচ্ছে... {toBengaliDigits(logoUploadProgress)}%
                </p>
              </div>
            )}

            <div className="flex items-center justify-center sm:justify-start gap-2 pt-1 flex-wrap">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onLogoFiles(e.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingLogo || isSaving}
                onClick={() => logoInputRef.current?.click()}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {isUploadingLogo ? (
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5 mr-1.5" />
                )}
                <span>{values.logo ? "লোগো পরিবর্তন" : "ছবি নির্বাচন করুন"}</span>
              </Button>

              {values.logo && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isUploadingLogo || isSaving}
                  onClick={onClearLogo}
                  className="h-9 px-3 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 cursor-pointer"
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  <span>লোগো ডিলিট</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Optional Direct Logo URL */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">
            অথবা সরাসরি লোগো URL (ঐচ্ছিক)
          </Label>
          <Input
            value={values.logo}
            onChange={(e) => onFieldChange("logo", e.target.value)}
            disabled={isSaving || isUploadingLogo}
            placeholder="https://..."
            className="h-10 rounded-xl bg-background border-border/70 text-xs font-mono"
          />
        </div>
      </div>
    </div>
  )
}
