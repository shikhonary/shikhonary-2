"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  GraduationCap,
  Lock,
  Mail,
  Printer,
  Shield,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

type TeamRoleId = "OWNER" | "ADMIN" | "TEACHER" | "OPERATOR";

interface TeamRoleSpec {
  id: TeamRoleId;
  badge: string;
  title: string;
  memberName: string;
  memberSubtitle: string;
  initials: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: {
    iconBox: string;
    pill: string;
    avatar: string;
  };
  permissions: Array<{
    label: string;
    allowed: boolean;
  }>;
}

const TEAM_ROLES: TeamRoleSpec[] = [
  {
    id: "OWNER",
    badge: "Owner",
    title: "অধ্যক্ষ / প্রতিষ্ঠানের মালিক",
    memberName: "ড. মাহবুবুর রহমান",
    memberSubtitle: "প্রিন্সিপাল • মাস্টার অ্যাডমিন",
    initials: "মর",
    summary: "পুরো প্রতিষ্ঠানের পোর্টাল, সাবস্ক্রিপশন, ক্রেডিট ও টিম নীতিমালা নিয়ন্ত্রণ।",
    icon: Crown,
    tone: {
      iconBox: "bg-secondary/10 text-secondary border-secondary/25",
      pill: "badge-xp",
      avatar: "bg-secondary/10 text-secondary border-secondary/20",
    },
    permissions: [
      { label: "সাবস্ক্রিপশন ও ক্রেডিট ব্যালেন্স পরিচালনা", allowed: true },
      { label: "অ্যাডমিন, শিক্ষক ও অপারেটরের রোল পরিবর্তন", allowed: true },
      { label: "প্রতিষ্ঠানের ব্র্যান্ডিং, বিলিং ও রেফারেল নিয়ন্ত্রণ", allowed: true },
      { label: "সকল পরীক্ষা, প্রশ্নপত্র ও ফলাফল অ্যাক্সেস", allowed: true },
    ],
  },
  {
    id: "ADMIN",
    badge: "Admin",
    title: "অ্যাকাডেমিক কোঅর্ডিনেটর",
    memberName: "নাসরিন আক্তার",
    memberSubtitle: "কোঅর্ডিনেটর • একাডেমিক বিভাগ",
    initials: "না",
    summary: "সব শিক্ষকের প্রশ্ন রিভিউ, অনুমোদন, নতুন শিক্ষক আমন্ত্রণ ও ফলাফল তদারকি।",
    icon: Shield,
    tone: {
      iconBox: "bg-primary/10 text-primary border-primary/25",
      pill: "badge-indigo",
      avatar: "bg-primary/10 text-primary border-primary/20",
    },
    permissions: [
      { label: "নতুন শিক্ষক ও অপারেটর ইনভাইট", allowed: true },
      { label: "সকল শিক্ষকের তৈরি প্রশ্ন রিভিউ ও অনুমোদন", allowed: true },
      { label: "প্রতিষ্ঠানের লোগো, ওয়াটারমার্ক ও মেধা তালিকা", allowed: true },
      { label: "বিলিং বা মালিকানা হস্তান্তর", allowed: false },
    ],
  },
  {
    id: "TEACHER",
    badge: "Teacher",
    title: "বিষয়ভিত্তিক শিক্ষক",
    memberName: "রাশেদুল ইসলাম",
    memberSubtitle: "সিনিয়র শিক্ষক • পদার্থবিজ্ঞান",
    initials: "রই",
    summary: "প্রশ্ন ব্যাংক ও AI ব্যবহার করে নিজ বিষয়ের প্রশ্নপত্র তৈরি ও অনলাইন পরীক্ষা নেওয়া।",
    icon: GraduationCap,
    tone: {
      iconBox: "bg-tertiary/10 text-tertiary border-tertiary/25",
      pill: "badge-teal",
      avatar: "bg-tertiary/10 text-tertiary border-tertiary/20",
    },
    permissions: [
      { label: "প্রশ্ন ব্যাংক সার্চ ও নতুন প্রশ্নপত্র তৈরি", allowed: true },
      { label: "নিজস্ব প্রশ্ন ড্রাফট, সেট তৈরি ও ডাউনলোড", allowed: true },
      { label: "অনলাইন পরীক্ষা প্রকাশ ও উত্তর মূল্যায়ন", allowed: true },
      { label: "অন্য শিক্ষকের প্রশ্ন বা টিম সেটিংস পরিবর্তন", allowed: false },
    ],
  },
  {
    id: "OPERATOR",
    badge: "Operator",
    title: "কম্পিউটার অপারেটর",
    memberName: "মো. শরিফুল হক",
    memberSubtitle: "অফিস ও প্রিন্ট অপারেটর",
    initials: "শহ",
    summary: "চূড়ান্ত প্রশ্নপত্র প্রিন্ট ও OMR শিট স্ক্যানিং—প্রশ্ন এডিট অ্যাক্সেস ছাড়াই নিরাপদ সহায়তা।",
    icon: Printer,
    tone: {
      iconBox: "bg-primary/10 text-primary border-primary/25",
      pill: "badge-indigo",
      avatar: "bg-primary/10 text-primary border-primary/20",
    },
    permissions: [
      { label: "চূড়ান্ত প্রশ্নপত্র ও সমাধানপত্র প্রিন্ট (PDF)", allowed: true },
      { label: "OMR উত্তরপত্র স্ক্যান ও ফলাফল আপলোড", allowed: true },
      { label: "মূল প্রশ্নপত্র এডিট বা উত্তর পরিবর্তন", allowed: false },
      { label: "ক্রেডিট খরচ বা টিম সদস্য অপসারণ", allowed: false },
    ],
  },
];

export function TeamCollaborationSection() {
  const [selectedRoleId, setSelectedRoleId] = useState<TeamRoleId>("OPERATOR");
  const activeRole =
    TEAM_ROLES.find((role) => role.id === selectedRoleId) ?? TEAM_ROLES[0]!;
  const ActiveIcon = activeRole.icon;

  return (
    <section className="overflow-x-hidden border-b border-border/70 bg-background py-14 sm:py-20">
      <PageContainer className="space-y-8 sm:space-y-10">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            টিম ওয়ার্কফ্লো ও রোল নিয়ন্ত্রণ
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            একা নয়—পুরো প্রতিষ্ঠান মিলে{" "}
            <span className="text-primary">নিরাপদে একসাথে</span> কাজ করুন
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            বিষয়ভিত্তিক শিক্ষক প্রশ্ন বানাবেন, কোঅর্ডিনেটর রিভিউ করবেন এবং অপারেটর
            প্রশ্ন পরিবর্তনের ঝুঁকি ছাড়াই প্রিন্ট ও OMR স্ক্যান করবেন—সব একই প্রতিষ্ঠানে।
          </p>
        </div>

        {/* Interactive Split: Left Team Role Cards + Right Live Permission Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left: 2x2 Role Grid + Workflow Strip (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {TEAM_ROLES.map((role) => {
                const Icon = role.icon;
                const isSelected = role.id === activeRole.id;

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRoleId(role.id)}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-3",
                      isSelected
                        ? "border-primary bg-primary/[0.03] shadow-level-1 ring-1 ring-primary/25"
                        : "border-border bg-card hover:border-primary/35"
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                            role.tone.iconBox
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span
                          className={cn(
                            role.tone.pill,
                            "font-solaiman text-[11px]"
                          )}
                        >
                          {role.badge}
                        </span>
                      </div>

                      <div className="font-solaiman space-y-1">
                        <h3 className="text-sm sm:text-base font-black text-foreground">
                          {role.title}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {role.summary}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] font-bold font-solaiman">
                      <span
                        className={
                          isSelected ? "text-primary" : "text-muted-foreground"
                        }
                      >
                        {role.id === "OPERATOR"
                          ? "প্রশ্ন এডিট সুরক্ষিত (লকড)"
                          : "সুনির্দিষ্ট অ্যাক্সেস সীমা"}
                      </span>
                      <span className="text-primary">
                        {isSelected ? "নির্বাচিত" : "পারমিশন দেখুন →"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact Collaboration Flow Footer */}
            <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-solaiman">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-foreground">
                <span className="inline-flex items-center gap-1 rounded-lg bg-tertiary/10 text-tertiary px-2 py-1 font-bold">
                  ১. শিক্ষক প্রশ্ন বানান
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 text-primary px-2 py-1 font-bold">
                  ২. অ্যাডমিন রিভিউ করেন
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-secondary/10 text-secondary px-2 py-1 font-bold">
                  ৩. অপারেটর প্রিন্ট ও OMR
                </span>
              </div>
              <Button
                asChild
                size="sm"
                className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-9 px-4 shrink-0"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center justify-center gap-1.5"
                >
                  <span>টিম পোর্টাল চালু করুন</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </div>

          {/* Right: Live Team Directory & Permission Inspector (5 cols) */}
          <div className="lg:col-span-5">
            <div className="h-full rounded-3xl border border-primary/25 bg-card p-4 sm:p-5 shadow-level-2 flex flex-col justify-between space-y-4">
              {/* Top Panel Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 font-solaiman">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                    <UserPlus className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-black text-foreground">
                      প্রতিষ্ঠান টিম ডিরেক্টরি (ডেমো)
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      ইমেইল বা ইনভাইট লিংকে তাৎক্ষণিক যুক্ত হন
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-tertiary/10 border border-tertiary/25 px-2.5 py-0.5 text-[10px] font-bold text-tertiary shrink-0">
                  <Mail className="h-3 w-3" />
                  ৪ সদস্য সক্রিয়
                </span>
              </div>

              {/* Compact Team Roster Switcher */}
              <div className="space-y-2">
                {TEAM_ROLES.map((member) => {
                  const isActive = member.id === activeRole.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedRoleId(member.id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer",
                        isActive
                          ? "border-primary/45 bg-primary/[0.04]"
                          : "border-border/70 bg-background/60 hover:border-primary/25"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-black font-solaiman",
                            member.tone.avatar
                          )}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0 font-solaiman">
                          <p className="text-xs font-black text-foreground truncate">
                            {member.memberName}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {member.memberSubtitle}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold font-solaiman border",
                          isActive
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-muted-foreground border-border"
                        )}
                      >
                        {member.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Role Permission Matrix */}
              <div className="rounded-2xl border border-border/80 bg-background/80 p-3.5 space-y-2.5 font-solaiman">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ActiveIcon className="h-4 w-4 text-primary shrink-0" />
                    <p className="text-xs font-black text-foreground truncate">
                      {activeRole.title} — অ্যাক্সেস তালিকা
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-primary shrink-0">
                    {activeRole.badge}
                  </span>
                </div>

                <ul className="space-y-1.5">
                  {activeRole.permissions.map((perm) => (
                    <li
                      key={perm.label}
                      className="flex items-start justify-between gap-2 text-[11px] leading-snug"
                    >
                      <span className="flex items-start gap-1.5 text-foreground/90">
                        {perm.allowed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-tertiary shrink-0 mt-0.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-secondary shrink-0 mt-0.5" />
                        )}
                        <span className={cn(!perm.allowed && "text-muted-foreground")}>
                          {perm.label}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold",
                          perm.allowed
                            ? "bg-tertiary/10 text-tertiary"
                            : "bg-secondary/10 text-secondary"
                        )}
                      >
                        {perm.allowed ? "অনুমোদিত" : "সীমাবদ্ধ"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
