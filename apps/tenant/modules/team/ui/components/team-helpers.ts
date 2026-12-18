export type TeamFilterTab =
  | "ALL"
  | "ADMIN"
  | "TEACHER"
  | "OPERATOR"
  | "INVITATIONS"

export interface TeamMemberItem {
  id: string
  role: string
  joinedAt?: string | Date | null
  createdAt?: string | Date | null
  user: {
    id?: string
    name?: string | null
    email?: string | null
    phoneNumber?: string | null
    image?: string | null
  }
}

export interface TeamInvitationItem {
  id: string
  email: string
  name?: string | null
  role: string
  createdAt?: string | Date | null
}

export interface RoleMeta {
  label: string
  shortLabel: string
  badgeClass: string
  tone: "owner" | "admin" | "teacher" | "operator" | "default"
}

export function getRoleMeta(role: string): RoleMeta {
  switch (role) {
    case "OWNER":
      return {
        label: "প্রধান / স্বত্বাধিকারী",
        shortLabel: "স্বত্বাধিকারী",
        badgeClass:
          "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
        tone: "owner",
      }
    case "ADMIN":
      return {
        label: "অ্যাকাডেমিক কোঅর্ডিনেটর",
        shortLabel: "কোঅর্ডিনেটর",
        badgeClass:
          "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
        tone: "admin",
      }
    case "TEACHER":
      return {
        label: "বিষয়ভিত্তিক শিক্ষক",
        shortLabel: "শিক্ষক",
        badgeClass: "bg-primary/15 text-primary border-primary/25",
        tone: "teacher",
      }
    case "OPERATOR":
      return {
        label: "কম্পিউটার অপারেটর",
        shortLabel: "অপারেটর",
        badgeClass:
          "bg-muted text-foreground border-border/70",
        tone: "operator",
      }
    default:
      return {
        label: role,
        shortLabel: role,
        badgeClass: "bg-muted text-muted-foreground border-border/70",
        tone: "default",
      }
  }
}

export function getMemberInitial(member: TeamMemberItem): string {
  const src = member.user.name || member.user.email || "U"
  return src.trim().charAt(0).toUpperCase() || "U"
}

export function canEditMember(
  member: TeamMemberItem,
  canManageMembers: boolean,
  isOwner: boolean
): boolean {
  if (!canManageMembers) return false
  if (member.role === "OWNER") return false
  return isOwner || member.role !== "ADMIN"
}
