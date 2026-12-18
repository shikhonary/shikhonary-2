"use client"

import React, { useState } from "react"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import {
  Copy,
  Check,
  Share2,
  Mail,
  Gift,
  Sparkles,
  MessageSquare,
  Send,
  Lightbulb,
} from "lucide-react"

// SVG Brand Icons
export function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  )
}

export function MessengerIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.373 0 0 4.974 0 11.111c0 3.498 1.745 6.616 4.472 8.652v4.237l4.086-2.242c1.077.298 2.221.464 3.442.464 6.627 0 12-4.975 12-11.111C24 4.974 18.627 0 12 0zm1.196 14.935l-3.056-3.26-5.967 3.26 6.565-6.97 3.129 3.26 5.894-3.26-6.565 6.97z" />
    </svg>
  )
}

export function XTwitterIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function TelegramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.197 1.006.128.832.941z" />
    </svg>
  )
}

export function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

export function LinkedInIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
    </svg>
  )
}

interface SocialShareModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  referralCode?: string
  referralLink: string
  institutionName?: string
  title?: string
}

export function SocialShareModal({
  open,
  onOpenChange,
  referralCode,
  referralLink,
  institutionName,
  title,
}: SocialShareModalProps) {
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedMessage, setCopiedMessage] = useState(false)

  // Neutral, professional, natural Bengali invite message
  const shareMessage = `শ্রদ্ধেয় সহকর্মী ও শিক্ষানুরাগী,
আমরা ${institutionName ? `আমাদের প্রতিষ্ঠান "${institutionName}"-এ ` : ""}শিখনারী (Shikhonary) প্ল্যাটফর্ম ব্যবহার করে আধুনিক প্রশ্নপত্র তৈরি ও সমৃদ্ধ প্রশ্নব্যাংক পরিচালনা করছি।

আপনার শিক্ষা প্রতিষ্ঠানের (স্কুল, কলেজ, মাদরাসা বা কোচিং) পরীক্ষার প্রশ্নপত্র প্রমিত মানে মাত্র কয়েক মিনিটে প্রণয়ন করতে শিখনারীতে যুক্ত হতে পারেন।

নিচের আমন্ত্রণ লিংকটি ব্যবহার করে যুক্ত হয়ে প্রথম সাবস্ক্রিপশন সম্পন্ন করলেই আপনার প্রতিষ্ঠান উপহার হিসেবে পেয়ে যাবে ১০০টি প্রশ্নব্যাংক ক্রেডিট সম্পূর্ণ বোনাস!

🔗 রেজিস্ট্রেশন লিংক: ${referralLink}
${referralCode ? `🎁 রেফারেল কোড: ${referralCode}` : ""}

সহজে ও নির্ভুলভাবে প্রশ্নপত্র প্রস্তুতের এই আধুনিক প্ল্যাটফর্মে আপনাকে আন্তরিক স্বাগত জানাই।`

  const singleLineMessage = `শিখনারী প্ল্যাটফর্মে আপনার শিক্ষা প্রতিষ্ঠান যুক্ত করুন এবং প্রথম সাবস্ক্রিপশনে ১০০ বোনাস ক্রেডিট উপভোগ করুন! লিংক: ${referralLink}${referralCode ? ` (কোড: ${referralCode})` : ""}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(referralLink)
    setCopiedLink(true)
    toast.success("আমন্ত্রণ লিংক ক্লিপবোর্ডে কপি করা হয়েছে!")
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const handleCopyCode = () => {
    if (!referralCode) return
    navigator.clipboard.writeText(referralCode)
    setCopiedCode(true)
    toast.success("রেফারেল কোড ক্লিপবোর্ডে কপি করা হয়েছে!")
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(shareMessage)
    setCopiedMessage(true)
    toast.success("সম্পূর্ণ আমন্ত্রণ বার্তাটি ক্লিপবোর্ডে কপি করা হয়েছে!")
    setTimeout(() => setCopiedMessage(false), 2000)
  }

  // Helper to ensure Meta crawlers receive a valid public URL instead of localhost/private IPs
  const getShareableUrl = (url: string) => {
    if (
      url.includes("localhost") ||
      url.includes("127.0.0.1") ||
      url.includes("192.168.")
    ) {
      return url.replace(/^http:\/\/[^/]+/, "https://shikhonary.com")
    }
    return url
  }

  // 1. WhatsApp
  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`
    window.open(url, "_blank")
  }

  // 2. Facebook Messenger
  const handleMessenger = () => {
    const shareableUrl = getShareableUrl(referralLink)
    const isMobile =
      typeof navigator !== "undefined" &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

    // Pre-copy message to clipboard so desktop/web users can paste immediately
    try {
      navigator.clipboard.writeText(shareMessage)
      toast.info("মেসেঞ্জারে পাঠানোর জন্য লিংক ও বার্তাটি কপি করা হয়েছে!", {
        description: "চ্যাটে সরাসরি পেস্ট (Ctrl+V) করে পাঠিয়ে দিন।",
      })
    } catch {}

    if (isMobile) {
      window.location.href = `fb-messenger://share?link=${encodeURIComponent(shareableUrl)}`
    } else {
      const fbSharer = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareableUrl)}&quote=${encodeURIComponent(singleLineMessage)}`
      window.open(fbSharer, "_blank", "width=620,height=580,location=no,toolbar=no")
    }
  }

  // 3. Facebook Post
  const handleFacebook = () => {
    const shareableUrl = getShareableUrl(referralLink)
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareableUrl)}&quote=${encodeURIComponent(singleLineMessage)}`
    window.open(url, "_blank", "width=620,height=580,location=no,toolbar=no")
  }

  // 4. Telegram
  const handleTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(singleLineMessage)}`
    window.open(url, "_blank")
  }

  // 5. X (Twitter)
  const handleXTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(singleLineMessage)}`
    window.open(url, "_blank")
  }

  // 6. LinkedIn
  const handleLinkedIn = () => {
    const shareableUrl = getShareableUrl(referralLink)
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareableUrl)}`
    window.open(url, "_blank")
  }

  // 7. Email
  const handleEmail = () => {
    const subject = "শিখনারী প্ল্যাটফর্মে যোগদানের আমন্ত্রণ (১০০ ফ্রি প্রশ্নব্যাংক ক্রেডিট)"
    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(shareMessage)}`
    window.location.href = mailto
  }

  // 8. Native Mobile / Desktop Share Sheet
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function"

  const handleNativeShare = async () => {
    if (!canNativeShare) return
    try {
      await navigator.share({
        title: "শিখনারী প্ল্যাটফর্মে যোগদানের আমন্ত্রণ",
        text: singleLineMessage,
        url: referralLink,
      })
      toast.success("শেয়ারিং সফল হয়েছে!")
    } catch (err: any) {
      if (err.name !== "AbortError") {
        toast.error("শেয়ার করতে সমস্যা হয়েছে।")
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-lg p-0 gap-0 rounded-2xl bg-card border border-border/70 text-foreground overflow-hidden shadow-xl max-h-[88dvh] flex flex-col">
        <DialogHeader className="px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60 bg-muted/20 text-left space-y-0 shrink-0">
          <div className="flex items-start gap-2.5 sm:gap-3 pr-6">
            <div className="size-8 sm:size-9 rounded-xl bg-primary/15 text-primary border border-primary/25 flex items-center justify-center shrink-0 mt-0.5">
              <Share2 className="size-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle className="text-sm sm:text-base font-bold text-foreground tracking-normal leading-snug">
                {title || "আমন্ত্রণ লিংক শেয়ার করুন"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-snug">
                আমন্ত্রিত প্রতিষ্ঠান প্রথম সাবস্ক্রিপশনে পাবে +১০০ এবং আপনি পাবেন +৩০০ ক্রেডিট।
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-4 py-3 sm:px-5 sm:py-4 space-y-3 sm:space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Reward Benefit Callout */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-primary/10 to-indigo-500/10 border border-amber-500/20 dark:border-primary/20 flex items-start gap-3">
            <div className="size-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Gift className="size-4" />
            </div>
            <div className="text-xs font-solaiman leading-relaxed space-y-1">
              <p className="font-bold text-foreground text-sm">
                রেফারেল রিওয়ার্ড: আপনি পাবেন ৩০০ ক্রেডিট, নতুন প্রতিষ্ঠান পাবে ১০০ ক্রেডিট!
              </p>
              <p className="text-muted-foreground text-[11.5px] leading-relaxed">
                আপনার আমন্ত্রণে কোনো প্রতিষ্ঠান যুক্ত হয়ে তাদের <strong>প্রথম সাবস্ক্রিপশন</strong> সম্পন্ন করলেই তারা পাবে <strong>১০০টি বোনাস ক্রেডিট</strong> এবং রেফারকারী হিসেবে আপনার অ্যাকাউন্টেও সাথে সাথে যুক্ত হবে <strong>৩০০টি ক্রেডিট</strong>।
              </p>
            </div>
          </div>

          {/* Referral Link & Code Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-solaiman">
              <span className="font-bold text-foreground">আপনার আমন্ত্রণ লিংক:</span>
              {referralCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold text-xs hover:bg-primary/15 transition-colors cursor-pointer"
                  title="রেফারেল কোড কপি করুন"
                >
                  <span>কোড: {referralCode}</span>
                  {copiedCode ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={referralLink}
                className="h-10 rounded-xl bg-muted/40 border-border text-xs font-mono truncate select-all"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="h-10 px-3.5 rounded-xl border-border bg-card hover:bg-muted text-xs font-bold font-solaiman shrink-0 gap-1.5 cursor-pointer shadow-2xs"
              >
                {copiedLink ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Copy className="size-4 text-muted-foreground" />
                )}
                <span>{copiedLink ? "কপি সম্পন্ন" : "লিংক কপি"}</span>
              </Button>
            </div>
          </div>

          {/* 1-Click Social Media Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-solaiman">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                পছন্দের মাধ্যমে এক ক্লিকে পাঠান:
              </span>
              <span className="text-[11px] text-muted-foreground">
                সরাসরি শেয়ার
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* WhatsApp */}
              <button
                type="button"
                onClick={handleWhatsApp}
                className="h-10 px-3 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="হোয়াটসঅ্যাপে পাঠান"
              >
                <WhatsAppIcon className="size-4 shrink-0" />
                <span>হোয়াটসঅ্যাপ</span>
              </button>

              {/* Messenger */}
              <button
                type="button"
                onClick={handleMessenger}
                className="h-10 px-3 rounded-xl bg-gradient-to-r from-[#0084FF] via-[#0099FF] to-[#A033FF] hover:opacity-95 text-white text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="ফেসবুক মেসেঞ্জারে পাঠান"
              >
                <MessengerIcon className="size-4 shrink-0" />
                <span>মেসেঞ্জার</span>
              </button>

              {/* Facebook */}
              <button
                type="button"
                onClick={handleFacebook}
                className="h-10 px-3 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="ফেসবুকে পোস্ট করুন"
              >
                <FacebookIcon className="size-4 shrink-0" />
                <span>ফেসবুক</span>
              </button>

              {/* Telegram */}
              <button
                type="button"
                onClick={handleTelegram}
                className="h-10 px-3 rounded-xl bg-[#229ED9] hover:bg-[#1f8ec4] text-white text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="টেলিগ্রামে পাঠান"
              >
                <TelegramIcon className="size-4 shrink-0" />
                <span>টেলিগ্রাম</span>
              </button>

              {/* X (Twitter) */}
              <button
                type="button"
                onClick={handleXTwitter}
                className="h-10 px-3 rounded-xl bg-black hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-black text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="এক্স (টুইটার)-এ টুইট করুন"
              >
                <XTwitterIcon className="size-3.5 shrink-0" />
                <span>এক্স (টুইটার)</span>
              </button>

              {/* LinkedIn */}
              <button
                type="button"
                onClick={handleLinkedIn}
                className="h-10 px-3 rounded-xl bg-[#0A66C2] hover:bg-[#095196] text-white text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="লিঙ্কডইনে শেয়ার করুন"
              >
                <LinkedInIcon className="size-3.5 shrink-0" />
                <span>লিঙ্কডইন</span>
              </button>

              {/* Email */}
              <button
                type="button"
                onClick={handleEmail}
                className="h-10 px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-card hover:bg-muted text-foreground text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                title="ইমেইলে আমন্ত্রণ পাঠান"
              >
                <Mail className="size-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>ইমেইল</span>
              </button>

              {/* Native Device Share */}
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="h-10 px-3 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-bold font-solaiman flex items-center justify-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                  title="ফোনের অন্য যেকোনো অ্যাপে পাঠান"
                >
                  <Share2 className="size-4 shrink-0" />
                  <span>অন্যান্য অ্যাপ</span>
                </button>
              )}
            </div>
          </div>

          {/* Invitation Message Preview Box */}
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/70 space-y-2.5 font-solaiman">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground font-solaiman flex items-center gap-1.5">
                <MessageSquare className="size-3.5 text-primary" />
                <span>প্রস্তুতকৃত আমন্ত্রণ বার্তা:</span>
              </span>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyMessage}
                className="h-7 px-2.5 text-xs font-bold text-primary hover:bg-primary/10 gap-1.5 cursor-pointer font-solaiman rounded-lg"
              >
                {copiedMessage ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" />
                    <span className="text-emerald-600">কপি সম্পন্ন!</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    <span>বার্তা কপি করুন</span>
                  </>
                )}
              </Button>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border/50 text-[12.5px] font-solaiman text-foreground/90 leading-relaxed whitespace-pre-line select-all max-h-40 overflow-y-auto">
              {shareMessage}
            </div>

            <p className="text-[11px] text-muted-foreground font-solaiman flex items-center gap-1 leading-normal">
              <Lightbulb className="size-3 text-amber-500 shrink-0" />
              <span>পরামর্শ: বার্তাটি কপি করে শিক্ষক বা প্রাতিষ্ঠানিক গ্রুপে সরাসরি শেয়ার করতে পারেন।</span>
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
