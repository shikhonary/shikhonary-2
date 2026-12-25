import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../generated/main/client.js"

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("ERROR: MAIN_DATABASE_URL or DATABASE_URL is not set.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

/**
 * SAFE plan & credit pack sync script.
 * ONLY upserts SubscriptionPlan and CreditPack definitions.
 * NEVER touches Tenant, Subscription, CreditTransaction, or QuestionPaper records.
 */
async function main() {
  console.log("Running SAFE SubscriptionPlan & CreditPack sync (no tenant data touched)...")

  // 1. Ensure legacy "free" plan is deactivated (existing subscriptions stay intact)
  await prisma.subscriptionPlan.updateMany({
    where: { name: "free" },
    data: { isActive: false },
  })

  const plans = [
    {
      name: "free_trial",
      displayName: "ফ্রি ট্রায়াল",
      description: "৭ দিনের জন্য প্ল্যাটফর্ম যাচাই করার সম্পূর্ণ ফ্রি ট্রায়াল (সকল শ্রেণি ও বিষয় উন্মুক্ত)",
      monthlyPriceBDT: 0,
      yearlyPriceBDT: 0,
      isActive: true,
      isPopular: false,
      defaultStudentLimit: 50,
      defaultTeacherLimit: 1,
      defaultExamLimit: 3,
      defaultStorageLimit: 100,
      defaultCreditLimit: 30,
      canCreateExams: true,
      canCollectFees: false,
      canUseLms: false,
      canManageAttendance: false,
      canManageLibrary: false,
      canManageTransport: false,
      canSendSms: false,
      canUseCustomDomain: false,
      canUseAiFeatures: true,
      canExportReports: true,
      features: {
        questionPaperBuilder: {
          questionBankAccess: "FULL",
          isFlatAllClass: true,
          trialDays: 7,
          creditsMonthly: 30,
          creditsYearly: 30,
          paperLimitMonthly: 3,
          paperLimitYearly: 3,
          aiChatbotPaperLimitMonthly: 1,
          aiChatbotPaperLimitYearly: 1,
          omrSheetsMonthly: 30,
          omrSheetsYearly: 30,
          onlineExamsMonthly: 1,
          onlineExamsYearly: 1,
          canRemoveFooterBranding: false,
          bulletPointsBn: [
            "সকল শ্রেণি ও বিষয়ের সম্পূর্ণ প্রশ্নভাণ্ডার (৭ দিন)",
            "প্রশ্নপত্র তৈরি: ৩টি (মোট)",
            "ওএমআর খাতা মূল্যায়ন: ৩০টি খাতা (মোট)",
            "অনলাইন পরীক্ষা: ১টি পরীক্ষা (মোট)",
            "এআই চ্যাটবট অ্যাসিস্ট্যান্ট: ১টি পেপার",
            "৩০টি বোনাস ক্রেডিট অন্তর্ভুক্ত",
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং",
          ],
        },
        coachingManagement: { enabled: false },
      },
    },
    {
      name: "teacher",
      displayName: "টিউটর প্যাক",
      description: "ব্যক্তিগত শিক্ষক ও গৃহশিক্ষকদের জন্য এক দামেই সকল শ্রেণি ও বিষয়ের সেরা প্যাক",
      monthlyPriceBDT: 299,
      yearlyPriceBDT: 2990,
      isActive: true,
      isPopular: false,
      defaultStudentLimit: 200,
      defaultTeacherLimit: 2,
      defaultExamLimit: 360,
      defaultStorageLimit: 500,
      defaultCreditLimit: 100,
      canCreateExams: true,
      canCollectFees: false,
      canUseLms: false,
      canManageAttendance: false,
      canManageLibrary: false,
      canManageTransport: false,
      canSendSms: false,
      canUseCustomDomain: false,
      canUseAiFeatures: true,
      canExportReports: true,
      features: {
        questionPaperBuilder: {
          questionBankAccess: "FULL",
          isFlatAllClass: true,
          creditsMonthly: 100,
          creditsYearly: 1200,
          paperLimitMonthly: 30,
          paperLimitYearly: 360,
          aiChatbotPaperLimitMonthly: 2,
          aiChatbotPaperLimitYearly: 24,
          omrSheetsMonthly: 150,
          omrSheetsYearly: 1800,
          onlineExamsMonthly: 5,
          onlineExamsYearly: 60,
          canRemoveFooterBranding: false,
          bulletPointsBn: [
            "সকল শ্রেণি ও বিষয়ের সম্পূর্ণ প্রশ্নভাণ্ডার (ফ্ল্যাট এক্সেস)",
            "প্রশ্নপত্র তৈরি: ৩০টি / মাস (বা ৩৬০টি / বছর)",
            "ওএমআর খাতা মূল্যায়ন: ১৫০টি খাতা / মাস",
            "অনলাইন পরীক্ষা: ৫টি পরীক্ষা / মাস",
            "এআই চ্যাটবট অ্যাসিস্ট্যান্ট: ২টি পেপার / মাস",
            "মাসিক ১০০ বোনাস ক্রেডিট (ওভারেজ ও AI-এর জন্য)",
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং",
          ],
        },
        coachingManagement: { enabled: false },
      },
    },
    {
      name: "academy",
      displayName: "একাডেমি প্যাক",
      description: "সক্রিয় কোচিং ও একাডেমির সাপ্তাহিক পরীক্ষা, ওএমআর ও অনলাইন মূল্যায়ন",
      monthlyPriceBDT: 1000,
      yearlyPriceBDT: 10000,
      isActive: true,
      isPopular: true,
      defaultStudentLimit: 1000,
      defaultTeacherLimit: 10,
      defaultExamLimit: 1800,
      defaultStorageLimit: 2000,
      defaultCreditLimit: 400,
      canCreateExams: true,
      canCollectFees: false,
      canUseLms: false,
      canManageAttendance: false,
      canManageLibrary: false,
      canManageTransport: false,
      canSendSms: true,
      canUseCustomDomain: false,
      canUseAiFeatures: true,
      canExportReports: true,
      features: {
        questionPaperBuilder: {
          questionBankAccess: "FULL",
          isFlatAllClass: true,
          creditsMonthly: 400,
          creditsYearly: 4800,
          paperLimitMonthly: 150,
          paperLimitYearly: 1800,
          aiChatbotPaperLimitMonthly: 20,
          aiChatbotPaperLimitYearly: 240,
          omrSheetsMonthly: 600,
          omrSheetsYearly: 7200,
          onlineExamsMonthly: 25,
          onlineExamsYearly: 300,
          canRemoveFooterBranding: false,
          bulletPointsBn: [
            "সকল শ্রেণি ও বিষয়ের সম্পূর্ণ প্রশ্নভাণ্ডার (ফ্ল্যাট এক্সেস)",
            "প্রশ্নপত্র তৈরি: ১৫০টি / মাস (বা ১,৮০০টি / বছর)",
            "ওএমআর খাতা মূল্যায়ন: ৬০০টি খাতা / মাস",
            "অনলাইন পরীক্ষা: ২৫টি পরীক্ষা / মাস",
            "এআই চ্যাটবট অ্যাসিস্ট্যান্ট: ২০টি পেপার / মাস",
            "মাসিক ৪০০ বোনাস ক্রেডিট (ওভারেজ ও AI-এর জন্য)",
            "১০টি শিক্ষক/স্টাফ অ্যাকাউন্ট",
          ],
        },
        coachingManagement: { enabled: false },
      },
    },
    {
      name: "campus",
      displayName: "ক্যাম্পাস প্যাক",
      description: "স্কুল, কলেজ ও বৃহৎ প্রতিষ্ঠানের জন্য কাস্টমাইজড হোয়াইট-লেবেল সমাধান",
      monthlyPriceBDT: 2500,
      yearlyPriceBDT: 25000,
      isActive: true,
      isPopular: false,
      defaultStudentLimit: 50000,
      defaultTeacherLimit: 50,
      defaultExamLimit: 6000,
      defaultStorageLimit: 10000,
      defaultCreditLimit: 1200,
      canCreateExams: true,
      canCollectFees: false,
      canUseLms: false,
      canManageAttendance: false,
      canManageLibrary: false,
      canManageTransport: false,
      canSendSms: true,
      canUseCustomDomain: true,
      canUseAiFeatures: true,
      canExportReports: true,
      features: {
        questionPaperBuilder: {
          questionBankAccess: "FULL",
          isFlatAllClass: true,
          creditsMonthly: 1200,
          creditsYearly: 14400,
          paperLimitMonthly: 500,
          paperLimitYearly: 6000,
          aiChatbotPaperLimitMonthly: 60,
          aiChatbotPaperLimitYearly: 720,
          omrSheetsMonthly: 2000,
          omrSheetsYearly: 24000,
          onlineExamsMonthly: 100,
          onlineExamsYearly: 1200,
          canRemoveFooterBranding: true,
          bulletPointsBn: [
            "সকল শ্রেণি ও বিষয়ের সম্পূর্ণ প্রশ্নভাণ্ডার (ফ্ল্যাট এক্সেস)",
            "প্রশ্নপত্র তৈরি: ৫০০টি / মাস (বা ৬,০০০টি / বছর)",
            "ওএমআর খাতা মূল্যায়ন: ২,০০০টি খাতা / মাস",
            "অনলাইন পরীক্ষা: ১০০টি পরীক্ষা / মাস",
            "এআই চ্যাটবট অ্যাসিস্ট্যান্ট: ৬০টি পেপার / মাস",
            "মাসিক ১,২০০ বোনাস ক্রেডিট (ওভারেজ ও AI-এর জন্য)",
            "৫০টি শিক্ষক/স্টাফ অ্যাকাউন্ট ও হোয়াইট-লেবেল ব্র্যান্ডিং",
          ],
        },
        coachingManagement: { enabled: false },
      },
    },
  ]

  for (const plan of plans) {
    const res = await prisma.subscriptionPlan.upsert({
      where: { name: plan.name },
      update: plan,
      create: plan,
    })
    console.log(`Synced plan: ${res.name} (${res.displayName}) — ৳${res.monthlyPriceBDT}/mo, ৳${res.yearlyPriceBDT}/yr`)
  }

  const packs = [
    {
      name: "mini",
      displayName: "মিনি টপ-আপ",
      description: "মাসিক লিমিট শেষে জরুরি অতিরিক্ত পেপার বা OMR স্ক্যানের জন্য",
      credits: 150,
      bonusCredits: 0,
      priceBDT: 150,
      isPopular: false,
      isActive: true,
      position: 1,
    },
    {
      name: "standard",
      displayName: "স্ট্যান্ডার্ড প্যাক",
      description: "অতিরিক্ত পেপার, OMR ও AI ব্যবহারের জন্য সেরা পছন্দ",
      credits: 300,
      bonusCredits: 30,
      priceBDT: 300,
      isPopular: true,
      isActive: true,
      position: 2,
    },
    {
      name: "super-saver",
      displayName: "সুপার প্যাক",
      description: "পরীক্ষার মৌসুমে কোচিংয়ের ভারী OMR ও AI ব্যবহারের জন্য",
      credits: 600,
      bonusCredits: 90,
      priceBDT: 600,
      isPopular: false,
      isActive: true,
      position: 3,
    },
    {
      name: "mega",
      displayName: "মেগা প্যাক",
      description: "স্কুল, কলেজ ও বৃহৎ প্রতিষ্ঠানের অতিরিক্ত ওভারেজ ও AI প্যাক",
      credits: 1200,
      bonusCredits: 240,
      priceBDT: 1200,
      isPopular: false,
      isActive: true,
      position: 4,
    },
  ]

  for (const pack of packs) {
    const res = await prisma.creditPack.upsert({
      where: { name: pack.name },
      update: pack,
      create: pack,
    })
    console.log(`Synced credit pack: ${res.name} (${res.credits}+${res.bonusCredits} credits @ ৳${res.priceBDT})`)
  }

  console.log("Safe sync complete! Zero tenant/subscription/credit records were modified.")
}

main()
  .catch((err) => {
    console.error("Safe sync failed:", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
