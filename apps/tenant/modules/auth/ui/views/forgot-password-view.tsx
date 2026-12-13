"use client";

import { useState } from "react";
import { KeyRound, MailCheck, ShieldCheck } from "lucide-react";

import { AuthShell } from "../components/auth-shell";
import { ForgotPasswordForm } from "../form/forgot-password-form";

export const ForgotPasswordView = () => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <AuthShell
      mode="forgot-password"
      panelHeadline={
        <>
          পাসওয়ার্ড ভুলে গেছেন?{" "}
          <span className="bg-gradient-to-r from-cyan-300 via-[#2fe6b5] to-emerald-300 bg-clip-text text-transparent">
            সহজেই পুনরুদ্ধার
          </span>{" "}
          করুন
        </>
      }
      panelSubtitle="আপনার নিবন্ধিত ইমেইল ঠিকানা দিলে আমরা তাৎক্ষণিক একটি নিরাপদ রিসেট লিংক পাঠিয়ে দেব।"
      highlights={[
        {
          icon: <MailCheck className="h-5 w-5" />,
          badge: "ধাপ ১",
          title: "ইমেইল ঠিকানা প্রদান করুন",
          desc: "আপনার শিখনারী অ্যাকাউন্টের সাথে যুক্ত ইমেইল ঠিকানা লিখুন",
        },
        {
          icon: <KeyRound className="h-5 w-5" />,
          badge: "ধাপ ২",
          title: "রিসেট লিংকে ক্লিক করুন",
          desc: "ইনবক্সে পাঠানো নিরাপদ লিংকে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন",
        },
        {
          icon: <ShieldCheck className="h-5 w-5" />,
          badge: "নিরাপত্তা",
          title: "এনক্রিপ্টেড সুরক্ষা",
          desc: "রিসেট লিংক সীমিত সময়ের জন্য বৈধ থাকে এবং একবারই ব্যবহার করা যায়",
        },
      ]}
      heading="পাসওয়ার্ড পুনরুদ্ধার"
      subheading="রিসেট লিংক পেতে আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন"
      footerPrompt="পাসওয়ার্ড মনে পড়েছে?"
      footerLinkText="লগইন করুন"
      footerLinkHref="/auth/sign-in"
    >
      <ForgotPasswordForm isLoading={isLoading} setIsLoading={setIsLoading} />
    </AuthShell>
  );
};
