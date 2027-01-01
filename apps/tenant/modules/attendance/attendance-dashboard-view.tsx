"use client"

import React, { useState } from "react"
import Link from "next/link"
import { QRCodeSVG } from "qrcode.react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { toPng } from "html-to-image"
import {
  Users,
  GraduationCap,
  Clock,
  QrCode,
  Printer,
  Download,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  RefreshCw,
  ShieldCheck,
  ScanLine,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react"

function isAfterLateTime(iso: string | Date, lateTime?: string | null): boolean {
  if (!lateTime || !/^\d{1,2}:\d{2}$/.test(lateTime.trim())) return false
  const [lateH = 8, lateM = 15] = lateTime.trim().split(":").map(Number)
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes() > lateH * 60 + lateM
}

function formatTimeBn(iso: string | Date) {
  return new Date(iso).toLocaleTimeString("bn-BD", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export function AttendanceDashboardView() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<"overview" | "members" | "gates">("overview")

  // Forms
  const [studentForm, setStudentForm] = useState({
    name: "",
    className: "দশম শ্রেণি",
    batchName: "",
    roll: "",
    guardianPhone: "",
    feeDueAmount: "0",
  })
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    subject: "",
    phone: "",
    perClassRate: "500",
  })
  const [gateForm, setGateForm] = useState({
    name: "",
    lateTime: "08:15",
  })

  const { data: overview, isLoading: loadingOverview, refetch: refetchOverview } = useQuery({
    ...trpc.attendance.overview.queryOptions({ limit: 50, personType: "ALL" }),
    refetchInterval: 4000,
  })

  const { data: members, isLoading: loadingMembers } = useQuery(
    trpc.attendance.listMembers.queryOptions()
  )

  const { data: gatesData, isLoading: loadingGates } = useQuery(
    trpc.attendance.listGates.queryOptions()
  )
  const gates = (gatesData ?? []) as any[]

  const { data: tenantProfile } = useQuery(trpc.tenant.current.queryOptions())

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: [["attendance"]] })
  }

  const createStudentMutation = useMutation({
    ...trpc.attendance.createStudent.mutationOptions(),
    onSuccess: () => {
      toast.success("নতুন শিক্ষার্থী ও QR কার্ড তৈরি হয়েছে!")
      setStudentForm({ name: "", className: "দশম শ্রেণি", batchName: "", roll: "", guardianPhone: "", feeDueAmount: "0" })
      invalidateAll()
    },
    onError: (e: any) => toast.error(e.message || "শিক্ষার্থী যোগ করা যায়নি"),
  })

  const createTeacherMutation = useMutation({
    ...trpc.attendance.createTeacher.mutationOptions(),
    onSuccess: () => {
      toast.success("নতুন শিক্ষক ও QR কার্ড তৈরি হয়েছে!")
      setTeacherForm({ name: "", subject: "", phone: "", perClassRate: "500" })
      invalidateAll()
    },
    onError: (e: any) => toast.error(e.message || "শিক্ষক যোগ করা যায়নি"),
  })

  const deleteStudentMutation = useMutation({
    ...trpc.attendance.deleteStudent.mutationOptions(),
    onSuccess: () => {
      toast.success("শিক্ষার্থী মুছে ফেলা হয়েছে")
      invalidateAll()
    },
  })

  const deleteTeacherMutation = useMutation({
    ...trpc.attendance.deleteTeacher.mutationOptions(),
    onSuccess: () => {
      toast.success("শিক্ষক মুছে ফেলা হয়েছে")
      invalidateAll()
    },
  })

  const createGateMutation = useMutation({
    ...trpc.attendance.createGate.mutationOptions(),
    onSuccess: () => {
      toast.success("নতুন গেট স্ক্যানার লিংক তৈরি হয়েছে!")
      setGateForm({ name: "", lateTime: "08:15" })
      invalidateAll()
    },
    onError: (e: any) => toast.error(e.message || "গেট তৈরি করা যায়নি"),
  })

  const toggleGateMutation = useMutation({
    ...trpc.attendance.toggleGate.mutationOptions(),
    onSuccess: () => {
      toast.success("গেটের স্ট্যাটাস আপডেট হয়েছে")
      invalidateAll()
    },
  })

  const tenantSlug = (tenantProfile as any)?.slug || "best-education-care"
  const origin = typeof window !== "undefined" ? window.location.origin : ""

  const downloadCardPng = async (elementId: string, filename: string) => {
    const node = document.getElementById(elementId)
    if (!node) return
    try {
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#ffffff",
      })
      const link = document.createElement("a")
      link.download = `${filename}.png`
      link.href = dataUrl
      link.click()
      toast.success("QR ID কার্ড PNG ডাউনলোড হয়েছে!")
    } catch {
      toast.error("কার্ড ডাউনলোড করতে সমস্যা হয়েছে।")
    }
  }

  return (
    <div className="max-w-7xl mx-auto w-full space-y-6 pb-12 font-solaiman">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground">
              QR হাজিরা ও ক্লাস চেক-ইন/আউট
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live DB Connected
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            দামি মেশিন বা RFID ছাড়াই স্মার্টফোনে QR স্ক্যান করে শিক্ষার্থী হাজিরা ও শিক্ষকের ক্লাস হিসাব
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant={activeTab === "overview" ? "default" : "outline"}
            onClick={() => setActiveTab("overview")}
            className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
          >
            <Clock className="size-3.5" />
            <span>লাইভ রিপোর্ট</span>
          </Button>
          <Button
            type="button"
            variant={activeTab === "members" ? "default" : "outline"}
            onClick={() => setActiveTab("members")}
            className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
          >
            <QrCode className="size-3.5" />
            <span>ID কার্ড ও সদস্য</span>
          </Button>
          <Button
            type="button"
            variant={activeTab === "gates" ? "default" : "outline"}
            onClick={() => setActiveTab("gates")}
            className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
          >
            <ScanLine className="size-3.5" />
            <span>গেট লিংক</span>
          </Button>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <div className="rounded-2xl border border-border/70 bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <GraduationCap className="size-3.5 text-emerald-500" />
            আজ উপস্থিত শিক্ষার্থী
          </p>
          <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {overview?.stats.presentStudentsToday ?? 0} / {overview?.stats.totalStudents ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Users className="size-3.5 text-indigo-500" />
            ক্লাসে আছেন (শিক্ষক)
          </p>
          <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {overview?.stats.activeTeachersInClass ?? 0} / {overview?.stats.totalTeachers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <ScanLine className="size-3.5 text-sky-500" />
            সক্রিয় গেট পয়েন্ট
          </p>
          <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {gates.filter((g: any) => g.isActive).length}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-amber-500" />
            মোট স্ক্যান রেকর্ড
          </p>
          <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
            {overview?.stats.totalLogsCount ?? 0}
          </p>
        </div>
      </div>

      {/* TAB 1: Overview & Live Logs */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-2xl border border-border/70 bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">
                লাইভ হাজিরা ও স্ক্যান লগ (প্রতি ৪ সেকেন্ডে অটো আপডেট)
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => refetchOverview()}
                className="h-7 text-xs cursor-pointer gap-1"
              >
                <RefreshCw className="size-3.5" />
                রিফ্রেশ
              </Button>
            </div>

            {loadingOverview ? (
              <p className="text-xs text-muted-foreground py-8 text-center">লোড হচ্ছে...</p>
            ) : !overview || overview.recentLogs.length === 0 ? (
              <div className="py-12 text-center space-y-2 text-muted-foreground">
                <QrCode className="size-9 mx-auto opacity-40" />
                <p className="text-xs">
                  এখনো কোনো স্ক্যান আসেনি। <strong>“গেট লিংক”</strong> ট্যাব থেকে ফোনে স্ক্যানার খুলে একটি QR কার্ড স্ক্যান করুন!
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {overview.recentLogs.map((log: any) => {
                  const personName = log.student?.name ?? log.teacher?.name ?? log.qrCode
                  const isDue = (log.student?.feeDueAmount ?? 0) > 0
                  const gateLateTime =
                    gates.find((g: any) => g.id === log.gateId)?.lateTime ?? "08:15"
                  const isLate =
                    log.personType === "STUDENT" &&
                    isAfterLateTime(log.scannedAt, gateLateTime)
                  return (
                    <div
                      key={log.id}
                      className="rounded-xl border border-border/60 bg-background/60 p-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {log.action === "PRESENT" ? (
                            <CheckCircle2 className={`size-3.5 shrink-0 ${isLate ? "text-rose-500" : "text-emerald-500"}`} />
                          ) : log.action === "CHECK_IN" ? (
                            <LogIn className="size-3.5 text-indigo-500 shrink-0" />
                          ) : (
                            <LogOut className="size-3.5 text-sky-500 shrink-0" />
                          )}
                          <p className="text-xs font-bold text-foreground">{personName}</p>
                          <span className="text-[10px] font-mono text-muted-foreground">{log.qrCode}</span>
                          {isLate && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300">
                              <Clock className="size-3" />
                              দেরি (Late)
                            </span>
                          )}
                          {isDue && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                              <AlertTriangle className="size-3" />
                              ফি বকেয়া ৳{log.student.feeDueAmount}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {log.action === "PRESENT"
                            ? "শিক্ষার্থী উপস্থিত"
                            : log.action === "CHECK_IN"
                              ? "শিক্ষক ক্লাস শুরু (CHECK-IN)"
                              : `শিক্ষক ক্লাস শেষ (CHECK-OUT${log.durationMinutes ? ` · ${log.durationMinutes} মিনিট` : ""})`}
                          {log.gate?.name ? ` · ${log.gate.name}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] font-semibold tabular-nums text-foreground">
                          {formatTimeBn(log.scannedAt)}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {log.isOfflineSynced ? "অফলাইন থেকে সিঙ্কড" : "লাইভ স্ক্যান"}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Teacher Class & Pay Summary */}
          <section className="lg:col-span-5 rounded-2xl border border-border/70 bg-card p-4 space-y-3">
            <h2 className="text-sm font-bold text-foreground">
              শিক্ষকের ক্লাস ও সম্মানী সারসংক্ষেপ
            </h2>
            {!overview || overview.teacherSummary.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">কোনো শিক্ষক পাওয়া যায়নি।</p>
            ) : (
              <div className="space-y-2.5">
                {overview.teacherSummary.map((t: any) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-border/60 bg-background/60 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{t.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {t.subject || "শিক্ষক"} · ৳{t.perClassRate}/ক্লাস
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-indigo-500 tabular-nums">
                        {t.completedClasses}টি ক্লাস ({t.totalMinutes} মি.)
                      </p>
                      <p className="text-[11px] font-semibold text-foreground tabular-nums">
                        সম্মানী: ৳{t.estimatedPay.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Members & Print-Ready QR ID Cards */}
      {activeTab === "members" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:hidden">
            {/* Add Student Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!studentForm.name.trim()) return
                createStudentMutation.mutate({
                  name: studentForm.name,
                  className: studentForm.className,
                  batchName: studentForm.batchName,
                  roll: studentForm.roll,
                  guardianPhone: studentForm.guardianPhone,
                  feeDueAmount: Number(studentForm.feeDueAmount) || 0,
                })
              }}
              className="rounded-2xl border border-border/70 bg-card p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-foreground">নতুন শিক্ষার্থী যোগ করুন</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <Label className="text-xs">নাম</Label>
                  <Input
                    value={studentForm.name}
                    onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="যেমন: রাফি আহমেদ"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">শ্রেণি</Label>
                  <Input
                    value={studentForm.className}
                    onChange={(e) => setStudentForm((p) => ({ ...p, className: e.target.value }))}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">রোল</Label>
                  <Input
                    value={studentForm.roll}
                    onChange={(e) => setStudentForm((p) => ({ ...p, roll: e.target.value }))}
                    placeholder="যেমন: ০৭"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">ব্যাচ</Label>
                  <Input
                    value={studentForm.batchName}
                    onChange={(e) => setStudentForm((p) => ({ ...p, batchName: e.target.value }))}
                    placeholder="যেমন: সকাল ব্যাচ"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">বকেয়া ফি (৳)</Label>
                  <Input
                    type="number"
                    value={studentForm.feeDueAmount}
                    onChange={(e) => setStudentForm((p) => ({ ...p, feeDueAmount: e.target.value }))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={createStudentMutation.isPending}
                className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
              >
                <Plus className="size-3.5" />
                শিক্ষার্থী ও QR তৈরি করুন
              </Button>
            </form>

            {/* Add Teacher Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!teacherForm.name.trim()) return
                createTeacherMutation.mutate({
                  name: teacherForm.name,
                  subject: teacherForm.subject,
                  phone: teacherForm.phone,
                  perClassRate: Number(teacherForm.perClassRate) || 0,
                })
              }}
              className="rounded-2xl border border-border/70 bg-card p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-foreground">নতুন শিক্ষক যোগ করুন</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <Label className="text-xs">শিক্ষকের নাম</Label>
                  <Input
                    value={teacherForm.name}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="যেমন: আরিফ স্যার"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">বিষয়</Label>
                  <Input
                    value={teacherForm.subject}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="যেমন: গণিত"
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">প্রতি ক্লাস সম্মানী (৳)</Label>
                  <Input
                    type="number"
                    value={teacherForm.perClassRate}
                    onChange={(e) => setTeacherForm((p) => ({ ...p, perClassRate: e.target.value }))}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={createTeacherMutation.isPending}
                className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
              >
                <Plus className="size-3.5" />
                শিক্ষক ও QR তৈরি করুন
              </Button>
            </form>
          </div>

          <div className="flex items-center justify-between print:hidden">
            <h2 className="text-sm font-bold text-foreground">প্রিন্ট-রেডি QR ID কার্ডসমূহ</h2>
            <Button
              type="button"
              size="sm"
              onClick={() => window.print()}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5"
            >
              <Printer className="size-3.5" />
              সব ID কার্ড প্রিন্ট করুন
            </Button>
          </div>

          {loadingMembers ? (
            <p className="text-xs text-muted-foreground text-center py-8">লোড হচ্ছে...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2">
              {(members?.students ?? []).map((s: any) => {
                const cardId = `qr-card-${s.id}`
                return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-border/80 bg-white text-slate-900 shadow-sm break-inside-avoid relative overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => deleteStudentMutation.mutate({ id: s.id })}
                    className="absolute top-2 right-2 p-1 rounded text-slate-400 hover:text-red-500 print:hidden cursor-pointer z-10"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <div
                    id={cardId}
                    className="p-4 flex flex-col items-center text-center gap-2.5 bg-white"
                  >
                    <div className="w-full rounded-lg py-1 text-[11px] font-bold text-white bg-emerald-600">
                      {(tenantProfile as any)?.nameBn || "শিক্ষার্থী পরিচয়পত্র"}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-600">
                        {[s.className, s.batchName, s.roll ? `রোল: ${s.roll}` : null].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-2 bg-white">
                      <QRCodeSVG value={s.qrCode} size={124} level="M" />
                    </div>
                    <p className="text-[11px] font-mono font-semibold text-slate-500">{s.qrCode}</p>
                  </div>
                  <div className="px-4 pb-3 print:hidden">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => downloadCardPng(cardId, `student-${s.qrCode.replace(":", "-")}`)}
                      className="w-full h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1.5 border-slate-300 text-slate-800 hover:bg-slate-100"
                    >
                      <Download className="size-3.5" />
                      PNG ডাউনলোড
                    </Button>
                  </div>
                </div>
                )
              })}

              {(members?.teachers ?? []).map((t: any) => {
                const cardId = `qr-card-${t.id}`
                return (
                <div
                  key={t.id}
                  className="rounded-2xl border border-border/80 bg-white text-slate-900 shadow-sm break-inside-avoid relative overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => deleteTeacherMutation.mutate({ id: t.id })}
                    className="absolute top-2 right-2 p-1 rounded text-slate-400 hover:text-red-500 print:hidden cursor-pointer z-10"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <div
                    id={cardId}
                    className="p-4 flex flex-col items-center text-center gap-2.5 bg-white"
                  >
                    <div className="w-full rounded-lg py-1 text-[11px] font-bold text-white bg-indigo-600">
                      {(tenantProfile as any)?.nameBn || "শিক্ষক"} · শিক্ষক আইডি
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900">{t.name}</p>
                      <p className="text-xs text-slate-600">{t.subject || "শিক্ষক"}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-2 bg-white">
                      <QRCodeSVG value={t.qrCode} size={124} level="M" />
                    </div>
                    <p className="text-[11px] font-mono font-semibold text-slate-500">{t.qrCode}</p>
                  </div>
                  <div className="px-4 pb-3 print:hidden">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => downloadCardPng(cardId, `teacher-${t.qrCode.replace(":", "-")}`)}
                      className="w-full h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1.5 border-slate-300 text-slate-800 hover:bg-slate-100"
                    >
                      <Download className="size-3.5" />
                      PNG ডাউনলোড
                    </Button>
                  </div>
                </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Gate Links */}
      {activeTab === "gates" && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!gateForm.name.trim()) return
              createGateMutation.mutate(gateForm)
            }}
            className="rounded-2xl border border-border/70 bg-card p-4 flex flex-col sm:flex-row items-end gap-3"
          >
            <div className="space-y-1 flex-1 w-full">
              <Label className="text-xs">নতুন গেটের নাম</Label>
              <Input
                value={gateForm.name}
                onChange={(e) => setGateForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="যেমন: ২য় তলা অফিস গেট"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1 w-full sm:w-36">
              <Label className="text-xs">লেট টাইম (২৪ ঘণ্টা)</Label>
              <Input
                value={gateForm.lateTime}
                onChange={(e) => setGateForm((p) => ({ ...p, lateTime: e.target.value }))}
                placeholder="08:15"
                className="h-9 text-xs font-mono"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={createGateMutation.isPending}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer gap-1.5 w-full sm:w-auto"
            >
              <Plus className="size-3.5" />
              গেট লিংক তৈরি করুন
            </Button>
          </form>

          {loadingGates ? (
            <p className="text-xs text-muted-foreground text-center py-8">লোড হচ্ছে...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gates.map((gate: any) => {
                const path = `/gate/${tenantSlug}/${gate.token}`
                const fullUrl = `${origin}${path}`
                return (
                  <div
                    key={gate.id}
                    className="rounded-2xl border border-border/70 bg-card p-5 flex flex-col sm:flex-row items-center gap-5"
                  >
                    <div className="rounded-xl border border-border bg-white p-2.5 shrink-0">
                      <QRCodeSVG value={fullUrl || path} size={116} level="M" />
                    </div>
                    <div className="space-y-2.5 flex-1 min-w-0 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground">{gate.name}</h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            gate.isActive
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-red-500/15 text-red-600 dark:text-red-400"
                          }`}
                        >
                          {gate.isActive ? "চালু আছে" : "বন্ধ"}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground break-all">
                        {path}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        লেট টাইম: {gate.lateTime || "08:15"} · মোট স্ক্যান: {gate._count?.logs ?? 0}
                      </p>
                      <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                        <Button asChild size="sm" className="h-8 rounded-lg text-xs cursor-pointer gap-1">
                          <Link href={path} target="_blank">
                            <ExternalLink className="size-3.5" />
                            স্ক্যানার খুলুন
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg text-xs cursor-pointer gap-1"
                          onClick={() => {
                            navigator.clipboard?.writeText(fullUrl)
                            toast.success("গেট লিংক কপি হয়েছে!")
                          }}
                        >
                          <Copy className="size-3.5" />
                          কপি
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 rounded-lg text-xs cursor-pointer"
                          onClick={() =>
                            toggleGateMutation.mutate({ id: gate.id, isActive: !gate.isActive })
                          }
                        >
                          {gate.isActive ? "বন্ধ করুন" : "চালু করুন"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
