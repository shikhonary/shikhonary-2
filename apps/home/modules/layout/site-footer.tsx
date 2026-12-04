import React from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, ArrowUpRight } from "lucide-react";
import { getTenantOnboardingUrl, getTenantSignInUrl } from "@/lib/constants";
import { BrandLogo } from "./brand-logo";
import { PageContainer } from "./page-container";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card text-foreground">
      <PageContainer className="py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <BrandLogo className="transition-transform group-hover:scale-105" />
              <div>
                <p className="text-xl font-black leading-none font-solaiman">
                  শিখনারী
                </p>
                <p className="text-xs font-semibold text-primary font-solaiman mt-0.5">
                  স্মার্ট অ্যাকাডেমিক SaaS প্ল্যাটফর্ম
                </p>
              </div>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed font-solaiman">
              বাংলাদেশের শিক্ষক, কোচিং সেন্টার ও শিক্ষাপ্রতিষ্ঠানের জন্য প্রশ্ন ব্যাংক,
              প্রশ্নপত্র বিল্ডার, এআই সহায়তা, OMR ভেরিফায়ার ও অনলাইন পরীক্ষার সমন্বিত
              ডিজিটাল প্ল্যাটফর্ম।
            </p>
            <div className="space-y-2 text-xs text-muted-foreground font-solaiman">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>ঢাকা, বাংলাদেশ</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>support@shikhonary.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>সকাল ৯টা – রাত ১০টা (শনি–বৃহস্পতি)</span>
              </div>
            </div>
          </div>

          {/* Services Column */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-foreground font-solaiman">
              প্রধান সেবাসমূহ
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground font-solaiman">
              <li>
                <Link href="/services#question-bank" className="hover:text-primary transition-colors">
                  এনসিটিবি প্রশ্ন ব্যাংক
                </Link>
              </li>
              <li>
                <Link href="/services#question-papers" className="hover:text-primary transition-colors">
                  স্মার্ট প্রশ্নপত্র বিল্ডার ও PDF
                </Link>
              </li>
              <li>
                <Link href="/services#omr-verifier" className="hover:text-primary transition-colors">
                  OMR ভেরিফায়ার ও মেধা তালিকা
                </Link>
              </li>
              <li>
                <Link href="/services#online-exam" className="hover:text-primary transition-colors">
                  অনলাইন পরীক্ষা ও এক্সাম রানার
                </Link>
              </li>
              <li>
                <Link href="/services#ai-assistant" className="hover:text-primary transition-colors">
                  এআই শিক্ষা সহায়ক
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform & Portal */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-foreground font-solaiman">
              প্ল্যাটফর্ম ও ব্যবহার
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground font-solaiman">
              <li>
                <Link href="/pricing" className="hover:text-primary transition-colors">
                  সাবস্ক্রিপশন ও ক্রেডিট ক্যালকুলেটর
                </Link>
              </li>
              <li>
                <Link href="/exam-join" className="hover:text-primary transition-colors">
                  শিক্ষার্থী অনলাইন পরীক্ষায় অংশগ্রহণ
                </Link>
              </li>
              <li>
                <a
                  href={getTenantOnboardingUrl()}
                  className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <span>নতুন প্রতিষ্ঠান নিবন্ধন</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={getTenantSignInUrl()}
                  className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <span>প্রতিষ্ঠান পোর্টাল লগইন</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>

          {/* Legal & Support */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-foreground font-solaiman">
              প্রতিষ্ঠান ও সহায়তা
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground font-solaiman">
              <li>
                <Link href="/about" className="hover:text-primary transition-colors">
                  আমাদের সম্পর্কে
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary transition-colors">
                  যোগাযোগ ও সাপোর্ট
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary transition-colors">
                  গোপনীয়তা নীতিমালা
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary transition-colors">
                  ব্যবহারের শর্তাবলি
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground font-solaiman">
          <p>© ২০২৬ শিখনারী। সর্বস্বত্ব সংরক্ষিত।</p>
          <p>শিক্ষক, কোচিং সেন্টার ও শিক্ষাপ্রতিষ্ঠানের জন্য নির্মিত।</p>
        </div>
      </PageContainer>
    </footer>
  );
}
