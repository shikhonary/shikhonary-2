"use client";

import React, { Dispatch, SetStateAction, useEffect, useState } from "react";
import { Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, RefreshCw, Sparkles, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { authClient } from "@workspace/auth/client";
import { trpc } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";

interface SignInProps {
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const schema = z.object({
  email: z.string().email("সঠিক ইমেইল ঠিকানা প্রদান করুন"),
  password: z.string().min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে"),
  rememberMe: z.boolean().optional(),
});

type SignInFormValues = z.infer<typeof schema>;

export const SignInForm = ({ isLoading, setIsLoading }: SignInProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const isVerifiedCallback = searchParams.get("verified") === "true";
  const isResetSuccess = searchParams.get("resetSuccess") === "true";
  const isDev = process.env.NODE_ENV !== "production";

  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("shikhonary_signing_out");
    }
  }, []);

  // Dev auto-verify mutation for local testing
  const devVerifyMutation = useMutation(
    trpc.user.devVerifyEmail.mutationOptions({
      onSuccess: () => {
        toast.success("অ্যাকাউন্ট ভেরিফিকেশন সফল হয়েছে! এখন পাসওয়ার্ড দিয়ে লগইন করুন।");
        setUnverifiedEmail(null);
      },
      onError: (err: any) => {
        toast.error(err?.message || "ভেরিফিকেশন সম্পন্ন করা যায়নি।");
      },
    })
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = async (data: SignInFormValues) => {
    try {
      setIsLoading(true);
      setUnverifiedEmail(null);

      const result = await authClient.signIn.email({
        email: data.email,
        password: data.password,
        rememberMe: Boolean(data.rememberMe),
      });

      if (result.error) {
        console.error("Sign in error:", result.error);
        const errMsg = result.error.message || "";
        const errCode = (result.error as any).code || "";

        if (
          errCode === "EMAIL_NOT_VERIFIED" ||
          errMsg.toLowerCase().includes("not verified") ||
          errMsg.toLowerCase().includes("verify your email")
        ) {
          setUnverifiedEmail(data.email);
          toast.error("আপনার ইমেইলটি এখনো যাচাই করা হয়নি। দয়া করে ইনবক্স চেক করুন।");
          return;
        }

        if (
          (result.error as any).status === 429 ||
          errCode === "TOO_MANY_REQUESTS" ||
          errMsg.toLowerCase().includes("too many requests")
        ) {
          toast.error("অনেক দ্রুত লগইনের চেষ্টা করা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।");
          return;
        }

        toast.error(errMsg || "লগইন করতে ব্যর্থ হয়েছে");
        return;
      }

      if (result.data?.user) {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("shikhonary_signing_out");
        }
        toast.success("সফলভাবে লগইন করা হয়েছে!");
        const callbackUrl =
          searchParams.get("callbackUrl") ||
          searchParams.get("callbackURL") ||
          "/";
        router.push(callbackUrl);
      }
    } catch (error: any) {
      console.error("Error signing in:", error);
      toast.error(
        error.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে। পুনরায় চেষ্টা করুন।"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;
    try {
      setIsResending(true);
      const appUrl =
        process.env.NEXT_PUBLIC_TENANT_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3001");
      const res = await authClient.sendVerificationEmail({
        email: unverifiedEmail,
        callbackURL: `${appUrl.replace(/\/$/, "")}/auth/sign-in?verified=true`,
      });
      if (res.error) {
        toast.error(res.error.message || "যাচাইকরণ লিংক পাঠাতে ব্যর্থ হয়েছে।");
      } else {
        toast.success("যাচাইকরণ লিংক পাঠানো হয়েছে! অনুগ্রহ করে ইনবক্স চেক করুন।");
      }
    } catch (e: any) {
      toast.error(e?.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে।");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-4">
      {/* Verified Notice Banner */}
      {isVerifiedCallback && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold font-solaiman tracking-normal flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>আপনার ইমেইল সফলভাবে যাচাই করা হয়েছে! অনুগ্রহ করে লগইন করুন।</span>
        </div>
      )}

      {/* Password Reset Success Banner */}
      {isResetSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold font-solaiman tracking-normal flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! নতুন পাসওয়ার্ড দিয়ে লগইন করুন।</span>
        </div>
      )}

      {/* Unverified Warning & Action Box */}
      {unverifiedEmail && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-2.5">
          <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-bold text-xs font-solaiman tracking-normal">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>ইমেইল যাচাইকরণ বাকি রয়েছে</span>
          </div>
          <p className="text-xs text-muted-foreground font-body tracking-normal leading-relaxed">
            <strong className="text-foreground">{unverifiedEmail}</strong> অ্যাকাউন্টের ইমেইল এখনো যাচাই করা হয়নি।
          </p>

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleResendVerification}
              disabled={isResending}
              className="w-full h-10 rounded-xl border-amber-500/30 bg-background hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold font-solaiman tracking-normal text-xs gap-1.5 cursor-pointer"
            >
              {isResending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>যাচাইকরণ লিংক পুনরায় পাঠান</span>
            </Button>

            {/* Development Quick-Verify Helper for Test Mode */}
            {isDev && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => devVerifyMutation.mutate({ email: unverifiedEmail })}
                disabled={devVerifyMutation.isPending}
                className="w-full h-10 rounded-xl border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary font-bold font-solaiman tracking-normal text-xs gap-1.5 cursor-pointer"
              >
                {devVerifyMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>তাৎক্ষণিক ভেরিফাই করুন (Test Mode)</span>
              </Button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="signin-email"
            className="text-xs font-semibold text-foreground font-solaiman tracking-normal block"
          >
            ইমেইল ঠিকানা
          </label>
          <div className="relative group">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              id="signin-email"
              type="email"
              placeholder="name@institution.edu"
              className="pl-10 h-11 rounded-xl border-border/80 bg-background text-sm placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-colors"
              disabled={isLoading}
              {...register("email")}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-destructive font-medium font-body tracking-normal">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="signin-password"
            className="text-xs font-semibold text-foreground font-solaiman tracking-normal block"
          >
            পাসওয়ার্ড
          </label>
          <div className="relative group">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              id="signin-password"
              type={showPassword ? "text" : "password"}
              placeholder="আপনার পাসওয়ার্ড লিখুন"
              className="pl-10 pr-10 h-11 rounded-xl border-border/80 bg-background text-sm placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-colors"
              disabled={isLoading}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs text-destructive font-medium font-body tracking-normal">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember me + Forgot Password Row */}
        <div className="flex items-center justify-between pt-0.5">
          <label
            htmlFor="signin-remember-me"
            className="flex items-center gap-2 cursor-pointer select-none group"
          >
            <input
              id="signin-remember-me"
              type="checkbox"
              disabled={isLoading}
              className="w-4 h-4 rounded border-border accent-primary focus:ring-primary/30 cursor-pointer disabled:opacity-50"
              {...register("rememberMe")}
            />
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors font-body tracking-normal">
              মনে রাখুন
            </span>
          </label>
          <Link
            href="/auth/forgot-password"
            className={`text-xs font-semibold font-solaiman tracking-normal text-primary hover:underline underline-offset-4 transition-colors ${isLoading ? "pointer-events-none opacity-50" : ""}`}
          >
            পাসওয়ার্ড ভুলে গেছেন?
          </Link>
        </div>

        {/* Submit */}
        <Button
          id="signin-submit"
          type="submit"
          disabled={isLoading}
          className="group w-full h-11 mt-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-solaiman font-bold tracking-normal text-sm transition-colors cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="inline-flex items-center gap-2">
              <span>প্রবেশ করুন</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </Button>
      </form>
    </div>
  );
};
