"use client";

import { useState } from "react";
import { LockKeyhole, ShieldCheck, CheckCircle2 } from "lucide-react";

import { AuthShell } from "../components/auth-shell";
import { ResetPasswordForm } from "../form/reset-password-form";

export const ResetPasswordView = () => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <AuthShell
      mode="reset-password"
      panelHeadline={
        <>
          নতুন{" "}
          <span className="bg-gradient-to-r from-cyan-300 via-[#2fe6b5] to-emerald-300 bg-clip-text text-transparent">
            শক্তিশালী পাসওয়ার্ড
          </span>{" "}
          সেট করুন
        </>
      }
      panelSubtitle="আপনার অ্যাকাউন্টের সর্বোচ্চ নিরাপত্তার জন্য অক্ষর ও সংখ্যার সমন্বয়ে একটি শক্তিশালী পাসওয়ার্ড ব্যবহার করুন।"
      highlights={[
        {
          icon: <LockKeyhole className="h-5 w-5" />,
          title: "কমপক্ষে ৮ অক্ষর",
          desc: "বড় হাতের অক্ষর, ছোট হাতের অক্ষর ও সংখ্যা ব্যবহার করলে নিরাপত্তা বাড়ে",
        },
        {
          icon: <ShieldCheck className="h-5 w-5" />,
          title: "তাৎক্ষণিক সুরক্ষা আপডেট",
          desc: "নতুন পাসওয়ার্ড সংরক্ষণ করার সাথে সাথেই পুরানো রিসেট লিংক নিষ্ক্রিয় হয়ে যাবে",
        },
        {
          icon: <CheckCircle2 className="h-5 w-5" />,
          title: "সহজেই লগইন করুন",
          desc: "পাসওয়ার্ড আপডেট শেষে নতুন পাসওয়ার্ড দিয়ে সরাসরি পোর্টালে প্রবেশ করুন",
        },
      ]}
      heading="নতুন পাসওয়ার্ড সেট করুন"
      subheading="আপনার অ্যাকাউন্টের জন্য একটি নতুন পাসওয়ার্ড প্রদান করুন"
      footerPrompt="লগইন পেজে ফিরে যাবেন?"
      footerLinkText="প্রবেশ করুন"
      footerLinkHref="/auth/sign-in"
    >
      <ResetPasswordForm isLoading={isLoading} setIsLoading={setIsLoading} />
    </AuthShell>
  );
};
