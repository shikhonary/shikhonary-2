"use client";

import React, { Dispatch, SetStateAction, useState, useEffect } from "react";
import { Mail, Lock, User, Eye, EyeOff, Loader2, MailCheck, RefreshCw, AlertCircle, ArrowRight, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import Link from "next/link";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { authClient } from "@workspace/auth/client";
import { toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { PasswordStrengthBar } from "../components/password-strength-bar";

interface SignUpProps {
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const schema = z.object({
  name: z.string().min(3, "নাম কমপক্ষে ৩ অক্ষরের হতে হবে"),
  email: z.string().email("সঠিক ইমেইল ঠিকানা প্রদান করুন"),
  password: z.string().min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে"),
});

type SignUpFormValues = z.infer<typeof schema>;

export const SignUpForm = ({ isLoading, setIsLoading }: SignUpProps) => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isVerificationSent, setIsVerificationSent] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [honeypot, setHoneypot] = useState("");
  const [challenge, setChallenge] = useState<{ ts: number; token: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/challenge", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ts && data?.token) {
          setChallenge({ ts: Number(data.ts), token: String(data.token) });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isDev = process.env.NODE_ENV !== "production";

  // Dev auto-verify mutation for effortless local testing
  const devVerifyMutation = useMutation(
    trpc.user.devVerifyEmail.mutationOptions({
      onSuccess: () => {
        toast.success("অ্যাকাউন্ট ভেরিফিকেশন সফল হয়েছে! এখন লগইন করুন।");
        router.push("/auth/sign-in?verified=true");
      },
      onError: (err: any) => {
        toast.error(err?.message || "ভেরিফিকেশন সম্পন্ন করা যায়নি।");
      },
    })
  );

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const watchedPassword = watch("password") || "";

  const onSubmit = async (data: SignUpFormValues) => {
    try {
      setIsLoading(true);

      const appUrl =
        typeof window !== "undefined"
          ? window.location.origin
          : process.env.NEXT_PUBLIC_TENANT_URL ||
            process.env.NEXT_PUBLIC_APP_URL ||
            "http://localhost:3001";

      const result = await authClient.signUp.email(
        {
          name: data.name,
          email: data.email,
          password: data.password,
          callbackURL: `${appUrl.replace(/\/$/, "")}/auth/sign-in?verified=true`,
        },
        {
          headers: {
            ...(challenge ? { "x-signup-challenge": `${challenge.ts}.${challenge.token}` } : {}),
            ...(honeypot ? { "x-signup-hp": honeypot } : {}),
          },
        },
      );

      if (result.error) {
        console.error("Sign up error:", result.error);
        const errStatus = (result.error as any).status;
        const errMsg = result.error.message || "";
        if (errStatus === 429 || errMsg.toLowerCase().includes("too many requests")) {
          toast.error("অনেক দ্রুত সাইন-আপ অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।");
          return;
        }
        toast.error(errMsg || "অ্যাকাউন্ট তৈরি করতে ব্যর্থ হয়েছে");
        return;
      }

      if (result.data?.user) {
        setRegisteredEmail(data.email);
        setIsVerificationSent(true);
        setResendCooldown(60);
        toast.success("অ্যাকাউন্ট তৈরি সফল হয়েছে! যাচাইকরণ ইমেইল পাঠানো হয়েছে।");
      }
    } catch (error: any) {
      console.error("Error signing up:", error);
      toast.error(
        error.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে। পুনরায় চেষ্টা করুন।"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!registeredEmail) return;
    try {
      setIsResending(true);
      const appUrl =
        process.env.NEXT_PUBLIC_TENANT_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3001");
      const res = await authClient.sendVerificationEmail({
        email: registeredEmail,
        callbackURL: `${appUrl.replace(/\/$/, "")}/auth/sign-in?verified=true`,
      });
      if (res.error) {
        toast.error(res.error.message || "ইমেইল পুনরায় পাঠাতে ব্যর্থ হয়েছে।");
      } else {
        toast.success("যাচাইকরণ ইমেইল পুনরায় সফলভাবে পাঠানো হয়েছে!");
        setResendCooldown(60);
      }
    } catch (e: any) {
      toast.error(e?.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে।");
    } finally {
      setIsResending(false);
    }
  };

  // If account is created and awaiting verification, show clear verification instructions
  if (isVerificationSent) {
    return (
      <div className="space-y-5 animate-fade-in text-center py-1">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary mx-auto">
          <MailCheck className="w-6 h-6 stroke-[1.8]" />
        </div>

        <div className="space-y-1.5">
          <h3 className="font-solaiman font-bold text-lg text-foreground tracking-normal">
            ইমেইল যাচাইকরণ আবশ্যক
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground font-body tracking-normal leading-relaxed max-w-sm mx-auto">
            আমরা আপনার <strong className="text-foreground font-semibold">{registeredEmail}</strong> ঠিকানায় একটি যাচাইকরণ লিংক পাঠিয়েছি। লগইন করার পূর্বে অনুগ্রহ করে আপনার ইনবক্স চেক করে লিংকটিতে ক্লিক করুন।
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-left space-y-1">
          <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-bold text-xs font-solaiman tracking-normal">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>ইমেইল খুঁজে পাচ্ছেন না?</span>
          </div>
          <p className="text-xs text-muted-foreground font-body tracking-normal leading-relaxed">
            ইমেইল কখনো স্প্যাম (Spam) বা জাঙ্ক ফোল্ডারে যেতে পারে। কিছুক্ষণ অপেক্ষা করার পরও না পেলে নিচের বোতাম চেপে পুনরায় পাঠান।
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <Button
            type="button"
            onClick={handleResendVerification}
            disabled={isResending || resendCooldown > 0}
            className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman tracking-normal text-sm gap-2 cursor-pointer transition-colors"
          >
            {isResending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>পাঠানো হচ্ছে...</span>
              </>
            ) : resendCooldown > 0 ? (
              <span className="tabular-nums">পুনরায় পাঠানোর অপেক্ষা ({toBengaliDigits(resendCooldown)} সে.)</span>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>পুনরায় যাচাইকরণ ইমেইল পাঠান</span>
              </>
            )}
          </Button>

          {/* Development Quick-Verify Helper for Test Mode */}
          {isDev && (
            <Button
              type="button"
              variant="outline"
              onClick={() => devVerifyMutation.mutate({ email: registeredEmail })}
              disabled={devVerifyMutation.isPending}
              className="w-full h-10 rounded-xl border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary font-bold font-solaiman tracking-normal text-xs gap-1.5 cursor-pointer"
            >
              {devVerifyMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>ভেরিফাই করা হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>ডেভেলপমেন্ট তাৎক্ষণিক ভেরিফাই (Test Mode)</span>
                </>
              )}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            asChild
            className="w-full h-10 rounded-xl text-foreground hover:bg-muted font-bold font-solaiman tracking-normal text-xs cursor-pointer"
          >
            <Link href="/auth/sign-in">
              <span>লগইন পেজে যান</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Hidden Anti-Bot Honeypot */}
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="sr-only absolute -left-[9999px] h-0 w-0 opacity-0 pointer-events-none"
        />
        {/* Full Name */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-name"
            className="text-xs font-semibold text-foreground font-solaiman tracking-normal block"
          >
            পুরো নাম
          </label>
          <div className="relative group">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              id="signup-name"
              type="text"
              placeholder="আপনার পুরো নাম লিখুন"
              className="pl-10 h-11 rounded-xl border-border/80 bg-background text-sm placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-colors"
              disabled={isLoading}
              {...register("name")}
            />
          </div>
          {errors.name && (
            <p className="text-xs text-destructive font-medium font-body tracking-normal">
              {errors.name.message}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="text-xs font-semibold text-foreground font-solaiman tracking-normal block"
          >
            ইমেইল ঠিকানা
          </label>
          <div className="relative group">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              id="signup-email"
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
            htmlFor="signup-password"
            className="text-xs font-semibold text-foreground font-solaiman tracking-normal block"
          >
            পাসওয়ার্ড
          </label>
          <div className="relative group">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              placeholder="কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড তৈরি করুন"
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
          <PasswordStrengthBar password={watchedPassword} />
          {errors.password && (
            <p className="text-xs text-destructive font-medium font-body tracking-normal">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Submit */}
        <Button
          id="signup-submit"
          type="submit"
          disabled={isLoading}
          className="group w-full h-11 mt-1 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-solaiman font-bold tracking-normal text-sm transition-colors cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="inline-flex items-center gap-2">
              <span>অ্যাকাউন্ট তৈরি করুন</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </Button>

        {/* Legal */}
        <p className="text-xs text-center text-muted-foreground font-body tracking-normal leading-relaxed">
          নিবন্ধন করে আপনি আমাদের{" "}
          <Link
            href="/terms"
            className="text-foreground/80 underline underline-offset-2 hover:text-primary transition-colors"
          >
            সেবার শর্তাবলী
          </Link>{" "}
          এবং{" "}
          <Link
            href="/privacy"
            className="text-foreground/80 underline underline-offset-2 hover:text-primary transition-colors"
          >
            গোপনীয়তা নীতি
          </Link>{" "}
          মেনে নিচ্ছেন।
        </p>
      </form>
    </div>
  );
};
