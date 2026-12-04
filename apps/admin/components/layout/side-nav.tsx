"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useNotifications } from "@/modules/notification/hooks/use-notifications"
import { authClient } from "@workspace/auth/client"
import {
  LayoutDashboard,
  Building2,
  Calendar,
  CreditCard,
  Layers,
  Users,
  Shield,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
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
  type LucideIcon,
} from "lucide-react"
import Image from "next/image"

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

type NavGroup = {
  groupLabel: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    groupLabel: "Main",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/content-tracker", label: "Content Pipeline", icon: SlidersHorizontal },
    ],
  },
  {
    groupLabel: "Institutions",
    items: [
      { href: "/tenants", label: "Schools & Colleges", icon: GraduationCap },
      { href: "/tenants/applications", label: "Onboarding Requests", icon: Inbox },
      { href: "/support", label: "Support Desk", icon: Headphones },
      { href: "/refer", label: "Referral Program", icon: Share2 },
    ],
  },
  {
    groupLabel: "Academic Setup",
    items: [
      { href: "/academic-years", label: "Academic Years", icon: Calendar },
      { href: "/academic-classes", label: "Classes", icon: GraduationCap },
      { href: "/subjects", label: "Subjects", icon: BookOpen },
      { href: "/chapters", label: "Chapters", icon: Layers },
    ],
  },
  {
    groupLabel: "Question Bank",
    items: [
      { href: "/short-answers", label: "Short Answers", icon: HelpCircle },
      { href: "/mcqs", label: "MCQs", icon: HelpCircle },
      { href: "/cqs", label: "CQs", icon: HelpCircle },
      { href: "/pbqs", label: "PBQs", icon: HelpCircle },
      { href: "/seen-comprehensions", label: "Seen Comprehensions", icon: BookOpen },
      { href: "/cs", label: "CS", icon: HelpCircle },
      { href: "/descriptive-questions", label: "Descriptive Questions", icon: HelpCircle },
      { href: "/short-questions", label: "Short Questions", icon: HelpCircle },
      { href: "/math-questions", label: "Math Questions", icon: HelpCircle },
      { href: "/grammar-questions", label: "Grammar Questions", icon: HelpCircle },
      { href: "/make-sentences", label: "Make Sentences", icon: HelpCircle },
      { href: "/make-questions", label: "Make Questions", icon: HelpCircle },
      { href: "/juktoborno", label: "Juktoborno", icon: HelpCircle },
      { href: "/opposite-words", label: "Opposite Words", icon: ArrowLeftRight },
      { href: "/word-meaning", label: "Word Meaning", icon: HelpCircle },
      { href: "/number-in-words", label: "Number in Words", icon: Hash },
      { href: "/shuddho-ashuddho", label: "Shuddho Ashuddho", icon: HelpCircle },
      { href: "/dan-bam-milkoron", label: "Dan Bam Milkoron", icon: ArrowLeftRight },
      { href: "/form-filling", label: "Form Filling", icon: HelpCircle },
      { href: "/ek-kothay-prokash", label: "Ek Kothay Prokash", icon: HelpCircle },
      { href: "/sadhu-to-cholito", label: "Sadhu to Cholito", icon: ArrowLeftRight },
      { href: "/gender-change", label: "Gender Change", icon: HelpCircle },
      { href: "/synonyms", label: "Synonym", icon: HelpCircle },
      { href: "/paragraphs", label: "Paragraphs", icon: HelpCircle },
      { href: "/letters", label: "Letters", icon: HelpCircle },
      { href: "/applications", label: "Applications", icon: HelpCircle },
      { href: "/summaries", label: "Summaries", icon: HelpCircle },
      { href: "/essences", label: "Essences", icon: HelpCircle },
      { href: "/poem-essences", label: "Poem Essences", icon: BookOpen },
      { href: "/prose-essences", label: "Prose Essences", icon: ScrollText },
      { href: "/poems", label: "Poems", icon: HelpCircle },
      { href: "/thought-expansions", label: "Thought Expansions", icon: HelpCircle },
      { href: "/news-reports", label: "News Reports", icon: Newspaper },
      { href: "/essays", label: "Essays", icon: ScrollText },
      { href: "/parts-of-speech", label: "Parts of Speech", icon: HelpCircle },
      { href: "/pod-nirnoy", label: "Pod Nirnoy", icon: HelpCircle },
      { href: "/verb-tense", label: "Verb Tense", icon: HelpCircle },
      { href: "/right-form-of-verbs", label: "Right Form of Verbs", icon: HelpCircle },
      { href: "/changing-sentences", label: "Changing Sentences", icon: Shuffle },
      { href: "/fill-in-the-blanks-with-clues", label: "Fill in Blanks (Clues)", icon: HelpCircle },
      { href: "/fill-in-the-blanks-without-clues", label: "Fill in Blanks (No Clues)", icon: HelpCircle },
      { href: "/substitution-tables", label: "Substitution Tables", icon: TableProperties },
      { href: "/rearranges", label: "Rearrange", icon: Shuffle },
      { href: "/punctuation", label: "Punctuation", icon: Quote },
      { href: "/short-composition", label: "Short Composition", icon: PenTool },
      { href: "/question-types", label: "Question Types", icon: HelpCircle },
    ],
  },
  {
    groupLabel: "SaaS & Finance",
    items: [
      { href: "/fiscal-years", label: "Fiscal Years", icon: Calendar },
      { href: "/subscriptions", label: "Subscriptions", icon: CreditCard },
      { href: "/subscription-plans", label: "Subscription Plans", icon: Layers },
    ],
  },
  {
    groupLabel: "Administration",
    items: [
      { href: "/users", label: "Users", icon: Users },
      { href: "/roles", label: "Roles", icon: Shield },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
]

interface SideNavProps {
  isCollapsed?: boolean
  onToggle?: () => void
}

export function SideNav({ isCollapsed = false, onToggle }: SideNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()

  const { unregisterDeviceToken } = useNotifications()

  const handleSignOut = async () => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("shikhonary_signing_out", "true")
    }
    try {
      await unregisterDeviceToken()
    } catch {
      // Ignore if device token unregister fails
    }
    queryClient.clear()
    await authClient.signOut()
    window.location.href = "/auth/sign-in"
  }

  return (
    <nav
      className={`h-screen fixed left-0 top-0 bg-surface-container-low border-r border-outline-variant hidden md:flex flex-col py-4 z-50 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Header */}
      <div className={`flex items-center gap-3 px-4 mb-4 ${isCollapsed ? "justify-center" : "justify-between"}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-outline-variant/40 flex items-center justify-center bg-primary/10">
            <GraduationCap className="w-6 h-6 text-primary" />
          </div>
          {!isCollapsed && (
            <div>
              <h1 className="font-headline-sm text-headline-sm font-extrabold text-primary leading-tight">
                Shikhonary
              </h1>
              <p className="font-caption text-on-surface-variant text-[10px]">
                Educational SaaS
              </p>
            </div>
          )}
        </div>

        {onToggle && (
          <button
            onClick={onToggle}
            className="p-1 rounded-lg text-outline hover:text-on-surface hover:bg-surface-variant transition-colors cursor-pointer shrink-0"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto px-2 py-3 select-none">
        {navGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="flex flex-col gap-1">
            {!isCollapsed && (
              <span className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-outline block mt-2 first:mt-0">
                {group.groupLabel}
              </span>
            )}
            {group.items.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 transition-all duration-200 ease-in-out ${
                    isCollapsed ? "justify-center px-2 py-2" : "px-3 py-2 rounded-r-lg border-l-4"
                  } ${
                    isActive
                      ? "bg-surface-container-high text-primary rounded-r-lg font-bold border-primary"
                      : "text-on-surface-variant hover:bg-surface-variant border-transparent"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!isCollapsed && (
                    <span className="font-label-md text-label-md whitespace-nowrap overflow-hidden text-ellipsis">
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* CTA & Footer */}
      <div className="mt-auto flex flex-col gap-3 px-4 pt-4 border-t border-outline-variant/30">
        <button
          onClick={handleSignOut}
          title={isCollapsed ? "Logout" : undefined}
          className={`flex items-center gap-3 text-on-surface-variant hover:bg-surface-variant rounded-lg py-2 transition-all duration-200 ease-in-out cursor-pointer ${
            isCollapsed ? "justify-center px-2" : "px-3"
          }`}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span className="font-label-md text-label-md">Logout</span>}
        </button>
      </div>
    </nav>
  )
}
