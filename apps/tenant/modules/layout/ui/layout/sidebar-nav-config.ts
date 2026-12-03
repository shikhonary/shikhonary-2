import type { ComponentType } from "react"
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  ScanLine,
  Globe,
  Sparkles,
  Calculator,
  Share2,
  Users,
  Settings,
} from "lucide-react"

export type NavSubItem = {
  href: string
  label: string
}

export type NavItem = {
  href: string
  label: string
  icon: ComponentType<{ className?: string }>
  subItems?: NavSubItem[]
}

export type NavGroup = {
  groupLabel: string
  items: NavItem[]
}

export type NavRoleFlags = {
  isAdmin: boolean
  canManageBilling: boolean
  canManageBranding: boolean
  canManageMembers: boolean
}

export function isNavRouteActive(pathname: string, url: string): boolean {
  if (url === "/") {
    return pathname === "/" || pathname === "/admin"
  }
  return pathname === url || pathname.startsWith(url + "/")
}

export function getDashboardNavGroups({
  isAdmin,
  canManageBilling,
  canManageBranding,
  canManageMembers,
}: NavRoleFlags): NavGroup[] {
  return [
    {
      groupLabel: "প্রধান",
      items: [{ href: "/", label: "ড্যাশবোর্ড", icon: LayoutDashboard }],
    },
    {
      groupLabel: "অ্যাকাডেমিক ও মূল্যায়ন",
      items: [
        { href: "/question-bank", label: "প্রশ্ন ব্যাংক", icon: BookOpen },
        {
          href: "/question-papers",
          label: "প্রশ্নপত্র",
          icon: FileText,
          subItems: [
            { href: "/question-papers", label: "সকল প্রশ্নপত্র" },
            { href: "/question-papers/create", label: "নতুন প্রশ্নপত্র" },
          ],
        },
        { href: "/omr-verifier", label: "ওএমআর ভেরিফায়ার", icon: ScanLine },
        { href: "/online-exam", label: "অনলাইন পরীক্ষা", icon: Globe },
      ],
    },
    ...(canManageBilling || isAdmin
      ? [
          {
            groupLabel: "বিলিং ও রিওয়ার্ডস",
            items: [
              ...(canManageBilling
                ? [
                    {
                      href: "/subscription",
                      label: "সাবস্ক্রিপশন ও প্ল্যান",
                      icon: Sparkles,
                    },
                  ]
                : []),
              {
                href: "/resource-pricing",
                label: "রিসোর্স মূল্যতালিকা",
                icon: Calculator,
              },
              { href: "/refer", label: "রেফার ও রিওয়ার্ডস", icon: Share2 },
            ],
          },
        ]
      : [
          {
            groupLabel: "রিসোর্স",
            items: [
              {
                href: "/resource-pricing",
                label: "রিসোর্স মূল্যতালিকা",
                icon: Calculator,
              },
            ],
          },
        ]),
    ...(canManageBranding || canManageMembers
      ? [
          {
            groupLabel: "টিম ও সেটিংস",
            items: [
              ...(canManageMembers
                ? [
                    {
                      href: "/team",
                      label: "টিম ও শিক্ষক",
                      icon: Users,
                      subItems: [
                        { href: "/team", label: "সদস্য তালিকা" },
                        { href: "/team/invite", label: "আমন্ত্রণ পাঠান" },
                      ],
                    },
                  ]
                : []),
              ...(canManageBranding
                ? [
                    {
                      href: "/profile",
                      label: "প্রতিষ্ঠান প্রোফাইল",
                      icon: Settings,
                    },
                  ]
                : []),
            ],
          },
        ]
      : []),
  ]
}
