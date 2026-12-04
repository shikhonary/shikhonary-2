import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@workspace/ui/components/sonner";
import NextTopLoader from "nextjs-toploader";
import "katex/dist/katex.min.css";
import "@workspace/ui/globals.css";
import { APP_URL } from "@/lib/constants";
import { TRPCReactProvider } from "@/trpc/react";
import { HomeSupportProvider } from "@/modules/support/home-support-provider";
import { HomeSupportWidget } from "@/modules/support/home-support-widget";

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "শিখনারী — স্মার্ট প্রশ্ন ব্যাংক, প্রশ্নপত্র, OMR ও অনলাইন পরীক্ষা প্ল্যাটফর্ম",
    template: "%s | শিখনারী",
  },
  description:
    "বাংলাদেশের শিক্ষক, কোচিং সেন্টার ও শিক্ষাপ্রতিষ্ঠানের জন্য আধুনিক ডিজিটাল প্রশ্ন ব্যাংক, এআই প্রশ্নপত্র বিল্ডার, OMR ভেরিফায়ার এবং অনলাইন পরীক্ষা মূল্যায়ন সিস্টেম।",
  icons: {
    icon: "/Logo.jpg",
    shortcut: "/Logo.jpg",
    apple: "/Logo.jpg",
  },
  keywords: [
    "শিখনারী",
    "প্রশ্ন ব্যাংক",
    "প্রশ্নপত্র তৈরি",
    "OMR সফটওয়্যার",
    "ওএমআর সফটওয়্যার",
    "অনলাইন পরীক্ষা",
    "কোচিং ম্যানেজমেন্ট",
    "বাংলাদেশ এডটেক",
  ],
  openGraph: {
    title: "শিখনারী — ডিজিটাল শিক্ষা ও মূল্যায়ন প্ল্যাটফর্ম",
    description:
      "প্রশ্নপত্র তৈরি, এনসিটিবি প্রশ্ন ব্যাংক, OMR খাতা মূল্যায়ন ও অনলাইন পরীক্ষার সম্পূর্ণ সমাধান।",
    locale: "bn_BD",
    type: "website",
    images: [
      {
        url: "/Logo.jpg",
        width: 1024,
        height: 1024,
        alt: "শিখনারী লোগো",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning data-theme="shikhonary">
      <body
        className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased bg-background text-foreground selection:bg-primary/15 selection:text-primary`}
      >
        <TRPCReactProvider>
          <HomeSupportProvider>
            <NextTopLoader showSpinner={false} color="#4338ca" height={3} />
            {children}
            <HomeSupportWidget />
            <Toaster position="top-right" />
          </HomeSupportProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
