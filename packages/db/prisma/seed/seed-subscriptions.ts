import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../generated/main/client.js"

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("ERROR: MAIN_DATABASE_URL or DATABASE_URL is not set in environment variables.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("Seeding Subscription Plans...")

  // 1. Deactivate old free plan
  await prisma.subscriptionPlan.updateMany({
    where: { name: "free" },
    data: { isActive: false },
  })

  // 1b. Free Trial Pack (ফ্রি ট্রায়াল) - ৳ 0 (7 days)
  await prisma.subscriptionPlan.upsert({
    where: { name: "free_trial" },
    update: {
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
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
    create: {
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
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
  })

  // 2. Teacher Pack (টিউটর প্যাক) - ৳ 299 / month, ৳ 2,990 / year
  const teacherPlan = await prisma.subscriptionPlan.upsert({
    where: { name: "teacher" },
    update: {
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
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
    create: {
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
            "ফুটারে 'Powered by Shikhonary' ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
  })

  // 3. Academy Pack (একাডেমি প্যাক) - ৳ 1,000 / month, ৳ 10,000 / year
  const academyPlan = await prisma.subscriptionPlan.upsert({
    where: { name: "academy" },
    update: {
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
            "১০টি শিক্ষক/স্টাফ অ্যাকাউন্ট"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
    create: {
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
            "১০টি শিক্ষক/স্টাফ অ্যাকাউন্ট"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
  })

  // 4. Campus Pack (ক্যাম্পাস প্যাক) - ৳ 2,500 / month, ৳ 25,000 / year
  const campusPlan = await prisma.subscriptionPlan.upsert({
    where: { name: "campus" },
    update: {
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
            "৫০টি শিক্ষক/স্টাফ অ্যাকাউন্ট ও হোয়াইট-লেবেল ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
    create: {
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
            "৫০টি শিক্ষক/স্টাফ অ্যাকাউন্ট ও হোয়াইট-লেবেল ব্র্যান্ডিং"
          ]
        },
        coachingManagement: { enabled: false }
      },
    },
  })

  console.log("Seeding Institutions (Tenants)...")

  const findGeoIds = async (geography: {
    division: string
    district: string
    upazila: string
    union: string
  }) => {
    const matched = await prisma.union.findFirst({
      where: {
        name: { equals: geography.union, mode: "insensitive" },
        upazila: {
          name: { equals: geography.upazila, mode: "insensitive" },
          district: {
            name: { equals: geography.district, mode: "insensitive" },
            division: {
              name: { equals: geography.division, mode: "insensitive" },
            },
          },
        },
      },
      select: {
        id: true,
        upazilaId: true,
        upazila: {
          select: {
            districtId: true,
            district: {
              select: {
                divisionId: true,
              },
            },
          },
        },
      },
    })
    return matched
      ? {
          unionId: matched.id,
          upazilaId: matched.upazilaId,
          districtId: matched.upazila.districtId,
          divisionId: matched.upazila.district.divisionId,
        }
      : {
          unionId: null,
          upazilaId: null,
          districtId: null,
          divisionId: null,
        }
  }

  const savarGeo = await findGeoIds({
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    union: "Savar Sadar",
  })

  const dhamraiGeo = await findGeoIds({
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Dhamrai",
    union: "Dhamrai Sadar",
  })

  const gazipurGeo = await findGeoIds({
    division: "Dhaka",
    district: "Gazipur",
    upazila: "Gazipur Sadar",
    union: "Gazipur Sadar",
  })

  const savarTenant = await prisma.tenant.upsert({
    where: { slug: "savar-up" },
    update: {
      ...savarGeo,
      eiin: "107845",
      board: "Dhaka",
      address: "Savar, Dhaka",
    },
    create: {
      slug: "savar-up",
      name: "Savar High School",
      nameBn: "সাভার উচ্চ বিদ্যালয়",
      type: "SCHOOL",
      ...savarGeo,
      principalName: "Md. Rahim Uddin",
      principalSignature: "https://example.com/signatures/savar-sec.png",
      vicePrincipalName: "Vice Principal Savar",
      vicePrincipalSignature: "https://example.com/signatures/savar-chair.png",
      email: "info@savar.uphub.gov.bd",
      phone: "+880 1700-000001",
      isActive: true,
      eiin: "107845",
      board: "Dhaka",
      address: "Savar, Dhaka",
    },
  })

  const dhamraiTenant = await prisma.tenant.upsert({
    where: { slug: "dhamrai-up" },
    update: {
      ...dhamraiGeo,
      eiin: "107932",
      board: "Dhaka",
      address: "Dhamrai, Dhaka",
    },
    create: {
      slug: "dhamrai-up",
      name: "Dhamrai Model School",
      nameBn: "ধামরাই মডেল স্কুল",
      type: "SCHOOL",
      ...dhamraiGeo,
      principalName: "Abul Kalam",
      principalSignature: "https://example.com/signatures/dhamrai-sec.png",
      vicePrincipalName: "Vice Principal Dhamrai",
      vicePrincipalSignature: "https://example.com/signatures/dhamrai-chair.png",
      email: "info@dhamrai.uphub.gov.bd",
      phone: "+880 1700-000002",
      isActive: true,
      eiin: "107932",
      board: "Dhaka",
      address: "Dhamrai, Dhaka",
    },
  })

  const gazipurTenant = await prisma.tenant.upsert({
    where: { slug: "gazipur-up" },
    update: {
      ...gazipurGeo,
      eiin: "109012",
      board: "Dhaka",
      address: "Gazipur, Dhaka",
    },
    create: {
      slug: "gazipur-up",
      name: "Gazipur College & Academy",
      nameBn: "গাজীপুর কলেজ ও একাডেমি",
      type: "SCHOOL",
      ...gazipurGeo,
      principalName: "Fazlul Haque",
      principalSignature: "https://example.com/signatures/gazipur-sec.png",
      vicePrincipalName: "Vice Principal Gazipur",
      vicePrincipalSignature: "https://example.com/signatures/gazipur-chair.png",
      email: "info@gazipur.uphub.gov.bd",
      phone: "+880 1700-000003",
      isActive: true,
      eiin: "109012",
      board: "Dhaka",
      address: "Gazipur, Dhaka",
    },
  })

  console.log("Seeding Subscriptions linked to Tenants...")

  const tenantSubscriptions = [
    {
      tenantId: savarTenant.id,
      planId: teacherPlan.id,
      status: "ACTIVE",
      billingCycle: "YEARLY",
      pricePerMonth: 299,
      pricePerYear: 2990,
      currentPeriodStart: new Date("2026-01-01"),
      currentPeriodEnd: new Date("2026-12-31"),
    },
    {
      tenantId: dhamraiTenant.id,
      planId: academyPlan.id,
      status: "ACTIVE",
      billingCycle: "YEARLY",
      pricePerMonth: 1000,
      pricePerYear: 10000,
      currentPeriodStart: new Date("2026-01-01"),
      currentPeriodEnd: new Date("2026-12-31"),
    },
    {
      tenantId: gazipurTenant.id,
      planId: campusPlan.id,
      status: "ACTIVE",
      billingCycle: "YEARLY",
      pricePerMonth: 2500,
      pricePerYear: 25000,
      currentPeriodStart: new Date("2026-01-01"),
      currentPeriodEnd: new Date("2026-12-31"),
    },
  ]

  for (const sub of tenantSubscriptions) {
    await prisma.subscription.upsert({
      where: { tenantId: sub.tenantId },
      update: sub,
      create: sub,
    })
    console.log(`Seeded subscription for tenant ID ${sub.tenantId}`)
  }

  console.log("Successfully seeded plans, tenants and subscriptions into database.")
}

main()
  .catch((e) => {
    console.error("Error seeding subscriptions:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
