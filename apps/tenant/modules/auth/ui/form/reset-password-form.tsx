"use client";

import React, { Dispatch, SetStateAction, useState } from "react";
import { Lock, Eye, EyeOff, Loader2, AlertCircle, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { authClient } from "@workspace/auth/client";

interface ResetPasswordFormProps {
  isLoading: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
}

const schema = z
  .object({
    password: z.string().min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে"),
    confirmPassword: z.string().min(1, "পাসওয়ার্ড নিশ্চিত করুন"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "দুটি পাসওয়ার্ড মেলেনি",
    path: ["confirmPassword"],
  });

type ResetPasswordValues = z.infer<typeof schema>;

export const ResetPasswordForm = ({ isLoading, setIsLoading }: ResetPasswordFormProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const urlError = searchParams.get("error");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = watch("password") || "";
  const passwordStrength =
    watchedPassword.length === 0
      ? 0
      : watchedPassword.length < 8
      ? 1
      : /[A-Z]/.test(watchedPassword) && /[0-9]/.test(watchedPassword) && watchedPassword.length >= 10
      ? 3
      : 2;

  const isTokenMissingOrInvalid = !token || urlError === "INVALID_TOKEN";

  const onSubmit = async (data: ResetPasswordValues) => {
    if (!token) {
      toast.error("রিসেট টোকেন পাওয়া যায়নি। অনুগ্রহ করে নতুন লিংক অনুরোধ করুন।");
      return;
    }

    try {
      setIsLoading(true);
      const { error } = await authClient.resetPassword({
        newPassword: data.password,
        token,
      });

      if (error) {
        toast.error(error.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি। লিংকটির মেয়াদ শেষ হয়ে থাকতে পারে।");
        return;
      }

      toast.success("পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!");
      router.push("/auth/sign-in?resetSuccess=true");
    } catch (err: any) {
      toast.error(err?.message || "একটি অনাকাঙ্ক্ষিত সমস্যা ঘটেছে। পুনরায় চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  };

  if (isTokenMissingOrInvalid) {
    return (
      <div className="space-y-4 animate-fade-in text-center py-2">
        <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-800/40 flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display font-bold text-lg text-foreground">
            অবৈধ বা মেয়াদোত্তীর্ণ লিংক
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground font-body leading-relaxed">
            এই পাসওয়ার্ড রিসেট লিংকটি অবৈধ অথবা এর মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন একটি রিসেট লিংক অনুরোধ করুন।
          </p>
        </div>
        <Button
          asChild
          className="w-full h-11 rounded-xl border-0 bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-display font-bold text-sm shadow-md"
        >
          <Link href="/auth/forgot-password">নতুন রিসেট লিংক অনুরোধ করুন</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* New Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="reset-password"
            className="text-xs font-semibold text-foreground/80 tracking-wide block font-headline"
          >
            নতুন পাসওয়ার্ড
          </label>
          <div className="relative group">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-indigo-600 dark:group-focus-within:text-emerald-400 transition-colors pointer-events-none" />
            <Input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              placeholder="কমপক্ষে ৮ অক্ষরের নতুন পাসওয়ার্ড"
              className="pl-10 pr-10 h-11 rounded-xl border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm placeholder:text-muted-foreground/50 focus-visible:bg-white dark:focus-visible:bg-white/[0.05] focus-visible:border-indigo-500/70 dark:focus-visible:border-emerald-400/60 focus-visible:ring-3 focus-visible:ring-indigo-500/15 dark:focus-visible:ring-emerald-400/15 transition-all"
              disabled={isLoading}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {watchedPassword.length > 0 && (
            <div className="flex items-center gap-1.5 pt-0.5">
              {[1, 2, 3].map((level) => (
                <div
                  key={level}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    passwordStrength >= level
                      ? passwordStrength === 1
                        ? "bg-amber-500"
                        : passwordStrength === 2
                        ? "bg-cyan-500"
                        : "bg-emerald-500"
                      : "bg-slate-200 dark:bg-white/10"
                  }`}
                />
              ))}
              <span className="text-[10px] font-medium text-muted-foreground pl-1">
                {passwordStrength === 1 ? "দুর্বল" : passwordStrength === 2 ? "মাঝারি" : "শক্তিশালী"}
              </span>
            </div>
          )}
          {errors.password && (
            <p className="text-xs text-destructive font-medium font-body">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="reset-confirm-password"
            className="text-xs font-semibold text-foreground/80 tracking-wide block font-headline"
          >
            পাসওয়ার্ড নিশ্চিত করুন
          </label>
          <div className="relative group">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-indigo-600 dark:group-focus-within:text-emerald-400 transition-colors pointer-events-none" />
            <Input
              id="reset-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="নতুন পাসওয়ার্ড পুনরায় লিখুন"
              className="pl-10 pr-10 h-11 rounded-xl border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm placeholder:text-muted-foreground/50 focus-visible:bg-white dark:focus-visible:bg-white/[0.05] focus-visible:border-indigo-500/70 dark:focus-visible:border-emerald-400/60 focus-visible:ring-3 focus-visible:ring-indigo-500/15 dark:focus-visible:ring-emerald-400/15 transition-all"
              disabled={isLoading}
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={showConfirmPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-destructive font-medium font-body">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          id="reset-submit"
          type="submit"
          disabled={isLoading}
          className="group w-full h-11 mt-1 rounded-xl border-0 bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-display font-bold text-sm shadow-lg shadow-indigo-600/20 dark:shadow-emerald-500/15 transition-all duration-200 cursor-pointer active:scale-[0.99]"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="inline-flex items-center gap-2">
              <span>নতুন পাসওয়ার্ড সংরক্ষণ করুন</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </Button>
      </form>
    </div>
  );
};
