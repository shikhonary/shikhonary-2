"use client";

import React, { useState } from "react";
import { useBuilderStore } from "../../../../store/use-builder-store";
import { useOptionalTenant } from "@/modules/layout/ui/components/tenant-provider";
import { useMySubscription } from "@/modules/subscription-plan/services/use-subscription";
import { canTenantRemoveFooterBranding, naturalizePlanName } from "@workspace/utils";
import { Label } from "@workspace/ui/components/label";
import { Switch } from "@workspace/ui/components/switch";
import { Input } from "@workspace/ui/components/input";
import { Button } from "@workspace/ui/components/button";
import { ShieldCheck, Image as ImageIcon, Stamp, Tag, RotateCcw, Lock } from "lucide-react";
import { FooterBrandingUpgradeModal } from "../../modals/footer-branding-upgrade-modal";

export const BrandingCard: React.FC = () => {
  const settings = useBuilderStore((state) => state.settings);
  const updateSettings = useBuilderStore((state) => state.updateSettings);
  const canRemoveFooterBranding = useBuilderStore((state) => state.canRemoveFooterBranding);
  const { data: subscriptionDetails, isLoading: isSubLoading } = useMySubscription();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const isCampusAllowed =
    canRemoveFooterBranding || canTenantRemoveFooterBranding(subscriptionDetails?.subscription);
  const currentPlanName = subscriptionDetails?.subscription?.plan?.displayName
    ? naturalizePlanName(subscriptionDetails.subscription.plan.displayName)
    : null;
  const tenantLogo = useOptionalTenant()?.tenant?.logo?.trim() || "";
  const effectiveLogoUrl =
    (settings.logoUrl && !settings.logoUrl.includes("placeholder") ? settings.logoUrl.trim() : "") ||
    tenantLogo;

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-4 shadow-xs space-y-4">
      {/* Card Header */}
      <div className="flex items-center gap-2.5 pb-1 border-b border-border/60">
        <div className="size-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/30">
          <ShieldCheck className="w-3.5 h-3.5" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-xs sm:text-sm text-foreground">
            ব্র্যান্ডিং ও ওয়াটারমার্ক
          </h3>
          <p className="text-[11px] text-muted-foreground font-body">
            লোগো ও ওয়াটারমার্ক
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {/* Logo Toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <Label htmlFor="showLogo" className="text-xs sm:text-sm font-semibold text-foreground font-headline cursor-pointer">
                প্রতিষ্ঠানের লোগো
              </Label>
            </div>
            <Switch 
              id="showLogo"
              checked={Boolean(settings.showLogo)}
              onCheckedChange={(c) =>
                updateSettings({
                  showLogo: c,
                  ...(c && !settings.logoUrl?.trim() && tenantLogo ? { logoUrl: tenantLogo } : {}),
                })
              }
              className="data-[state=checked]:bg-indigo-600 cursor-pointer"
            />
          </div>
          {settings.showLogo && (
            <div className="space-y-2 animate-in fade-in-50 duration-200">
              {effectiveLogoUrl && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/20 px-2.5 py-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={effectiveLogoUrl}
                      alt="Institution Logo"
                      className="size-8 rounded object-contain bg-white border border-border/50 p-0.5 shrink-0"
                    />
                    <span className="text-[11px] text-muted-foreground font-body truncate">
                      {settings.logoUrl?.trim() && settings.logoUrl.trim() !== tenantLogo
                        ? "কাস্টম লোগো"
                        : "প্রতিষ্ঠানের প্রোফাইল লোগো"}
                    </span>
                  </div>
                  {tenantLogo && settings.logoUrl?.trim() !== tenantLogo && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateSettings({ logoUrl: tenantLogo })}
                      className="h-7 px-2 text-[11px] font-headline gap-1 shrink-0 cursor-pointer"
                      title="প্রতিষ্ঠানের লোগো ব্যবহার করুন"
                    >
                      <RotateCcw className="w-3 h-3" />
                      রিসেট
                    </Button>
                  )}
                </div>
              )}
              <Input 
                placeholder="লোগো ছবির লিঙ্ক/URL (ঐচ্ছিক)" 
                value={settings.logoUrl || ""}
                onChange={(e) => updateSettings({ logoUrl: e.target.value })}
                className="h-8 text-xs rounded-xl bg-card border-slate-200 dark:border-white/10 font-body focus-visible:ring-indigo-500"
              />
            </div>
          )}
        </div>

        {/* Watermark Toggle */}
        <div className="space-y-2 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Stamp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <Label htmlFor="showWatermark" className="text-xs sm:text-sm font-semibold text-foreground font-headline cursor-pointer">
                ওয়াটারমার্ক (জলছাপ)
              </Label>
            </div>
            <Switch 
              id="showWatermark"
              checked={Boolean(settings.showWatermark)}
              onCheckedChange={(c) => updateSettings({ showWatermark: c })}
              className="data-[state=checked]:bg-indigo-600 cursor-pointer"
            />
          </div>
          {settings.showWatermark && (
            <Input 
              placeholder="ওয়াটারমার্কের টেক্সট লিখুন..." 
              value={settings.watermark || ""}
              onChange={(e) => updateSettings({ watermark: e.target.value })}
              className="h-8 text-xs rounded-xl bg-card border-slate-200 dark:border-white/10 font-body focus-visible:ring-indigo-500 animate-in fade-in-50 duration-200"
            />
          )}
        </div>

        {/* App Branding Footer Toggle */}
        <div className="space-y-2 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <Tag className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <Label htmlFor="showAppBranding" className="text-xs sm:text-sm font-semibold text-foreground font-headline cursor-pointer truncate">
                ফুটার ব্র্যান্ডিং (Shikhonary)
              </Label>
              {!isSubLoading && !isCampusAllowed && (
                <span
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 shrink-0 font-headline"
                  title="শুধুমাত্র ক্যাম্পাস প্যাকে পরিবর্তনযোগ্য"
                >
                  <Lock className="w-2.5 h-2.5" />
                  ক্যাম্পাস
                </span>
              )}
            </div>
            <Switch 
              id="showAppBranding"
              checked={isCampusAllowed ? (settings.showAppBranding ?? true) : true}
              onCheckedChange={(c) => {
                if (isSubLoading) return;
                if (!c && !isCampusAllowed) {
                  setShowUpgradeModal(true);
                  return;
                }
                updateSettings({ showAppBranding: c });
              }}
              className="data-[state=checked]:bg-indigo-600 cursor-pointer shrink-0"
            />
          </div>
        </div>
      </div>

      <FooterBrandingUpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        currentPlanName={currentPlanName}
      />
    </div>
  );
};
