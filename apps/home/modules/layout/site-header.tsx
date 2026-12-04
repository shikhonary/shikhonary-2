"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  CreditCard,
  Globe,
  Home,
  Layers,
  LayoutDashboard,
  LogIn,
  Mail,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import { cn } from "@workspace/ui/lib/utils";
import { authClient } from "@workspace/auth/client";
import { BrandLogo } from "./brand-logo";
import { PageContainer } from "./page-container";
import {
  TENANT_PORTAL_URL,
  getTenantOnboardingUrl,
  getTenantSignInUrl,
} from "@/lib/constants";

const NAV_LINKS: Array<{
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { href: "/", label: "হোম", icon: Home },
  { href: "/services", label: "সেবাসমূহ", icon: Layers },
  { href: "/pricing", label: "মূল্যতালিকা", icon: CreditCard },
  { href: "/exam-join", label: "অনলাইন পরীক্ষা", icon: Globe },
  { href: "/contact", label: "যোগাযোগ", icon: Mail },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: session } = authClient.useSession();
  const isLoggedIn = Boolean(session?.user?.id);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-card/90 backdrop-blur-md">
      <PageContainer className="flex h-16 items-center justify-between">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo
            priority
            className="shadow-xs shadow-primary/15 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col">
            <span className="text-xl font-black leading-none tracking-normal text-foreground font-solaiman">
              শিখনারী
            </span>
            <span className="text-[11px] font-semibold text-primary font-solaiman mt-0.5">
              ডিজিটাল শিক্ষা সল্যুশন
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "md:px-2.5 lg:px-3.5 py-2 rounded-xl text-sm font-bold font-solaiman transition-colors whitespace-nowrap",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface-variant hover:text-foreground hover:bg-muted/70"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {isLoggedIn ? (
            <Button
              asChild
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-10 px-4 shadow-xs shadow-primary/25"
            >
              <a href={TENANT_PORTAL_URL} className="flex items-center gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                <span>ড্যাশবোর্ডে যান</span>
              </a>
            </Button>
          ) : (
            <>
              <Button
                asChild
                variant="outline"
                className="rounded-xl border-border hover:bg-muted/70 font-bold font-solaiman h-10 px-4"
              >
                <a href={getTenantSignInUrl()} className="flex items-center gap-1.5">
                  <LogIn className="h-4 w-4 text-primary" />
                  <span>লগইন</span>
                </a>
              </Button>
              <Button
                asChild
                className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-10 px-4 shadow-xs shadow-primary/25"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center gap-1.5"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ফ্রি অ্যাকাউন্ট খুলুন</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Navigation Sheet Drawer */}
        <div className="md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="মেনু খুলুন"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>

            <SheetContent
              side="right"
              showCloseButton={false}
              className="w-[84vw] max-w-xs border-l border-border bg-card p-0 flex flex-col justify-between shadow-xl"
            >
              {/* Drawer Header */}
              <SheetHeader className="p-4 border-b border-border/70 flex-row items-center justify-between gap-2 space-y-0 text-left">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <BrandLogo size="sm" />
                  <div className="flex flex-col min-w-0">
                    <SheetTitle className="text-lg font-black leading-none tracking-normal normal-case text-foreground font-solaiman">
                      শিখনারী
                    </SheetTitle>
                    <SheetDescription className="text-[11px] font-semibold text-primary font-solaiman mt-0.5 truncate">
                      ডিজিটাল শিক্ষা সল্যুশন
                    </SheetDescription>
                  </div>
                </Link>

                <SheetClose asChild>
                  <button
                    type="button"
                    aria-label="মেনু বন্ধ করুন"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </SheetClose>
              </SheetHeader>

              {/* Drawer Nav Links */}
              <nav className="flex-1 overflow-y-auto p-4 space-y-1.5">
                {NAV_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href ||
                        pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold font-solaiman border transition-colors",
                        active
                          ? "border-primary/25 bg-primary/10 text-primary"
                          : "border-transparent text-foreground hover:bg-muted/70"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* Drawer Auth & Onboarding CTAs */}
              <div className="p-4 border-t border-border/70 bg-background/70 flex flex-col gap-2">
                {isLoggedIn ? (
                  <Button
                    asChild
                    className="w-full rounded-xl bg-primary text-primary-foreground font-bold font-solaiman h-11"
                  >
                    <a
                      href={TENANT_PORTAL_URL}
                      className="flex items-center justify-center gap-2"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>ড্যাশবোর্ডে যান</span>
                    </a>
                  </Button>
                ) : (
                  <>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full rounded-xl font-bold font-solaiman h-11 bg-card"
                    >
                      <a
                        href={getTenantSignInUrl()}
                        className="flex items-center justify-center gap-2"
                      >
                        <LogIn className="h-4 w-4 text-primary" />
                        <span>প্রতিষ্ঠান লগইন</span>
                      </a>
                    </Button>
                    <Button
                      asChild
                      className="w-full rounded-xl bg-primary text-primary-foreground font-bold font-solaiman h-11 shadow-xs shadow-primary/25"
                    >
                      <a
                        href={getTenantOnboardingUrl()}
                        className="flex items-center justify-center gap-2"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>ফ্রি অ্যাকাউন্ট খুলুন</span>
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </PageContainer>
    </header>
  );
}
