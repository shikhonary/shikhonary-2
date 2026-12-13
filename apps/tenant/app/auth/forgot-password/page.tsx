import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordView } from "@/modules/auth/ui/views/forgot-password-view";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড পুনরুদ্ধার | শিখনারী পোর্টাল",
  description: "শিখনারী পোর্টাল অ্যাকাউন্টের পাসওয়ার্ড পুনরুদ্ধার করুন",
};

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">লোড হচ্ছে...</div>}>
      <ForgotPasswordView />
    </Suspense>
  );
}
