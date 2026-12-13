"use client";

import { useState } from "react";
import { UserPlus, Building2, Rocket } from "lucide-react";

import { AuthShell } from "../components/auth-shell";
import { SignUpForm } from "../form/sign-up-form";

export const SignUpView = () => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <AuthShell
      mode="sign-up"
      panelHeadline={
        <>
          ডিজিটাল শিক্ষাপ্রতিষ্ঠান গড়ে তুলুন{" "}
          <span className="bg-gradient-to-r from-cyan-300 via-[#2fe6b5] to-emerald-300 bg-clip-text text-transparent">
            শিখনারী
          </span>
          -এর সাথে
        </>
      }
      panelSubtitle="মাত্র কয়েক মিনিটে আপনার স্কুল, কলেজ বা কোচিং সেন্টারের জন্য নিজস্ব স্মার্ট প্রশ্ন ব্যাংক ও ম্যানেজমেন্ট পোর্টাল চালু করুন।"
      highlights={[
        {
          icon: <UserPlus className="h-5 w-5" />,
          badge: "ধাপ ১",
          title: "অ্যাকাউন্ট তৈরি করুন",
          desc: "আপনার প্রতিষ্ঠানের জন্য প্রশাসক অ্যাকাউন্ট নিবন্ধন ও ইমেইল যাচাই করুন",
        },
        {
          icon: <Building2 className="h-5 w-5" />,
          badge: "ধাপ ২",
          title: "প্রতিষ্ঠানের তথ্য সেটআপ করুন",
          desc: "মৌলিক পরিচিতি, লোগো, বিভাগ ও জেলা যুক্ত করে পোর্টাল সাজিয়ে নিন",
        },
        {
          icon: <Rocket className="h-5 w-5" />,
          badge: "ধাপ ৩",
          title: "পোর্টাল ব্যবহার শুরু করুন",
          desc: "স্মার্ট প্রশ্নপত্র তৈরি, প্রিন্ট ও একাডেমিক ড্যাশবোর্ড পরিচালনা করুন",
        },
      ]}
      heading="নতুন অ্যাকাউন্ট তৈরি করুন"
      subheading="শিখনারী পোর্টালে আপনার প্রতিষ্ঠান প্রশাসক অ্যাকাউন্ট নিবন্ধন করুন"
      footerPrompt="ইতিমধ্যে অ্যাকাউন্ট আছে?"
      footerLinkText="লগইন করুন"
      footerLinkHref="/auth/sign-in"
    >
      <SignUpForm isLoading={isLoading} setIsLoading={setIsLoading} />
    </AuthShell>
  );
};
