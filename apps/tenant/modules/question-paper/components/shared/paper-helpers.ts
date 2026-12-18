import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { QuestionPaperItem } from "../question-paper-data-table";

export type { QuestionPaperItem };

export interface AcademicClassOption {
  id: string;
  nameEn: string;
  nameBn: string;
}

export interface PaperActionCallbacks {
  onEdit?: (item: QuestionPaperItem) => void;
  onRename?: (id: string, title: string) => void;
  onPublish?: (id: string, title: string) => void;
  onSaveAsTemplate?: (id: string, title: string) => void;
  onGenerateAnswer?: (id: string, title: string) => void;
  generatingAnswerId?: string | null;
  onDownload?: (id: string, title: string) => void;
  downloadingId?: string | null;
  onDelete: (id: string, title: string) => void;
}

export function formatPaperDurationBn(minutes: number): string {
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

export function formatPaperDateBn(date: string | Date): string {
  return new Date(date).toLocaleDateString("bn-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getPaperSortLabelBn(sort: string): string {
  switch (sort) {
    case "newest":
      return "নতুন তৈরি আগে";
    case "oldest":
      return "পুরাতন তৈরি আগে";
    case "title_asc":
      return "শিরোনাম (A-Z)";
    case "title_desc":
      return "শিরোনাম (Z-A)";
    default:
      return "স্বাভাবিক ক্রম";
  }
}

export function getPaperStatusLabelBn(status: string): string {
  if (status === "Published") return "প্রকাশিত";
  if (status === "Draft") return "খসড়া";
  return "সকল";
}
