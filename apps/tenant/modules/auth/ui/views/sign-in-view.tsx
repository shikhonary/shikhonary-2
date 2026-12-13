"use client";

import { useState } from "react";
import { Building2, FileText, BarChart3 } from "lucide-react";

import { AuthShell } from "../components/auth-shell";
import { SignInForm } from "../form/sign-in-form";

export const SignInView = () => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <AuthShell
      mode="sign-in"
      panelHeadline={
        <>
          আপনার প্রতিষ্ঠানের{" "}
          <span className="bg-gradient-to-r from-cyan-300 via-[#2fe6b5] to-emerald-300 bg-clip-text text-transparent">
            স্মার্ট প্রশ্নপত্র
          </span>{" "}
          ও একাডেমিক পোর্টাল
        </>
      }
      panelSubtitle="মিনিটেই বোর্ড মানের প্রশ্নপত্র তৈরি, ওএমআর শিট প্রিন্ট এবং সম্পূর্ণ একাডেমিক কার্যক্রম পরিচালনা করুন এক জায়গায়।"
      highlights={[
        {
          icon: <FileText className="h-5 w-5" />,
          badge: "AI + বোর্ড স্ট্যান্ডার্ড",
          title: "প্রশ্ন ব্যাংক ও পেপার বিল্ডার",
          desc: "এমসিকিউ, সৃজনশীল, ইংরেজি ও আরবি প্রশ্নপত্র তাৎক্ষণিক তৈরি ও প্রিন্ট করুন",
        },
        {
          icon: <Building2 className="h-5 w-5" />,
          title: "প্রতিষ্ঠান ব্যবস্থাপনা",
          desc: "শিক্ষার্থী, শিক্ষক, ব্যাচ ও ক্লাস সহজেই ডিজিটালভাবে পরিচালনা করুন",
        },
        {
          icon: <BarChart3 className="h-5 w-5" />,
          title: "পরীক্ষা ও রিয়েল-টাইম ড্যাশবোর্ড",
          desc: "ফলাফল বিশ্লেষণ, ওএমআর মূল্যায়ন ও প্রতিষ্ঠানের সার্বিক অগ্রগতি দেখুন",
        },
      ]}
      heading="স্বাগতম!"
      subheading="আপনার শিখনারী অ্যাকাউন্টে প্রবেশ করতে তথ্য প্রদান করুন"
      footerPrompt="নতুন অ্যাকাউন্ট তৈরি করবেন?"
      footerLinkText="নিবন্ধন করুন"
      footerLinkHref="/auth/sign-up"
    >
      <SignInForm isLoading={isLoading} setIsLoading={setIsLoading} />
    </AuthShell>
  );
};
