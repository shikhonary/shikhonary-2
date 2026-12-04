"use client";

import React, { useState } from "react";
import { CheckCircle2, ArrowRight, School, Users, UserCheck } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { PERSONAS, getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

const PERSONA_ICONS = {
  teacher: UserCheck,
  academy: Users,
  campus: School,
};

export function PersonaTabsSection() {
  const [selectedId, setSelectedId] = useState<"teacher" | "academy" | "campus">(
    "academy"
  );
  const current = PERSONAS.find((p) => p.id === selectedId) ?? PERSONAS[0]!;
  const ActiveIcon = PERSONA_ICONS[current.id];

  return (
    <section className="py-16 sm:py-20 border-b border-border/70 bg-background">
      <PageContainer className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="badge-teal font-solaiman inline-block">
              সবার জন্য উপযোগী
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-foreground font-solaiman">
              আপনার প্রতিষ্ঠান বা কাজের ধরন অনুযায়ী শিখনারী
            </h2>
          </div>

          {/* Persona Selector Pills */}
          <div className="inline-flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-1.5">
            {PERSONAS.map((persona) => {
              const Icon = PERSONA_ICONS[persona.id];
              const isActive = persona.id === selectedId;
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => setSelectedId(persona.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold font-solaiman transition-all cursor-pointer",
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "text-foreground/75 hover:text-foreground hover:bg-background"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{persona.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Persona Showcase Card */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-level-1">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
                <ActiveIcon className="h-3.5 w-3.5" />
                {current.label}
              </span>
              <span className="badge-xp font-solaiman">
                প্রস্তাবিত: {current.planMatch}
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-foreground font-solaiman">
              {current.title}
            </h3>
            <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
              {current.subtitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {current.benefits.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 rounded-2xl border border-border bg-background p-3.5"
                >
                  <CheckCircle2 className="h-4 w-4 text-tertiary shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground font-solaiman">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-primary/20 bg-background p-6 space-y-5 shadow-level-1">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground font-solaiman">
                {current.metricLabel}
              </p>
              <p className="text-2xl sm:text-3xl font-black text-primary font-solaiman">
                {current.metricValue}
              </p>
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <p className="text-xs text-muted-foreground font-solaiman leading-relaxed">
                আপনার {current.label} অ্যাকাউন্ট সেটআপ করতে ১ মিনিটেরও কম সময় লাগে।
              </p>
              <Button
                asChild
                className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-11"
              >
                <a
                  href={getTenantOnboardingUrl({ plan: current.id })}
                  className="flex items-center justify-center gap-2"
                >
                  <span>{current.planMatch} দিয়ে শুরু করুন</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
