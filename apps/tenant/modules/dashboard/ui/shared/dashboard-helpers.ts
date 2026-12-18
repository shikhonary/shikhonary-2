import { toBengaliDigits } from "@/modules/subscription-plan/utils";

export function getBengaliGreeting(): string {
  const now = new Date();
  const dhakaHour = parseInt(
    now.toLocaleString("en-US", {
      timeZone: "Asia/Dhaka",
      hour12: false,
      hour: "numeric",
    }),
    10
  );

  if (dhakaHour >= 5 && dhakaHour < 12) return "শুভ সকাল";
  if (dhakaHour >= 12 && dhakaHour < 15) return "শুভ দুপুর";
  if (dhakaHour >= 15 && dhakaHour < 18) return "শুভ অপরাহ্ন";
  if (dhakaHour >= 18 && dhakaHour < 22) return "শুভ সন্ধ্যা";
  return "শুভ রাত্রি";
}

export function getBengaliTodayLabel(): string {
  const now = new Date();
  return now.toLocaleDateString("bn-BD", {
    timeZone: "Asia/Dhaka",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function formatBengaliShortTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("bn-BD", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBengaliRelativeDate(date: Date | string): string {
  const d = new Date(date);
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "এইমাত্র";
  if (diffMins < 60) return `${toBengaliDigits(diffMins)} মিনিট আগে`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${toBengaliDigits(diffHours)} ঘণ্টা আগে`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${toBengaliDigits(diffDays)} দিন আগে`;

  return d.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "short",
  });
}

export function formatHistoryActionLabel(action: string): string {
  switch (action) {
    case "CREATED":
      return "নতুন প্রশ্নপত্র তৈরি";
    case "PUBLISHED":
      return "প্রশ্নপত্র প্রকাশিত";
    case "QUESTION_ADDED":
      return "প্রশ্ন সংযুক্ত করা হয়েছে";
    case "QUESTION_REMOVED":
      return "প্রশ্ন অপসারণ করা হয়েছে";
    case "SETTINGS_UPDATED":
      return "লেআউট ও সেটিংস আপডেট";
    case "DISTRIBUTION_CHANGED":
      return "নম্বর বণ্টন পরিবর্তন";
    default:
      return "প্রশ্নপত্র আপডেট";
  }
}

export function getOnlineExamStatusMeta(status: string): {
  label: string;
  tone: "live" | "scheduled" | "ended" | "draft";
} {
  switch (status) {
    case "LIVE":
      return { label: "লাইভ চলছে", tone: "live" };
    case "SCHEDULED":
      return { label: "নির্ধারিত", tone: "scheduled" };
    case "ENDED":
    case "ARCHIVED":
      return { label: "সম্পন্ন", tone: "ended" };
    default:
      return { label: "খসড়া", tone: "draft" };
  }
}
