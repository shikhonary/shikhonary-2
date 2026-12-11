import React from 'react';
import Link from 'next/link';
import { Mail, Hourglass, Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface VerificationStatusCardProps {
  registeredEmail: string;
  resendSuccess: boolean;
  resending: boolean;
  error: string | null;
  countdown: number;
  formatTime: (seconds: number) => string;
  onResend: () => void;
}

export default function VerificationStatusCard({
  registeredEmail,
  resendSuccess,
  resending,
  error,
  countdown,
  formatTime,
  onResend,
}: VerificationStatusCardProps) {
  return (
    <div className="w-full text-center">
      {/* Icon & Heading */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 bg-primary/5 border border-primary/10 rounded-full flex items-center justify-center mb-6 text-primary shadow-sm">
          <Mail className="w-8 h-8" />
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight mb-3">
          আপনার ইমেইল চেক করুন
        </h2>
        <p className="text-sm text-muted-foreground font-medium leading-relaxed max-w-[280px]">
          আমরা নিচের ঠিকানায় যাচাইকরণ লিংক পাঠিয়েছি: <br />
          <span className="font-extrabold text-foreground break-all">{registeredEmail}</span> <br />
          আপনার অ্যাকাউন্ট সক্রিয় করতে লিংকে ক্লিক করুন।
        </p>
      </div>

      {/* Resend Success Banner */}
      {resendSuccess && (
        <div className="mb-6 flex items-start gap-3 text-left rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-600">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
          <span>নতুন যাচাইকরণ লিংক সফলভাবে পাঠানো হয়েছে।</span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex items-start gap-3 text-left rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-xs text-destructive">
          <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Resend Button */}
        <button
          type="button"
          disabled={resending || countdown > 0}
          onClick={onResend}
          className="w-full py-3.5 px-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm tracking-widest uppercase shadow-[0_6px_20px_rgba(67,56,202,0.25)] active:scale-[0.99] transition-all duration-200 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
        >
          {resending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>পাঠানো হচ্ছে...</span>
            </>
          ) : countdown > 0 ? (
            <>
              <Hourglass className="w-4 h-4 animate-pulse" />
              <span>{formatTime(countdown)} পর পুনরায় পাঠান</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>ইমেইল পুনরায় পাঠান</span>
            </>
          )}
        </button>

        {/* Back Link */}
        <Link
          href="/auth/sign-in"
          className="w-full py-3.5 px-6 rounded-full border border-border hover:bg-muted transition-colors duration-200 flex items-center justify-center font-bold text-sm tracking-widest uppercase text-muted-foreground text-center"
        >
          লগইন পেজে ফিরে যান
        </Link>
      </div>
    </div>
  );
}
