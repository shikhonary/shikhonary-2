import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import * as z from 'zod';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { UseFormRegister, FieldErrors } from 'react-hook-form';

export const forgotPasswordSchema = z.object({
  email: z.string().email('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন'),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;


interface ForgotPasswordFormProps {
  register: UseFormRegister<ForgotPasswordInput>;
  errors: FieldErrors<ForgotPasswordInput>;
  success: boolean;
  emailSentTo: string;
  error: string | null;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function ForgotPasswordForm({
  register,
  errors,
  success,
  emailSentTo,
  error,
  loading,
  onSubmit,
}: ForgotPasswordFormProps) {
  if (success) {
    return (
      <div>
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-[32px] text-primary">mail</span>
          </div>
          <h1 className="font-headline text-2xl font-bold text-foreground text-center mb-2">
            আপনার ইমেইল চেক করুন
          </h1>
          <p className=" text-muted-foreground text-center leading-relaxed">
            আমরা নিচের ঠিকানায় পাসওয়ার্ড রিসেট লিংক পাঠিয়েছি: <br />
            <span className="font-bold text-primary">{emailSentTo}</span> <br />
            অনুগ্রহ করে ইনবক্স দেখুন এবং লিংকে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন।
          </p>
        </div>

        <div className="mt-8">
          <Link
            className="w-full h-14 border border-border/80 bg-transparent rounded-lg hover:bg-muted/40 transition-colors duration-200 flex items-center justify-center font-headline text-[18px] text-foreground text-center"
            href="/auth/sign-in"
          >
            লগইন পেজে ফিরে যান
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Logo & Header */}
      <div className="flex flex-col items-center mb-10">
        <Image
          alt="Shikhonary Logo"
          src="/logo.jpg"
          width={200}
          height={64}
          priority
          className="h-16 w-auto mb-8 object-contain"
        />
        <h1 className="font-headline text-2xl font-bold text-foreground text-center mb-2">
          পাসওয়ার্ড রিসেট
        </h1>
        <p className=" text-muted-foreground text-center">
          পাসওয়ার্ড রিসেট লিংক পেতে আপনার ইমেইল লিখুন
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span className="material-symbols-outlined text-[18px] mt-px shrink-0">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form className="space-y-6" onSubmit={onSubmit} noValidate>
        {/* Email Input */}
        <div className="space-y-1">
          <div className="floating-label-group relative">
            <Input
              {...register('email')}
              disabled={loading}
              className={`w-full h-14 px-4 border bg-card rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all duration-200 outline-none text-foreground peer placeholder:text-transparent ${
                errors.email ? 'border-destructive focus:border-destructive focus:ring-destructive/20' : 'border-border/80'
              }`}
              id="email"
              placeholder="ইমেইল ঠিকানা"
              type="email"
              autoComplete="email"
            />
            <label
              className="absolute left-4 top-4 text-muted-foreground transition-all duration-200 pointer-events-none peer-focus:-top-2 peer-focus:left-2 peer-focus:text-xs peer-focus:text-indigo-600 peer-focus:bg-white peer-focus:px-1 peer-[:not(:placeholder-shown)]:-top-2 peer-[:not(:placeholder-shown)]:left-2 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:text-indigo-600 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:px-1"
              htmlFor="email"
            >
              ইমেইল ঠিকানা
            </label>
          </div>
          {errors.email && (
            <p className="text-xs text-destructive pl-1">{errors.email.message}</p>
          )}
        </div>

        {/* Submit Button */}
        <Button
          className="w-full h-14 !text-white font-headline text-[18px] bg-indigo-600 rounded-lg hover:opacity-90 active:scale-[0.98] transition-all duration-200 shadow-sm flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          type="submit"
          disabled={loading}
          variant="default"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
              <span>পাঠানো হচ্ছে...</span>
            </>
          ) : (
            <>
              <span>রিসেট লিংক পাঠান</span>
              <span className="material-symbols-outlined text-[20px]">send</span>
            </>
          )}
        </Button>
      </form>

      {/* Back to Login Link */}
      <div className="mt-10 pt-6 border-t border-border/60 text-center">
        <p className=" text-muted-foreground">
          পাসওয়ার্ড মনে আছে?
          <Link
            className={`text-primary font-bold hover:underline ml-1 ${
              loading ? 'pointer-events-none opacity-50' : ''
            }`}
            href="/auth/sign-in"
            onClick={(e) => loading && e.preventDefault()}
          >
            লগইন করুন
          </Link>
        </p>
      </div>
    </div>
  );
}
