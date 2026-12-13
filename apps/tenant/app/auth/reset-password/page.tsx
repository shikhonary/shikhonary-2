import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordView } from "@/modules/auth/ui/views/reset-password-view";

export const metadata: Metadata = {
  title: "নতুন পাসওয়ার্ড সেট করুন | শিখনারী পোর্টাল",
  description: "শিখনারী পোর্টাল অ্যাকাউন্টের নতুন পাসওয়ার্ড সেট করুন",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">লোড হচ্ছে...</div>}>
      <ResetPasswordView />
    </Suspense>
  );
}
