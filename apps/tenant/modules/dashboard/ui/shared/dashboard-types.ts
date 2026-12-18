export interface DashboardMetrics {
  totalPapers: number;
  publishedPapers: number;
  draftPapers: number;
  totalQuestions: number;
  creditBalance: number;
  lifetimeCreditsSpent: number;
  totalOnlineExams: number;
  liveOnlineExams: number;
  totalOmrSessions: number;
  teamMemberCount: number;
  totalExamAttempts: number;
  totalOmrScans: number;
}

export interface DashboardMonthlyTrendItem {
  key: string;
  monthLabel: string;
  count: number;
}

export interface DashboardPaperSubject {
  id: string;
  subjectName: string;
  subjectTotal: number;
}

export interface DashboardRecentPaper {
  id: string;
  title: string;
  examName: string;
  className: string;
  status: string;
  total: number;
  timeInMinutes: number;
  questionCount: number;
  subjectCount: number;
  subjects: DashboardPaperSubject[];
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface DashboardOnlineExam {
  id: string;
  title: string;
  examCode: string;
  className: string | null;
  status: string;
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
  attemptCount: number;
  startTime: Date | string | null;
  updatedAt: Date | string;
}

export interface DashboardOmrSession {
  id: string;
  title: string;
  totalQuestions: number;
  scanCount: number;
  updatedAt: Date | string;
}

export interface DashboardClassDistribution {
  classId: string;
  className: string;
  count: number;
}

export interface DashboardHistoryItem {
  id: string;
  action: string;
  actorType: string;
  createdAt: Date | string;
  paperTitle: string;
  paperId: string | null;
}

export interface DashboardSubscription {
  status: string;
  planName: string;
  currentPeriodEnd?: Date | string | null;
  isCreditsEffective?: boolean;
}

export interface TenantDashboardData {
  metrics: DashboardMetrics;
  recentPapers: DashboardRecentPaper[];
  onlineExams: DashboardOnlineExam[];
  omrSessions: DashboardOmrSession[];
  classDistribution: DashboardClassDistribution[];
  monthlyPaperTrend: DashboardMonthlyTrendItem[];
  recentHistory: DashboardHistoryItem[];
  subscription: DashboardSubscription | null;
}
