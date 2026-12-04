"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  PenTool,
  Printer,
  Sparkles,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

type CategoryId = "core" | "bangla" | "english" | "writing";

type PreviewKind =
  | "cq"
  | "mcq"
  | "math"
  | "dan-bam"
  | "juktoborno"
  | "sa"
  | "substitution"
  | "clues"
  | "comprehension"
  | "changing"
  | "form"
  | "application"
  | "generic";

interface QuestionTypeShowcaseItem {
  id: string;
  label: string;
  subjectLabel: string;
  marksLabel: string;
  layoutHint: string;
  category: CategoryId;
  previewKind: PreviewKind;
  sampleInstruction?: string;
  samplePrompt?: string;
  sampleLines?: string[];
  hasRichPreview?: boolean;
}

const CATEGORIES: Array<{
  id: CategoryId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "core", label: "বোর্ড ও মূল", shortLabel: "বোর্ড ও মূল", icon: GraduationCap },
  { id: "bangla", label: "বাংলা ও ব্যাকরণ", shortLabel: "বাংলা", icon: BookOpen },
  { id: "english", label: "ইংরেজি ও রিডিং", shortLabel: "ইংরেজি", icon: FileSpreadsheet },
  { id: "writing", label: "রাইটিং ও ফরম", shortLabel: "রাইটিং", icon: PenTool },
];

const QUESTION_TYPE_ITEMS: QuestionTypeShowcaseItem[] = [
  // 1. Core & Board (9)
  {
    id: "cq",
    label: "সৃজনশীল (CQ)",
    subjectLabel: "নবম-দশম • পদার্থবিজ্ঞান",
    marksLabel: "১ + ২ + ৩ + ৪ = ১০",
    layoutHint: "উদ্দীপক বক্স ও ৪ স্তরের নম্বর বণ্টন",
    category: "core",
    previewKind: "cq",
    hasRichPreview: true,
  },
  {
    id: "mcq",
    label: "বহুনির্বাচনি (MCQ)",
    subjectLabel: "এসএসসি • সাধারণ বিজ্ঞান",
    marksLabel: "প্রতিটি ১ নম্বর",
    layoutHint: "ক, খ, গ, ঘ ২-কলাম বৃত্ত অপশন",
    category: "core",
    previewKind: "mcq",
    hasRichPreview: true,
  },
  {
    id: "math-question",
    label: "গণিত প্রশ্ন",
    subjectLabel: "অষ্টম শ্রেণি • গণিত",
    marksLabel: "২ + ৪ + ৪ = ১০",
    layoutHint: "LaTeX সমীকরণ ও জ্যামিতি সাপোর্ট",
    category: "core",
    previewKind: "math",
    hasRichPreview: true,
  },
  {
    id: "sa",
    label: "সংক্ষিপ্ত-উত্তর (SA)",
    subjectLabel: "সপ্তম শ্রেণি • ইতিহাস",
    marksLabel: "প্রতিটি ২ নম্বর",
    layoutHint: "সারিবদ্ধ প্রশ্ন ও নম্বর কলাম",
    category: "core",
    previewKind: "sa",
    sampleInstruction: "নিচের যেকোনো ৫টি প্রশ্নের সংক্ষিপ্ত উত্তর দাও:",
    sampleLines: [
      "(ক) প্রাচীন বাংলার দুটি প্রধান জনপদের নাম লেখ।",
      "(খ) ভাষা আন্দোলনের তাৎপর্য দুটি বাক্যে বর্ণনা কর।",
      "(গ) মুক্তিযুদ্ধের সেক্টর কয়টি ছিল ও কেন ভাগ করা হয়েছিল?",
    ],
  },
  {
    id: "pbq",
    label: "অনুচ্ছেদভিত্তিক (PBQ)",
    subjectLabel: "ষষ্ঠ শ্রেণি • বাংলা ১ম পত্র",
    marksLabel: "৫ নম্বর",
    layoutHint: "উদ্দীপক অনুচ্ছেদ + সংযুক্ত উপপ্রশ্ন",
    category: "core",
    previewKind: "generic",
    sampleInstruction: "নিচের অনুচ্ছেদটি পড়ে ১ ও ২ নং প্রশ্নের উত্তর দাও:",
    samplePrompt:
      "নদীর তীরে জমে থাকা পলিমাটি যেমন নতুন ফসলের সম্ভাবনা জাগায়, তেমনি মানুষের অধ্যবসায় জীবনকে গড়ে তোলে।",
    sampleLines: [
      "১. পলিমাটিকে কিসের সাথে তুলনা করা হয়েছে?",
      "২. অধ্যবসায় কীভাবে জীবনের মোড় ঘুরিয়ে দেয়?",
    ],
  },
  {
    id: "cs",
    label: "সহপাঠ অংশ (CS)",
    subjectLabel: "এসএসসি • উপন্যাস ও নাটক",
    marksLabel: "১০ নম্বর",
    layoutHint: "সহপাঠ ও নাট্যাংশ বিশেষ লেআউট",
    category: "core",
    previewKind: "generic",
    sampleInstruction: "উদ্দীপকটি পড়ে কাকতাড়ুয়া/বহিপীর অংশের আলোকে উত্তর দাও:",
    sampleLines: [
      "(ক) বুধার চরিত্রে সাহসিকতার কোন দিকটি ফুটে উঠেছে?",
      "(খ) উদ্দীপকের ভাবের সাথে উপন্যাসের মূল বক্তব্যের তুলনা কর।",
    ],
  },
  {
    id: "descriptive",
    label: "রচনামূলক প্রশ্ন",
    subjectLabel: "এইচএসসি • পৌরনীতি",
    marksLabel: "১০ নম্বর",
    layoutHint: "পূর্ণাঙ্গ বর্ণনামূলক ব্লক",
    category: "core",
    previewKind: "generic",
    sampleInstruction: "যেকোনো ২টি রচনামূলক প্রশ্নের উত্তর দাও:",
    sampleLines: [
      "১। সুশাসন প্রতিষ্ঠায় তথ্য অধিকার আইনের ভূমিকা আলোচনা কর।",
      "২। বাংলাদেশের স্থানীয় সরকার ব্যবস্থার গঠন ও কার্যাবলি লেখ।",
    ],
  },
  {
    id: "short-question",
    label: "সংক্ষিপ্ত প্রশ্ন",
    subjectLabel: "পঞ্চম শ্রেণি • বাংলাদেশ ও বিশ্বপরিচয়",
    marksLabel: "প্রতিটি ২ নম্বর",
    layoutHint: "কম্প্যাক্ট প্রশ্ন সারি",
    category: "core",
    previewKind: "generic",
    sampleInstruction: "সংক্ষেপে নিচের প্রশ্নগুলোর উত্তর দাও:",
    sampleLines: [
      "(ক) বাংলাদেশের জলবায়ু কোন প্রকৃতির?",
      "(খ) সুন্দরবনের দুটি প্রধান বৃক্ষের নাম লেখ।",
    ],
  },
  {
    id: "number-in-words",
    label: "কথায় লেখ",
    subjectLabel: "তৃতীয় শ্রেণি • প্রাথমিক গণিত",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "২-কলাম অংক ও শূন্যস্থান ফরম্যাট",
    category: "core",
    previewKind: "generic",
    sampleInstruction: "নিচের সংখ্যাগুলো কথায় ও অংকে লেখ:",
    sampleLines: [
      "(ক) ৪৫,৮২০   (খ) ৯০,০০৭   (গ) ১,২৪,৫১০",
      "(ঘ) পঁচাত্তর হাজার চারশত বারো = ____________",
    ],
  },

  // 2. Bangla Literature & Grammar (17)
  {
    id: "dan-bam-milkoron",
    label: "ডান-বাম মিলকরণ",
    subjectLabel: "পঞ্চম-সপ্তম • বাংলা / বাওবি",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "স্বয়ংক্রিয় ২-কলাম বর্ডারযুক্ত টেবিল",
    category: "bangla",
    previewKind: "dan-bam",
    hasRichPreview: true,
  },
  {
    id: "juktoborno",
    label: "যুক্তবর্ণ",
    subjectLabel: "প্রাথমিক ও মাধ্যমিক • বাংলা",
    marksLabel: "২ × ৫ = ১০",
    layoutHint: "বর্ণ বিভাজন + শব্দ ও বাক্য তৈরি",
    category: "bangla",
    previewKind: "juktoborno",
    hasRichPreview: true,
  },
  {
    id: "shuddho-ashuddho",
    label: "শুদ্ধ-অশুদ্ধ নির্ণয়",
    subjectLabel: "দশম শ্রেণি • বাংলা ২য় পত্র",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "বাক্য ও বানান শুদ্ধিকরণ তালিকা",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের যেকোনো ৫টি অশুদ্ধ বাক্য বা বানান শুদ্ধ করে লেখ:",
    sampleLines: [
      "(ক) স্বপরিবারে বেড়াতে গেলাম।   (খ) অদ্যাপি পড়া শেষ হয়নি।",
      "(গ) গীতাঞ্জলী একটি কাব্যগ্রন্থ।   (ঘ) কেবলমাত্র তুমি যেতে পারবে।",
    ],
  },
  {
    id: "summary",
    label: "সারাংশ",
    subjectLabel: "এসএসসি • বাংলা ২য় পত্র",
    marksLabel: "১০ নম্বর",
    layoutHint: "বক্সেড গদ্য অনুচ্ছেদ ও শিরোনাম",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের অনুচ্ছেদটির মূলভাব সংক্ষেপে সারাংশ আকারে লেখ:",
    samplePrompt:
      "মানুষের মূল্য কোথায়? চরিত্রে, মনুষ্যত্বে, জ্ঞান ও কর্মে। বস্তুত চরিত্রবলেই মানুষ জীবনে প্রকৃত মর্যাদা লাভ করে...",
  },
  {
    id: "essence",
    label: "সারমর্ম",
    subjectLabel: "অষ্টম-দশম • বাংলা ২য় পত্র",
    marksLabel: "১০ নম্বর",
    layoutHint: "কবিতার স্তবক ফরম্যাটিং ব্লক",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের কবিতাংশের সারমর্ম লেখ:",
    samplePrompt:
      "নদীর এপার কহে ছাড়িয়া নিঃশ্বাস, ওপারেতে সর্বসুখ আমার বিশ্বাস। নদীর ওপার বসি দীর্ঘশ্বাস ছাড়ে...",
  },
  {
    id: "thought-expansion",
    label: "ভাব-সম্প্রসারণ",
    subjectLabel: "এসএসসি / এইচএসসি • বাংলা",
    marksLabel: "১০ নম্বর",
    layoutHint: "মূল-উদ্ধৃতি ও ক/খ বিকল্প সাপোর্ট",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "যেকোনো ১টি বিষয়ের ভাব-সম্প্রসারণ লেখ:",
    sampleLines: [
      "(ক) দুর্জন বিদ্বান হইলেও পরিত্যাজ্য।",
      "(খ) গ্রন্থগত বিদ্যা আর পরহস্তে ধন, নহে বিদ্যা নহে ধন হলে প্রয়োজন।",
    ],
  },
  {
    id: "sadhu-to-cholito",
    label: "সাধু থেকে চলিত",
    subjectLabel: "অষ্টম শ্রেণি • বাংলা ব্যাকরণ",
    marksLabel: "৫ নম্বর",
    layoutHint: "অনুচ্ছেদ রূপান্তর ফরম্যাট",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের অনুচ্ছেদটি সাধুরীতি থেকে চলিত রীতিতে রূপান্তর কর:",
    samplePrompt:
      "তিনি তখন বাড়িতে যাইতেছিলেন এবং পথে তাহার এক বন্ধুর সহিত সাক্ষাৎ হইল। তাহারা অনেকক্ষণ কথাবার্তা বলিলেন।",
  },
  {
    id: "pod-nirnoy",
    label: "পদ নির্ণয়",
    subjectLabel: "ষষ্ঠ-অষ্টম • বাংলা ব্যাকরণ",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "রেখাঙ্কিত শব্দে পদ চিহ্নিতকরণ",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের বাক্যগুলোর নিম্নরেখ শব্দের পদ নির্ণয় কর:",
    sampleLines: [
      "(ক) সবুজ মাঠের ওপারে সূর্য ডুবেছে।",
      "(খ) সে দ্রুত হাঁটতে হাঁটতে বিদ্যালয়ে পৌঁছাল।",
    ],
  },
  {
    id: "ek-kothay-prokash",
    label: "এক কথায় প্রকাশ",
    subjectLabel: "পঞ্চম-দশম • বাংলা ব্যাকরণ",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "২-কলাম গ্রিড ফরম্যাট",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের বাক্যাংশগুলোকে এক কথায় প্রকাশ কর:",
    sampleLines: [
      "(ক) যা পূর্বে দেখা যায়নি     (খ) উপকারীর উপকার যে স্বীকার করে",
      "(গ) আকাশে চড়ে যে         (ঘ) জয় করার ইচ্ছা",
    ],
  },
  {
    id: "opposite-word",
    label: "বিপরীত শব্দ",
    subjectLabel: "চতুর্থ-নবম • বাংলা ২য়",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "মূল শব্দ → বিপরীত শব্দ জোড়া",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "প্রদত্ত শব্দগুলোর বিপরীত শব্দ লিখে বাক্যে প্রয়োগ কর:",
    sampleLines: ["উন্নতি • কৃতজ্ঞ • প্রাচীন • আদান • সার্থক"],
  },
  {
    id: "synonym",
    label: "সমার্থক শব্দ",
    subjectLabel: "নবম-দশম • বাংলা ব্যাকরণ",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "২টি করে প্রতিশব্দ লেখার ব্লক",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের প্রতিটি শব্দের দুটি করে সমার্থক শব্দ লেখ:",
    sampleLines: ["আকাশ • সূর্য • পানি • পর্বত • বৃক্ষ"],
  },
  {
    id: "word-meaning",
    label: "শব্দার্থ",
    subjectLabel: "প্রাথমিক ও মাধ্যমিক • বাংলা",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "অধ্যায়ভিত্তিক শব্দার্থ গ্রিড",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের শব্দগুলোর অর্থ লেখ:",
    sampleLines: ["অধীর • নিস্তব্ধ • প্রান্তর • শঙ্কিত • স্বজন"],
  },
  {
    id: "gender-change",
    label: "লিঙ্গ পরিবর্তন",
    subjectLabel: "ষষ্ঠ-অষ্টম • বাংলা ২য় পত্র",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "শব্দ রূপান্তর ফরম্যাট",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের শব্দগুলোর লিঙ্গ পরিবর্তন কর:",
    sampleLines: ["শিক্ষক • গায়ক • বিদ্বান • নদ • সম্রাট"],
  },
  {
    id: "poem-essence",
    label: "কবিতার মূলভাব",
    subjectLabel: "পঞ্চম শ্রেণি • বাংলা",
    marksLabel: "৫ নম্বর",
    layoutHint: "কবিতার চরণ ও প্রশ্ন",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "কবিতাংশটুকু পড়ে মূলভাব নিজের ভাষায় লেখ:",
    samplePrompt: "থাকব নাকো বদ্ধ ঘরে, দেখব এবার জগৎটাকে—কেমন করে ঘুরছে মানুষ যুগান্তরের ঘূর্ণিপাকে।",
  },
  {
    id: "prose-essence",
    label: "গদ্যের মূলভাব",
    subjectLabel: "ষষ্ঠ-অষ্টম • বাংলা ১ম",
    marksLabel: "৫ নম্বর",
    layoutHint: "গদ্যাংশের মূল বক্তব্য বিশ্লেষণ",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "প্রদত্ত গদ্যাংশের মূল বক্তব্য সংক্ষেপে লেখ:",
    samplePrompt: "সততা ও সময়ানুবর্তিতা মানুষের জীবনকে শৃঙ্খলাবদ্ধ ও সফল করে তোলে।",
  },
  {
    id: "poem",
    label: "কবিতা",
    subjectLabel: "তৃতীয়-পঞ্চম • বাংলা",
    marksLabel: "১০ নম্বর",
    layoutHint: "দাড়ি-কমা ঠিক রেখে চরণ লিখন",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "কবির নামসহ 'সংকল্প' কবিতার প্রথম ৮ লাইন মুখস্থ লেখ:",
  },
  {
    id: "make-sentences",
    label: "বাক্য গঠন",
    subjectLabel: "চতুর্থ-ষষ্ঠ • বাংলা / ইংরেজি",
    marksLabel: "১ × ৫ = ৫",
    layoutHint: "শব্দ থেকে অর্থবোধক বাক্য",
    category: "bangla",
    previewKind: "generic",
    sampleInstruction: "নিচের শব্দ বা বাগধারাগুলো দিয়ে অর্থবোধক বাক্য রচনা কর:",
    sampleLines: ["শরতের আকাশ • আকাশ-পাতাল • নিরলস • মাতৃভূমি"],
  },

  // 3. English Grammar & Reading (12)
  {
    id: "substitution-table",
    label: "Substitution Table",
    subjectLabel: "SSC • English 2nd Paper",
    marksLabel: "1 × 5 = 5",
    layoutHint: "স্বয়ংক্রিয় ৩-কলাম বর্ডারযুক্ত টেবিল",
    category: "english",
    previewKind: "substitution",
    hasRichPreview: true,
  },
  {
    id: "seen-comprehension",
    label: "Seen Comprehension (1 & 2)",
    subjectLabel: "SSC / HSC • English 1st Paper",
    marksLabel: "10 + 5 Marks",
    layoutHint: "Flow Chart, Info Transfer ও True/False",
    category: "english",
    previewKind: "comprehension",
    hasRichPreview: true,
  },
  {
    id: "fill-clues",
    label: "Fill in Blanks (with Clues)",
    subjectLabel: "SSC • English 2nd Paper",
    marksLabel: "0.5 × 10 = 5",
    layoutHint: "উপরের ওয়ার্ড-ব্যাংক বক্স + শূন্যস্থান",
    category: "english",
    previewKind: "clues",
    hasRichPreview: true,
  },
  {
    id: "changing-sentences",
    label: "Changing Sentences",
    subjectLabel: "SSC / HSC • Grammar",
    marksLabel: "1 × 5 = 5",
    layoutHint: "ব্র্যাকেটে নির্দেশনাসহ বাক্য তালিকা",
    category: "english",
    previewKind: "changing",
    hasRichPreview: true,
  },
  {
    id: "fill-without-clues",
    label: "Fill in Blanks (without Clues)",
    subjectLabel: "Class 8–10 • English",
    marksLabel: "0.5 × 10 = 5",
    layoutHint: "ক্লু ছাড়া অনুচ্ছেদ শূন্যস্থান",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Fill in the blanks with suitable words:",
    samplePrompt:
      "Education is the (a) ___ of a nation. No nation can (b) ___ without education. It removes the (c) ___ of ignorance.",
  },
  {
    id: "right-form-verbs",
    label: "Right Form of Verbs",
    subjectLabel: "SSC • English 2nd Paper",
    marksLabel: "0.5 × 10 = 5",
    layoutHint: "ব্র্যাকেট ভার্ব / বক্স ফরম্যাট",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Complete the passage with right forms of verbs:",
    samplePrompt:
      "Student life (a) ___ (be) the golden season of life. Every student should (b) ___ (utilize) time properly.",
  },
  {
    id: "rearrange",
    label: "Rearrange",
    subjectLabel: "SSC / HSC • English 1st Paper",
    marksLabel: "8 Marks",
    layoutHint: "a–h এলোমেলো বাক্য ক্রমবিন্যাস",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Put the following parts of the story in correct order:",
    sampleLines: [
      "(a) He saw a spider trying hard to reach the ceiling.",
      "(b) Robert Bruce was the king of Scotland.",
      "(c) The spider failed six times but succeeded on the seventh.",
    ],
  },
  {
    id: "punctuation",
    label: "Punctuation & Capitalization",
    subjectLabel: "Class 7–10 • English",
    marksLabel: "5 Marks",
    layoutHint: "ডায়ালগ ও বিরামচিহ্ন অনুশীলন",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Use capitals and punctuation marks where necessary:",
    samplePrompt: "how are you rahim said karim im fine thank you replied rahim",
  },
  {
    id: "parts-of-speech",
    label: "Parts of Speech",
    subjectLabel: "Class 6–8 • Grammar",
    marksLabel: "5 Marks",
    layoutHint: "আন্ডারলাইনকৃত শব্দ চিহ্নিতকরণ",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Identify the parts of speech of the underlined words:",
    sampleLines: [
      "(a) Honesty is the best policy.   (b) She runs very fast.",
    ],
  },
  {
    id: "verb-tense",
    label: "Verb Tense",
    subjectLabel: "Class 5–8 • Grammar",
    marksLabel: "5 Marks",
    layoutHint: "টেন্স রূপান্তর ও চিহ্নিতকরণ",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Rewrite the sentences according to the given tense:",
    sampleLines: [
      "(a) He writes a letter. (Past Continuous)",
      "(b) They played cricket. (Future Indefinite)",
    ],
  },
  {
    id: "make-question",
    label: "Make Question (WH)",
    subjectLabel: "Class 5 • Primary English",
    marksLabel: "2 × 5 = 10",
    layoutHint: "আন্ডারলাইন অংশ থেকে WH-প্রশ্ন",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Make WH-questions from the given statements:",
    sampleLines: [
      "(a) Sima lives in Sylhet.   (b) They go to school at 9 am.",
    ],
  },
  {
    id: "grammar-question",
    label: "Grammar Question",
    subjectLabel: "SSC • Suffix-Prefix / Tag",
    marksLabel: "5 Marks",
    layoutHint: "Tag Questions, Narration ও Prefix-Suffix",
    category: "english",
    previewKind: "generic",
    sampleInstruction: "Complete the statements with appropriate tag questions:",
    sampleLines: [
      "(a) Let's go out for a walk, _______?",
      "(b) Nobody believes a liar, _______?",
    ],
  },

  // 4. Writing & Forms (7)
  {
    id: "form-fillup",
    label: "ফরম পূরণ (Form Fillup)",
    subjectLabel: "পঞ্চম / অষ্টম • ইংরেজি ও বাংলা",
    marksLabel: "৫ নম্বর",
    layoutHint: "বর্ডারযুক্ত প্রিন্ট-রেডি ফরম কার্ড",
    category: "writing",
    previewKind: "form",
    hasRichPreview: true,
  },
  {
    id: "application",
    label: "আবেদন পত্র (Application)",
    subjectLabel: "এসএসসি • বাংলা ও ইংরেজি",
    marksLabel: "১০ নম্বর",
    layoutHint: "প্রতিষ্ঠানের নাম, বিষয় ও বিকল্প ফরম্যাট",
    category: "writing",
    previewKind: "application",
    hasRichPreview: true,
  },
  {
    id: "news-report",
    label: "সংবাদ প্রতিবেদন",
    subjectLabel: "এসএসসি / এইচএসসি • বাংলা ২য়",
    marksLabel: "১০ নম্বর",
    layoutHint: "নিজস্ব প্রতিবেদক শিরোনাম ও নির্দেশনা",
    category: "writing",
    previewKind: "generic",
    sampleInstruction: "নিচের বিষয়ের ওপর একটি সংবাদ প্রতিবেদন রচনা কর:",
    samplePrompt:
      "তোমার এলাকায় বৃক্ষরোপণ সপ্তাহ ও পরিবেশ সংরক্ষণ কর্মসূচি উদযাপন সম্পর্কে পত্রিকায় প্রকাশের উপযোগী প্রতিবেদন তৈরি কর।",
  },
  {
    id: "letter",
    label: "ব্যক্তিগত চিঠি / E-mail",
    subjectLabel: "মাধ্যমিক • বাংলা ও ইংরেজি",
    marksLabel: "১০ নম্বর",
    layoutHint: "প্রেক্ষাপট ও প্রাপকের ঠিকানাসহ ব্লক",
    category: "writing",
    previewKind: "generic",
    sampleInstruction: "কম্পিউটার শিক্ষার গুরুত্ব বর্ণনা করে ছোট ভাইয়ের কাছে একটি পত্র লেখ।",
  },
  {
    id: "paragraph",
    label: "অনুচ্ছেদ (Paragraph)",
    subjectLabel: "SSC / HSC • Writing",
    marksLabel: "10 Marks",
    layoutHint: "গাইডিং প্রশ্ন (a–e) সহ অনুচ্ছেদ",
    category: "writing",
    previewKind: "generic",
    sampleInstruction: "Write a paragraph on 'A Book Fair' answering the questions:",
    sampleLines: [
      "(a) What is a book fair?   (b) When and where is it held?",
      "(c) What kinds of books are available?   (d) How do visitors enjoy it?",
    ],
  },
  {
    id: "essay",
    label: "রচনা (Essay / Composition)",
    subjectLabel: "এসএসসি / এইচএসসি • বাংলা ২য়",
    marksLabel: "২০ নম্বর",
    layoutHint: "সংকেত ও শিরোনামসহ ৩–৪টি বিকল্প",
    category: "writing",
    previewKind: "generic",
    sampleInstruction: "যেকোনো ১টি বিষয়ে প্রবন্ধ রচনা কর (সংকেতসহ):",
    sampleLines: [
      "(ক) বাংলাদেশের পর্যটন শিল্প ও অর্থনৈতিক সম্ভাবনা",
      "(খ) বিজ্ঞান ও আধুনিক তথ্যপ্রযুক্তির কল্যাণকর দিক",
    ],
  },
  {
    id: "short-composition",
    label: "শর্ট কম্পোজিশন",
    subjectLabel: "Class 5–8 • English",
    marksLabel: "10 Marks",
    layoutHint: "Clues ও শব্দসীমা নির্দেশনা",
    category: "writing",
    previewKind: "generic",
    sampleInstruction:
      "Write a short composition on 'Your Favourite Hobby' in 5 sentences:",
    sampleLines: [
      "Clues: Gardening • Morning time • Flowers & vegetables • Mental peace",
    ],
  },
];

function QuestionPaperPreviewBody({ item }: { item: QuestionTypeShowcaseItem }) {
  switch (item.previewKind) {
    case "cq":
      return (
        <div className="space-y-3 text-slate-900 font-solaiman">
          <div className="rounded-lg border border-slate-300 bg-slate-50/70 p-3 text-xs leading-relaxed">
            <span className="font-bold">১। উদ্দীপক: </span>
            একটি ৪ কেজি ভরের বস্তু স্থির অবস্থা থেকে ৫ মি./সে.² সুষম ত্বরণে ১০ সেকেন্ড চলার পর সমবেগে চলতে থাকে।
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <span>(ক) বলের ঘাত কাকে বলে?</span>
              <span className="font-bold shrink-0">১</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>(খ) ঘর্ষণ বল সর্বদা গতির বিরুদ্ধে কাজ করে কেন—ব্যাখ্যা কর।</span>
              <span className="font-bold shrink-0">২</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>(গ) প্রথম ১০ সেকেন্ডে বস্তুটি কত দূরত্ব অতিক্রম করবে?</span>
              <span className="font-bold shrink-0">৩</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>(ঘ) বস্তুটির বেগ-সময় লেখচিত্র অঙ্কন করে গতির প্রকৃতি বিশ্লেষণ কর।</span>
              <span className="font-bold shrink-0">৪</span>
            </div>
          </div>
        </div>
      );

    case "mcq":
      return (
        <div className="space-y-3 text-slate-900 font-solaiman text-xs">
          <p className="font-bold">
            ১. সালোকসংশ্লেষণ প্রক্রিয়ায় কোন গ্যাসটি উৎপন্ন হয়?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["ক", "কার্বন ডাই-অক্সাইড"],
              ["খ", "অক্সিজেন"],
              ["গ", "নাইট্রোজেন"],
              ["ঘ", "হাইড্রোজেন"],
            ].map(([opt, label]) => (
              <div
                key={opt}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5"
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-700 text-[10px] font-bold">
                  {opt}
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <p className="font-bold pt-1 border-t border-dashed border-slate-200">
            ২. শ্বসনের প্রধান শ্বসনিক বস্তু নিচের কোনটি?
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
            <span>(ক) গ্লুকোজ</span>
            <span>(খ) লিপিড</span>
            <span>(গ) প্রোটিন</span>
            <span>(ঘ) জৈব অ্যাসিড</span>
          </div>
        </div>
      );

    case "math":
      return (
        <div className="space-y-2.5 text-slate-900 font-solaiman text-xs">
          <p className="font-bold">
            ১। x + 1/x = 4 হলে—
          </p>
          <div className="space-y-1.5 pl-2">
            <div className="flex justify-between gap-2">
              <span>(ক) x² − 4x + 1 এর মান নির্ণয় কর।</span>
              <span className="font-bold shrink-0">২</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>(খ) প্রমাণ কর যে, x⁴ + 1/x⁴ = 194।</span>
              <span className="font-bold shrink-0">৪</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>(গ) x³ − 1/x³ এর মান নির্ণয় করে দেখাও।</span>
              <span className="font-bold shrink-0">৪</span>
            </div>
          </div>
        </div>
      );

    case "dan-bam":
      return (
        <div className="space-y-2.5 text-slate-900 font-solaiman text-xs">
          <p className="font-bold">
            বাম পাশের বাক্যাংশের সাথে ডান পাশের বাক্যাংশ মিল করে লেখ:
          </p>
          <table className="w-full border-collapse border border-slate-800 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-800 px-2 py-1 text-left font-bold">
                  বাম অংশ (ক)
                </th>
                <th className="border border-slate-800 px-2 py-1 text-left font-bold">
                  ডান অংশ (খ)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-800 px-2 py-1">(ক) বাংলাদেশের প্রথম অস্থায়ী সরকার</td>
                <td className="border border-slate-800 px-2 py-1">(১) সুন্দরবন অঞ্চলে পাওয়া যায়।</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1">(খ) রয়েল বেঙ্গল টাইগার</td>
                <td className="border border-slate-800 px-2 py-1">(২) ১৬ই ডিসেম্বর বিজয় অর্জিত হয়।</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1">(গ) নয় মাস মুক্তিযুদ্ধ শেষে</td>
                <td className="border border-slate-800 px-2 py-1">(৩) মুজিবনগরে গঠিত হয়েছিল।</td>
              </tr>
            </tbody>
          </table>
        </div>
      );

    case "juktoborno":
      return (
        <div className="space-y-2.5 text-slate-900 font-solaiman text-xs">
          <p className="font-bold">
            নিচের যুক্তবর্ণগুলো বিভাজন করে প্রতিটি দিয়ে দুটি করে নতুন শব্দ তৈরি কর:
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {[
              ["ক্ষ", "ক + ষ", "পরীক্ষা, শিক্ষা"],
              ["জ্ঞ", "জ + ঞ", "বিজ্ঞান, অজ্ঞাত"],
              ["ন্ত", "ন + ত", "শান্তি, অন্তর"],
              ["ষ্ট", "ষ + ট", "কষ্ট, মিষ্টি"],
            ].map(([conjunct, split, words]) => (
              <div
                key={conjunct}
                className="rounded-lg border border-slate-300 bg-slate-50/60 p-2 space-y-0.5"
              >
                <p className="font-black text-sm text-slate-900">{conjunct}</p>
                <p className="text-slate-600 text-[10px]">
                  উত্তর কাঠামো: {split} → {words}
                </p>
              </div>
            ))}
          </div>
        </div>
      );

    case "substitution":
      return (
        <div className="space-y-2.5 text-slate-900 font-sans text-xs">
          <p className="font-semibold">
            Make five sentences using parts of sentences from each column:
          </p>
          <table className="w-full border-collapse border border-slate-800 text-[11px]">
            <tbody>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 font-medium">Education</td>
                <td className="border border-slate-800 px-2 py-1.5">illuminates</td>
                <td className="border border-slate-800 px-2 py-1.5">our minds and removes darkness.</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 font-medium">It</td>
                <td className="border border-slate-800 px-2 py-1.5">teaches</td>
                <td className="border border-slate-800 px-2 py-1.5">us how to earn honestly.</td>
              </tr>
              <tr>
                <td className="border border-slate-800 px-2 py-1.5 font-medium">An educated man</td>
                <td className="border border-slate-800 px-2 py-1.5">is</td>
                <td className="border border-slate-800 px-2 py-1.5">respected everywhere in society.</td>
              </tr>
            </tbody>
          </table>
        </div>
      );

    case "clues":
      return (
        <div className="space-y-2.5 text-slate-900 font-sans text-xs">
          <p className="font-semibold">
            Fill in the blanks with the words from the box:
          </p>
          <div className="grid grid-cols-3 gap-1 border border-slate-800 p-1.5 text-center text-[11px] font-medium bg-slate-50/70">
            <span>prosperity</span>
            <span>discipline</span>
            <span>progress</span>
            <span>valuable</span>
            <span>success</span>
            <span>properly</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Time is very (a) ______ for human life. Those who make the best use of time achieve (b) ______ and national (c) ______.
          </p>
        </div>
      );

    case "comprehension":
      return (
        <div className="space-y-2.5 text-slate-900 font-sans text-xs">
          <p className="font-semibold">
            Read the passage & complete the Flow Chart / Information Transfer:
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            <div className="rounded border border-slate-800 px-2 py-1.5 bg-slate-50 font-medium">
              1. Born in Dhaka (1950)
            </div>
            <span className="font-bold">→</span>
            <div className="rounded border border-dashed border-slate-700 px-2 py-1.5 text-slate-600">
              2. ____________
            </div>
            <span className="font-bold">→</span>
            <div className="rounded border border-dashed border-slate-700 px-2 py-1.5 text-slate-600">
              3. ____________
            </div>
          </div>
          <div className="border-t border-dashed border-slate-200 pt-2 text-[11px] text-slate-700">
            সাপোর্টেড আইটেম: MCQ • Short Answer • Info Transfer • Flow Chart • True/False • Summary
          </div>
        </div>
      );

    case "changing":
      return (
        <div className="space-y-2 text-slate-900 font-sans text-xs">
          <p className="font-semibold">
            Change the sentences according to directions:
          </p>
          <div className="space-y-1.5 text-[11px]">
            <p>(a) Health is wealth. (Complex)</p>
            <p>(b) No other virtue is as great as honesty. (Superlative)</p>
            <p>(c) He works hard to shine in life. (Compound)</p>
            <p>(d) What a nice scenery it is! (Assertive)</p>
          </div>
        </div>
      );

    case "form":
      return (
        <div className="space-y-2 text-slate-900 font-sans text-xs">
          <p className="font-semibold">
            Suppose, you want to be a member of your School Library. Fill out the form:
          </p>
          <div className="rounded border-2 border-slate-800 p-2.5 space-y-1.5 text-[11px]">
            <p className="text-center font-bold border-b border-slate-400 pb-1">
              LIBRARY MEMBERSHIP FORM
            </p>
            <div className="flex justify-between gap-2">
              <span>1. Name: ______________________</span>
              <span className="border border-slate-500 px-1.5 py-0.5 text-[9px]">Photo</span>
            </div>
            <p>2. Class & Roll: _____________________________</p>
            <p>3. Date of Birth: ____________________________</p>
            <p className="text-right pt-1 font-medium">Applicant&apos;s Signature</p>
          </div>
        </div>
      );

    case "application":
      return (
        <div className="space-y-2 text-slate-900 font-solaiman text-xs">
          <p className="font-bold">
            প্রশ্ন: বিদ্যালয়ের বিজ্ঞানাগারে পর্যাপ্ত সরঞ্জাম সরবরাহের জন্য প্রধান শিক্ষকের নিকট একটি আবেদন পত্র লেখ।
          </p>
          <div className="rounded border border-slate-300 bg-slate-50/70 p-2.5 text-[11px] leading-relaxed text-slate-700 space-y-1">
            <p>তারিখ: ১০ মার্চ ২০২৬</p>
            <p>বরাবর, প্রধান শিক্ষক, ...</p>
            <p className="font-bold">বিষয়: বিজ্ঞানাগারে প্রয়োজনীয় সরঞ্জাম সরবরাহের আবেদন।</p>
          </div>
        </div>
      );

    default:
      return (
        <div className="space-y-2.5 text-slate-900 font-solaiman text-xs">
          {item.sampleInstruction && (
            <p className="font-bold">{item.sampleInstruction}</p>
          )}
          {item.samplePrompt && (
            <div className="rounded-lg border border-slate-300 bg-slate-50/70 p-2.5 text-[11px] leading-relaxed">
              {item.samplePrompt}
            </div>
          )}
          {item.sampleLines && (
            <div className="space-y-1 text-[11px] leading-relaxed text-slate-800">
              {item.sampleLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>
      );
  }
}

export function QuestionTypesShowcaseSection({
  totalQuestionTypes,
}: {
  totalQuestionTypes?: number;
}) {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("bangla");
  const [selectedId, setSelectedId] = useState<string>("dan-bam-milkoron");
  const [showAllMobile, setShowAllMobile] = useState(false);

  const categoryCounts = useMemo(() => {
    return {
      core: QUESTION_TYPE_ITEMS.filter((i) => i.category === "core").length,
      bangla: QUESTION_TYPE_ITEMS.filter((i) => i.category === "bangla").length,
      english: QUESTION_TYPE_ITEMS.filter((i) => i.category === "english").length,
      writing: QUESTION_TYPE_ITEMS.filter((i) => i.category === "writing").length,
    };
  }, []);

  const itemsInCategory = useMemo(
    () => QUESTION_TYPE_ITEMS.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const selectedItem =
    QUESTION_TYPE_ITEMS.find((i) => i.id === selectedId) ?? itemsInCategory[0]!;

  const handleCategoryChange = (catId: CategoryId) => {
    setActiveCategory(catId);
    setShowAllMobile(false);
    const firstItem = QUESTION_TYPE_ITEMS.find((item) => item.category === catId);
    if (firstItem) {
      setSelectedId(firstItem.id);
    }
  };

  const countLabel =
    totalQuestionTypes && totalQuestionTypes >= 40
      ? `${totalQuestionTypes.toLocaleString("bn-BD")}+`
      : "৪৫+";

  return (
    <section className="overflow-x-hidden border-b border-border/70 bg-background py-14 sm:py-20">
      <PageContainer className="space-y-8 sm:space-y-10">
        {/* Centered Header with Competitive Differentiation Hook */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            <span>{countLabel} কাঠামোবদ্ধ প্রশ্ন টাইপ</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            অন্যরা যেখানে ৩–৪টি টাইপে সীমাবদ্ধ,{" "}
            <span className="text-primary">শিখনারীতে পাবেন {countLabel} প্রশ্ন টাইপ</span>
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            শুধু MCQ বা সৃজনশীল নয়—বাংলা ব্যাকরণ, ইংরেজি ১ম ও ২য় পত্র, গণিত এবং প্রাথমিক
            স্তরের প্রতিটি বিশেষ প্রশ্ন তৈরি হয় আলাদা প্রিন্ট-রেডি ফরম্যাটে।
          </p>

          {/* Compact Comparison Strip */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2 text-xs font-solaiman">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-muted-foreground">
              সাধারণ টুল: মাত্র ৩–৪টি ধরন (Word-এ ম্যানুয়াল কাজ)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-bold text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" />
              শিখনারী: {countLabel} অটো-ফরম্যাটেড প্রশ্ন ব্লক
            </span>
          </div>
        </div>

        {/* Main Split Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Category Tabs + Interactive Question-Type Chips */}
          <div className="lg:col-span-7 space-y-4">
            {/* 4 Category Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={cn(
                      "flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer font-solaiman",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                        : "border-border bg-card text-foreground hover:border-primary/35"
                    )}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Icon
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isActive ? "text-primary-foreground" : "text-primary"
                        )}
                      />
                      <span className="text-xs font-bold truncate">
                        <span className="sm:hidden">{cat.shortLabel}</span>
                        <span className="hidden sm:inline">{cat.label}</span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black",
                        isActive
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {categoryCounts[cat.id].toLocaleString("bn-BD")}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Type Chips Panel */}
            <div className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-level-1 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/60 font-solaiman">
                <p className="text-xs sm:text-sm font-black text-foreground">
                  যেকোনো প্রশ্ন টাইপে ক্লিক করে ডান পাশে প্রিভিউ দেখুন
                </p>
                <span className="text-[11px] font-bold text-primary shrink-0">
                  {itemsInCategory.length.toLocaleString("bn-BD")}টি ধরন
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {itemsInCategory.map((item, idx) => {
                  const isSelected = selectedItem.id === item.id;
                  const hideOnMobile = !showAllMobile && idx >= 9;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={cn(
                        "items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold font-solaiman transition-all cursor-pointer",
                        hideOnMobile ? "hidden sm:inline-flex" : "inline-flex",
                        isSelected
                          ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/30 shadow-2xs"
                          : "border-border/80 bg-background text-foreground hover:border-primary/40 hover:bg-primary/[0.03]"
                      )}
                    >
                      {item.hasRichPreview && (
                        <Sparkles
                          className={cn(
                            "h-3 w-3 shrink-0",
                            isSelected ? "text-primary" : "text-secondary"
                          )}
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Expand Toggle when category has > 9 items */}
              {itemsInCategory.length > 9 && (
                <div className="sm:hidden pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllMobile((prev) => !prev)}
                    className="text-xs font-bold text-primary font-solaiman cursor-pointer hover:underline"
                  >
                    {showAllMobile
                      ? "সংক্ষিপ্ত করুন"
                      : `+ আরও ${(itemsInCategory.length - 9).toLocaleString("bn-BD")}টি ধরন দেখুন`}
                  </button>
                </div>
              )}

              {/* Bottom Feature Note */}
              <div className="rounded-2xl bg-background/80 border border-border/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-solaiman">
                <span className="text-muted-foreground">
                  প্রতিটি টাইপের জন্য আলাদা <strong className="text-foreground">বিকল্প (অথবা)</strong>,{" "}
                  <strong className="text-foreground">সমাধানপত্র</strong> ও{" "}
                  <strong className="text-foreground">ক্রেডিট অটো-হিসাব</strong> বিল্ট-ইন।
                </span>
                <Link
                  href="/pricing#calculator"
                  className="inline-flex items-center gap-1 font-bold text-primary hover:underline shrink-0"
                >
                  <span>সব টাইপের রেট দেখুন</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Live Print-Paper Block Mockup Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-primary/25 bg-card p-3 sm:p-4 shadow-level-2 space-y-3">
              {/* Mockup Chrome Bar */}
              <div className="flex items-center justify-between gap-2 px-1 font-solaiman">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Printer className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-foreground truncate">
                      {selectedItem.label} — লাইভ প্রিন্ট ব্লক
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {selectedItem.layoutHint}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-secondary/10 border border-secondary/25 px-2 py-0.5 text-[10px] font-bold text-secondary">
                  {selectedItem.marksLabel}
                </span>
              </div>

              {/* A4 Print Paper Sheet Surface */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-inner space-y-3">
                {/* Paper Strip Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 font-solaiman text-[11px]">
                  <span className="font-bold text-slate-700 truncate">
                    {selectedItem.subjectLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/5 px-2 py-0.5 rounded shrink-0">
                    <FileText className="h-3 w-3" />
                    সোলাইমানলিপি • A4
                  </span>
                </div>

                {/* Live Rendered Exam Question Block */}
                <QuestionPaperPreviewBody item={selectedItem} />
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-between gap-3 px-1 pt-0.5 font-solaiman">
                <span className="text-[11px] text-muted-foreground">
                  ১ ক্লিকেই প্রশ্নপত্রে যুক্ত ও PDF ডাউনলোড
                </span>
                <Button
                  asChild
                  size="sm"
                  className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-9 px-3.5 shrink-0"
                >
                  <a
                    href={getTenantOnboardingUrl()}
                    className="flex items-center gap-1.5"
                  >
                    <span>এখনই ব্যবহার করুন</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
