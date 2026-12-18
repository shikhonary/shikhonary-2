import { toBengaliDigits } from "@workspace/utils";
import type { OnlineExamItem } from "../online-exam-data-table";

export type { OnlineExamItem };

export interface ExamClassOption {
  id: string;
  nameEn: string;
  nameBn: string;
}

export interface ExamActionCallbacks {
  onCopyLink: (examCode: string, passcode?: string | null) => void;
  onPublish: (id: string) => void;
  onEnd: (id: string) => void;
  onDelete: (id: string) => void;
  isMutating?: boolean;
}

export function formatExamDurationBn(minutes: number): string {
  if (!minutes) return "০ মিনিট";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(mins)} মিনিট`;
  }
  if (hours > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা`;
  }
  return `${toBengaliDigits(mins)} মিনিট`;
}

export function getExamStatusMeta(status: string): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  switch (status) {
    case "LIVE":
      return {
        label: "লাইভ চলছে",
        dotClass: "bg-emerald-500 animate-pulse",
        badgeClass:
          "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
      };
    case "SCHEDULED":
      return {
        label: "নির্ধারিত",
        dotClass: "bg-sky-500",
        badgeClass:
          "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25",
      };
    case "ENDED":
    case "ARCHIVED":
      return {
        label: "সম্পন্ন",
        dotClass: "bg-muted-foreground/60",
        badgeClass: "bg-muted text-muted-foreground border-border",
      };
    default:
      return {
        label: "খসড়া",
        dotClass: "bg-amber-500",
        badgeClass:
          "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
      };
  }
}
