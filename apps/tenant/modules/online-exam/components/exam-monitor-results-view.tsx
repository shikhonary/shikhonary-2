"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import {
  ArrowLeft,
  Download,
  RefreshCw,
  ShieldAlert,
  Trophy,
  Users,
} from "lucide-react"

interface ExamMonitorResultsViewProps {
  examId: string
}

export function ExamMonitorResultsView({ examId }: ExamMonitorResultsViewProps) {
  const [tab, setTab] = useState<"monitor" | "results">("monitor")

  const {
    data: monitorData,
    isLoading: loadingMonitor,
    refetch: refetchMonitor,
  } = useQuery({
    ...trpc.onlineExam.monitor.queryOptions({ id: examId }),
    refetchInterval: tab === "monitor" ? 10_000 : false,
  })

  const { data: resultsData, isLoading: loadingResults } = useQuery({
    ...trpc.onlineExam.results.queryOptions({ id: examId }),
    enabled: tab === "results",
  })

  const handleExportCsv = () => {
    if (!resultsData) return
    const headers = [
      "Rank",
      "Student Name",
      "Identifier",
      "Status",
      "Score",
      "Total Marks",
      "Correct",
      "Wrong",
      "Unanswered",
      "Tab Switches",
      "Violations",
      "Passed",
    ]
    const rows = resultsData.attempts.map((a) => [
      a.rank,
      `"${a.studentName.replace(/"/g, '""')}"`,
      `"${a.studentIdentifier.replace(/"/g, '""')}"`,
      a.status,
      a.score,
      resultsData.exam.totalMarks,
      a.correctCount,
      a.wrongCount,
      a.unansweredCount,
      a.tabSwitchCount,
      a.violationCount,
      a.passed ? "YES" : "NO",
    ])
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${resultsData.exam.examCode}-results.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href="/online-exam">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Online Exams
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">
            {monitorData?.exam.title ?? "Exam Monitor & Results"}
          </h1>
          {monitorData?.exam && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono bg-muted px-1.5 py-0.5 rounded">
                {monitorData.exam.examCode}
              </span>
              <Badge variant="outline">{monitorData.exam.status}</Badge>
              <span>• {monitorData.exam.durationMinutes} min</span>
              <span>• {monitorData.exam.totalMarks} Marks</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={tab === "monitor" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("monitor")}
          >
            <Users className="mr-1.5 h-4 w-4" />
            Live Monitor
          </Button>
          <Button
            variant={tab === "results" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("results")}
          >
            <Trophy className="mr-1.5 h-4 w-4" />
            Results &amp; Merit List
          </Button>
        </div>
      </div>

      {/* Live Monitor Tab */}
      {tab === "monitor" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-primary" />
              Attempts &amp; Anti-Cheating Log
            </CardTitle>
            <Button size="sm" variant="outline" onClick={() => refetchMonitor()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            {loadingMonitor ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Loading monitor data...
              </div>
            ) : !monitorData?.attempts.length ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No students have started this exam yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2.5 pr-4">Student</th>
                      <th className="py-2.5 pr-4">Identifier</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Answered</th>
                      <th className="py-2.5 pr-4">Tab Switches</th>
                      <th className="py-2.5 pr-4">Total Violations</th>
                      <th className="py-2.5">Recent Events</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {monitorData.attempts.map((a) => (
                      <tr key={a.id}>
                        <td className="py-3 pr-4 font-medium">{a.studentName}</td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {a.studentIdentifier}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              a.status === "IN_PROGRESS"
                                ? "default"
                                : a.status === "DISQUALIFIED"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {a.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">{a._count.answers}</td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={a.tabSwitchCount > 0 ? "destructive" : "outline"}
                          >
                            {a.tabSwitchCount}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">{a.violationCount}</td>
                        <td className="py-3 text-xs text-muted-foreground">
                          {a.violations.length > 0
                            ? a.violations
                                .slice(0, 3)
                                .map((v) => v.type)
                                .join(", ")
                            : "Clean"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Results Tab */}
      {tab === "results" && (
        <div className="space-y-4">
          {resultsData && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">
                    Completed
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold">
                  {resultsData.summary.totalCompleted}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">
                    Average Score
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold">
                  {resultsData.summary.avgScore}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">
                    Highest Score
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold text-emerald-600">
                  {resultsData.summary.highestScore}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground">
                    Pass Rate
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold">
                  {resultsData.summary.passRate}%
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base">Merit List</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCsv}
                disabled={!resultsData?.attempts.length}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResults ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Loading results...
                </div>
              ) : !resultsData?.attempts.length ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No completed submissions yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="py-2.5 pr-4">Rank</th>
                        <th className="py-2.5 pr-4">Student</th>
                        <th className="py-2.5 pr-4">Identifier</th>
                        <th className="py-2.5 pr-4">Score</th>
                        <th className="py-2.5 pr-4">Correct / Wrong</th>
                        <th className="py-2.5 pr-4">Violations</th>
                        <th className="py-2.5">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {resultsData.attempts.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 pr-4 font-bold">#{a.rank}</td>
                          <td className="py-3 pr-4 font-medium">{a.studentName}</td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {a.studentIdentifier}
                          </td>
                          <td className="py-3 pr-4 font-semibold">
                            {a.score} / {resultsData.exam.totalMarks}
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <span className="text-emerald-600 font-medium">
                              {a.correctCount}✓
                            </span>{" "}
                            /{" "}
                            <span className="text-rose-600 font-medium">
                              {a.wrongCount}✗
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            {a.violationCount > 0 ? (
                              <Badge variant="destructive">{a.violationCount}</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">0</span>
                            )}
                          </td>
                          <td className="py-3">
                            <Badge variant={a.passed ? "default" : "destructive"}>
                              {a.passed ? "PASSED" : "FAILED"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
