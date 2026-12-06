import {
  LayoutDashboard,
  Calendar,
  CreditCard,
  Layers,
  Users,
  Shield,
  Settings,
  GraduationCap,
  BookOpen,
  HelpCircle,
  Newspaper,
  ScrollText,
  TableProperties,
  Shuffle,
  Quote,
  PenTool,
  ArrowLeftRight,
  Hash,
  SlidersHorizontal,
  Inbox,
  Share2,
  Headphones,
  Boxes,
  type LucideIcon,
} from "lucide-react"
import { MODULE_KEYS, type ModuleKey } from "@workspace/utils"

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  module: ModuleKey
}

export interface NavGroup {
  groupLabel: string
  items: NavItem[]
}

/**
 * Unified Admin navigation configuration shared by desktop `SideNav` and mobile `TopNav`.
 */
export const adminNavGroups: NavGroup[] = [
  {
    groupLabel: "Main",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, module: MODULE_KEYS.DASHBOARD },
      { href: "/content-tracker", label: "Content Pipeline", icon: SlidersHorizontal, module: MODULE_KEYS.CONTENT_TRACKER },
    ],
  },
  {
    groupLabel: "Institutions",
    items: [
      { href: "/tenants", label: "Schools & Colleges", icon: GraduationCap, module: MODULE_KEYS.TENANT },
      { href: "/tenants/applications", label: "Onboarding Requests", icon: Inbox, module: MODULE_KEYS.TENANT_APPLICATION },
      { href: "/support", label: "Support Desk", icon: Headphones, module: MODULE_KEYS.SUPPORT },
      { href: "/refer", label: "Referral Program", icon: Share2, module: MODULE_KEYS.REFERRAL },
    ],
  },
  {
    groupLabel: "Academic Setup",
    items: [
      { href: "/academic-years", label: "Academic Years", icon: Calendar, module: MODULE_KEYS.ACADEMIC_YEAR },
      { href: "/academic-classes", label: "Classes", icon: GraduationCap, module: MODULE_KEYS.ACADEMIC_CLASS },
      { href: "/subjects", label: "Subjects", icon: BookOpen, module: MODULE_KEYS.ACADEMIC_SUBJECT },
      { href: "/chapters", label: "Chapters", icon: Layers, module: MODULE_KEYS.ACADEMIC_CHAPTER },
    ],
  },
  {
    groupLabel: "Question Bank",
    items: [
      { href: "/short-answers", label: "Short Answers", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/mcqs", label: "MCQs", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/cqs", label: "CQs", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/pbqs", label: "PBQs", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/seen-comprehensions", label: "Seen Comprehensions", icon: BookOpen, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/cs", label: "CS", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/descriptive-questions", label: "Descriptive Questions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/short-questions", label: "Short Questions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_CORE },
      { href: "/math-questions", label: "Math Questions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_MATH },
      { href: "/number-in-words", label: "Number in Words", icon: Hash, module: MODULE_KEYS.QUESTION_MATH },
      { href: "/grammar-questions", label: "Grammar Questions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/make-sentences", label: "Make Sentences", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/make-questions", label: "Make Questions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/juktoborno", label: "Juktoborno", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/opposite-words", label: "Opposite Words", icon: ArrowLeftRight, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/word-meaning", label: "Word Meaning", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/shuddho-ashuddho", label: "Shuddho Ashuddho", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/dan-bam-milkoron", label: "Dan Bam Milkoron", icon: ArrowLeftRight, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/form-filling", label: "Form Filling", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/ek-kothay-prokash", label: "Ek Kothay Prokash", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/sadhu-to-cholito", label: "Sadhu to Cholito", icon: ArrowLeftRight, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/gender-change", label: "Gender Change", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/synonyms", label: "Synonym", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/paragraphs", label: "Paragraphs", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/letters", label: "Letters", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/applications", label: "Applications", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/summaries", label: "Summaries", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/essences", label: "Essences", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/poem-essences", label: "Poem Essences", icon: BookOpen, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/prose-essences", label: "Prose Essences", icon: ScrollText, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/poems", label: "Poems", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/thought-expansions", label: "Thought Expansions", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/news-reports", label: "News Reports", icon: Newspaper, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/essays", label: "Essays", icon: ScrollText, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/parts-of-speech", label: "Parts of Speech", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/pod-nirnoy", label: "Pod Nirnoy", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/verb-tense", label: "Verb Tense", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/right-form-of-verbs", label: "Right Form of Verbs", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/changing-sentences", label: "Changing Sentences", icon: Shuffle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/fill-in-the-blanks-with-clues", label: "Fill in Blanks (Clues)", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/fill-in-the-blanks-without-clues", label: "Fill in Blanks (No Clues)", icon: HelpCircle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/substitution-tables", label: "Substitution Tables", icon: TableProperties, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/rearranges", label: "Rearrange", icon: Shuffle, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/punctuation", label: "Punctuation", icon: Quote, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/short-composition", label: "Short Composition", icon: PenTool, module: MODULE_KEYS.QUESTION_LANGUAGE },
      { href: "/question-types", label: "Question Types", icon: HelpCircle, module: MODULE_KEYS.QUESTION_TYPE },
    ],
  },
  {
    groupLabel: "SaaS & Finance",
    items: [
      { href: "/fiscal-years", label: "Fiscal Years", icon: Calendar, module: MODULE_KEYS.FISCAL_YEAR },
      { href: "/subscriptions", label: "Subscriptions", icon: CreditCard, module: MODULE_KEYS.SUBSCRIPTION },
      { href: "/subscription-plans", label: "Subscription Plans", icon: Layers, module: MODULE_KEYS.SUBSCRIPTION_PLAN },
    ],
  },
  {
    groupLabel: "Administration",
    items: [
      { href: "/users", label: "Users", icon: Users, module: MODULE_KEYS.USER },
      { href: "/roles", label: "Roles", icon: Shield, module: MODULE_KEYS.ROLE },
      { href: "/modules", label: "Modules", icon: Boxes, module: MODULE_KEYS.MODULE },
      { href: "/settings", label: "Settings", icon: Settings, module: MODULE_KEYS.SETTINGS },
    ],
  },
]
