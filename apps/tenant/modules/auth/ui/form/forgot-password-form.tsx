"use client";

import React, { Dispatch, SetStateAction, useEffect, useState } from "react";
import { Mail, Loader2, MailCheck, AlertCircle, RefreshCw, ArrowRight, ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { authClient } from "@workspace/auth/client";

interface ForgotPasswordFormProps {
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const toBengaliDigits = (num: number): string => {
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char, 10)] : char))
    .join("");
};

const schema = z.object({
  email: z.string().email("সঠিক ইমেইল ঠিকানা প্রদান করুন"),
});

type ForgotPasswordValues = z.infer<typeof schema>;

export const ForgotPasswordForm = ({ isLoading, setIsLoading }: ForgotPasswordFormProps) => {
  const [isSent, setIsSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const getResetRedirectUrl = () => {
    const appUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_TENANT_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          "http://localhost:3001";
    return `${appUrl.replace(/\/$/, "")}/auth/reset-password`;
  };

  const onSubmit = async (data: ForgotPasswordValues) => {
    try {
      setIsLoading(true);
      const { error } = await authClient.requestPasswordReset({
        email: data.email,
        redirectTo: getResetRedirectUrl(),
      });

      if (error) {
        const errStatus = (error as any).status;
        const errMsg = error.message || "";
        if (errStatus === 429 || errMsg.toLowerCase().includes("too many requests")) {
          toast.error("অনেক দ্রুত অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।");
          return;
        }
        toast.error(errMsg || "রিসেট লিংক পাঠাতে ব্যর্থ হয়েছে।");
        return;
      }

      setSentEmail(data.email);
      setIsSent(true);
      setResendCooldown(60);
      toast.success("পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে!");
    } catch (err: any) {
      toast.error(err?.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে। পুনরায় চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!sentEmail || resendCooldown > 0) return;
    try {
      setIsResending(true);
      const { error } = await authClient.requestPasswordReset({
        email: sentEmail,
        redirectTo: getResetRedirectUrl(),
      });
      if (error) {
        toast.error(error.message || "ইমেইল পুনরায় পাঠাতে ব্যর্থ হয়েছে।");
      } else {
        setResendCooldown(60);
        toast.success("রিসেট লিংক পুনরায় পাঠানো হয়েছে!");
      }
    } catch (err: any) {
      toast.error(err?.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে।");
    } finally {
      setIsResending(false);
    }
  };

  if (isSent) {
    return (
      <div className="space-y-5 animate-fade-in text-center py-1">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto shadow-xs">
          <MailCheck className="w-7 h-7 stroke-[1.8]" />
        </div>

        <div className="space-y-1.5">
          <h3 className="font-display font-bold text-lg text-foreground">
            রিসেট লিংক পাঠানো হয়েছে
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground font-body leading-relaxed">
            আমরা <strong className="text-foreground font-semibold">{sentEmail}</strong> ঠিকানায় পাসওয়ার্ড রিসেট করার লিংক পাঠিয়েছি। অনুগ্রহ করে ইনবক্স চেক করুন।
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 text-left space-y-1">
          <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold text-xs font-headline">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>ইমেইল খুঁজে পাচ্ছেন না?</span>
          </div>
          <p className="text-[11px] text-muted-foreground font-body">
            ইমেইল কখনো স্প্যাম (Spam) বা জাঙ্ক ফোল্ডারে যেতে পারে। না পেলে কিছুক্ষণ পর পুনরায় পাঠান।
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            onClick={handleResend}
            disabled={isResending || resendCooldown > 0}
            className="w-full h-11 rounded-xl border-0 bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-display font-bold text-xs sm:text-sm gap-2 shadow-md cursor-pointer transition-all"
          >
            {isResending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>পাঠানো হচ্ছে...</span>
              </>
            ) : resendCooldown > 0 ? (
              <span>পুনরায় পাঠানোর অপেক্ষা ({toBengaliDigits(resendCooldown)} সে.)</span>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>রিসেট লিংক পুনরায় পাঠান</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            asChild
            className="w-full h-10 rounded-xl text-foreground font-bold font-headline text-xs cursor-pointer gap-1.5"
          >
            <Link href="/auth/sign-in">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>লগইন পেজে ফিরে যান</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="forgot-email"
            className="text-xs font-semibold text-foreground/80 tracking-wide block font-headline"
          >
            নিবন্ধিত ইমেইল ঠিকানা
          </label>
          <div className="relative group">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-indigo-600 dark:group-focus-within:text-emerald-400 transition-colors pointer-events-none" />
            <Input
              id="forgot-email"
              type="email"
              placeholder="name@institution.edu"
              className="pl-10 h-11 rounded-xl border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm placeholder:text-muted-foreground/50 focus-visible:bg-white dark:focus-visible:bg-white/[0.05] focus-visible:border-indigo-500/70 dark:focus-visible:border-emerald-400/60 focus-visible:ring-3 focus-visible:ring-indigo-500/15 dark:focus-visible:ring-emerald-400/15 transition-all"
              disabled={isLoading}
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-destructive font-medium font-body">
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          id="forgot-submit"
          type="submit"
          disabled={isLoading}
          className="group w-full h-11 mt-1 rounded-xl border-0 bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-display font-bold text-sm shadow-lg shadow-indigo-600/20 dark:shadow-emerald-500/15 transition-all duration-200 cursor-pointer active:scale-[0.99]"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="inline-flex items-center gap-2">
              <span>রিসেট লিংক পাঠান</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </Button>
      </form>
    </div>
  );
};
