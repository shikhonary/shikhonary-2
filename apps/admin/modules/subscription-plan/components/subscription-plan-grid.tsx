"use client"

import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
import {
  Layers,
  Trash2,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  FileText,
  Receipt,
  MessageSquare,
  Globe,
  BookOpen,
  UserCheck,
  Library,
  Bus,
} from "lucide-react"

export interface SubscriptionPlanItem {
  id: string
  name: string
  displayName: string
  description: string | null
  monthlyPriceBDT: number
  yearlyPriceBDT: number
  isActive: boolean
  isPopular: boolean
  defaultStudentLimit: number
  defaultTeacherLimit: number
  defaultExamLimit: number
  defaultStorageLimit: number
  defaultCreditLimit: number | null
  canCreateExams: boolean
  canCollectFees: boolean
  canUseLms: boolean
  canManageAttendance: boolean
  canManageLibrary: boolean
  canManageTransport: boolean
  canSendSms: boolean
  canUseCustomDomain: boolean
  canUseAiFeatures: boolean
  canExportReports: boolean
  features?: unknown
}

interface SubscriptionPlanGridProps {
  items: SubscriptionPlanItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, name: string) => void
}

export function SubscriptionPlanGrid({
  items,
  isLoading,
  isError,
  onDelete,
}: SubscriptionPlanGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {isLoading ? (
        <div className="col-span-full p-8 text-center text-muted-foreground text-sm flex items-center justify-center gap-3">
          <RefreshCw className="h-5 w-5 animate-spin text-primary" />
          <span>সাবস্ক্রিপশন প্ল্যান লোড হচ্ছে...</span>
        </div>
      ) : isError ? (
        <div className="col-span-full p-8 text-center text-destructive">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-red-600" />
          <p className=" font-medium">সাবস্ক্রিপশন প্ল্যান লোড করা সম্ভব হয়নি।</p>
        </div>
      ) : items.length === 0 ? (
        <div className="col-span-full p-12 text-center flex flex-col items-center gap-3 border border-border/80 rounded-2xl bg-muted/30">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Layers className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-foreground">কোনো সাবস্ক্রিপশন প্ল্যান পাওয়া যায়নি।</p>
        </div>
      ) : (
        items.map((p) => (
          <Card
            key={p.id}
            className={`relative overflow-hidden rounded-2xl border transition-all duration-200 ${
              p.isPopular
                ? "border-primary shadow-md bg-gradient-to-b from-primary/5 via-white to-white"
                : "border-border/80 bg-white"
            }`}
          >
            {p.isPopular && (
              <div className="absolute top-0 right-0 bg-primary text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl flex items-center gap-1 shadow-sm">
                <Sparkles className="h-3 w-3" /> সবচেয়ে জনপ্রিয়
              </div>
            )}

            <CardHeader className="p-6 pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="font-headline text-xl font-extrabold text-primary">
                  {p.displayName}
                </CardTitle>
                <Badge variant={p.isActive ? "default" : "secondary"} className="text-[10px] uppercase font-bold">
                  {p.isActive ? "Active" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 min-h-[36px] line-clamp-2">
                {p.description || "Standard Educational SaaS tier."}
              </p>
            </CardHeader>

            <CardContent className="p-6 pt-0 space-y-4">
              <div className="border-t border-b border-border/60 py-3 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold text-foreground">৳{p.yearlyPriceBDT.toLocaleString()}</span>
                  <span className="text-xs text-outline font-medium"> / year</span>
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  (৳{p.monthlyPriceBDT}/mo)
                </span>
              </div>

              {/* Resource Limits */}
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider text-outline block mb-1">Default Limits</span>
                <div className="flex justify-between font-medium">
                  <span>Student Seats:</span>
                  <span className="font-bold text-foreground">{p.defaultStudentLimit.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Teacher Seats:</span>
                  <span className="font-bold text-foreground">{p.defaultTeacherLimit}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Exams:</span>
                  <span className="font-bold text-foreground">{p.defaultExamLimit.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Storage:</span>
                  <span className="font-bold text-foreground">{p.defaultStorageLimit} MB</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Credits Limit:</span>
                  <span className="font-bold text-foreground">{p.defaultCreditLimit ?? 30}</span>
                </div>
                {(() => {
                  const qb = (p.features as any)?.questionPaperBuilder
                  if (!qb) return null
                  return (
                    <div className="pt-2 mt-2 border-t border-border/50 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">Monthly Quotas</span>
                      <div className="flex justify-between font-medium">
                        <span>Papers / mo:</span>
                        <span className="font-bold text-foreground">{qb.paperLimitMonthly ?? "-"}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>OMR Sheets / mo:</span>
                        <span className="font-bold text-foreground">{qb.omrSheetsMonthly ?? "-"}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Online Exams / mo:</span>
                        <span className="font-bold text-foreground">{qb.onlineExamsMonthly ?? "-"}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>AI Papers / mo:</span>
                        <span className="font-bold text-foreground">{qb.aiChatbotPaperLimitMonthly ?? "-"}</span>
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* Features */}
              <div className="space-y-1.5 text-xs pt-2 border-t border-border/60">
                <span className="text-[10px] font-bold uppercase tracking-wider text-outline block mb-1">Module Features</span>
                <div className="flex items-center gap-2">
                  <FileText className={`h-3.5 w-3.5 ${p.canCreateExams ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canCreateExams ? "text-foreground font-medium" : "text-outline line-through"}>Create Exams</span>
                </div>
                <div className="flex items-center gap-2">
                  <Receipt className={`h-3.5 w-3.5 ${p.canCollectFees ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canCollectFees ? "text-foreground font-medium" : "text-outline line-through"}>Fee Collection</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className={`h-3.5 w-3.5 ${p.canUseAiFeatures ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canUseAiFeatures ? "text-foreground font-medium" : "text-outline line-through"}>AI Features</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileText className={`h-3.5 w-3.5 ${p.canExportReports ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canExportReports ? "text-foreground font-medium" : "text-outline line-through"}>Export Reports</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className={`h-3.5 w-3.5 ${p.canUseLms ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canUseLms ? "text-foreground font-medium" : "text-outline line-through"}>LMS & Homework Portal</span>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className={`h-3.5 w-3.5 ${p.canManageAttendance ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canManageAttendance ? "text-foreground font-medium" : "text-outline line-through"}>Attendance Module</span>
                </div>
                <div className="flex items-center gap-2">
                  <Library className={`h-3.5 w-3.5 ${p.canManageLibrary ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canManageLibrary ? "text-foreground font-medium" : "text-outline line-through"}>Library Module</span>
                </div>
                <div className="flex items-center gap-2">
                  <Bus className={`h-3.5 w-3.5 ${p.canManageTransport ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canManageTransport ? "text-foreground font-medium" : "text-outline line-through"}>Transport Module</span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquare className={`h-3.5 w-3.5 ${p.canSendSms ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canSendSms ? "text-foreground font-medium" : "text-outline line-through"}>SMS Notification Gateway</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className={`h-3.5 w-3.5 ${p.canUseCustomDomain ? "text-emerald-600" : "text-outline opacity-40"}`} />
                  <span className={p.canUseCustomDomain ? "text-foreground font-medium" : "text-outline line-through"}>Custom Domain SSL</span>
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-lg text-xs font-bold"
                >
                  <Link href={`/subscription-plans/${p.id}/edit`}>
                    Edit Plan
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(p.id, p.displayName)}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-error-container/20 hover:text-destructive cursor-pointer flex items-center justify-center"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
