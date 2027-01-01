import crypto from "node:crypto"
import { TRPCError } from "@trpc/server"
import { getTenantDb, type PrismaClient } from "@workspace/db"
import type { z } from "zod"
import type {
  createGateSchema,
  createStudentSchema,
  createTeacherSchema,
  getGatePublicInfoSchema,
  listAttendanceLogsSchema,
  submitScanBatchSchema,
} from "./attendance.schema"

function generateShortQr(prefix: "S" | "T"): string {
  const num = crypto.randomInt(1000, 99999)
  return `${prefix}:${num}`
}

async function resolvePublicGateContext(
  mainDb: PrismaClient,
  tenantSlug: string,
  gateToken: string
) {
  const tenant = await mainDb.tenant.findUnique({
    where: { slug: tenantSlug },
    select: {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      logo: true,
      isActive: true,
      connectionString: true,
    },
  })

  if (!tenant || !tenant.isActive || !tenant.connectionString) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "প্রতিষ্ঠানটি পাওয়া যায়নি বা নিষ্ক্রিয় রয়েছে।",
    })
  }

  const tenantDb = getTenantDb(tenant.id, tenant.connectionString) as any
  const gate = await tenantDb.attendanceGate.findUnique({
    where: { token: gateToken },
  })

  if (!gate) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "গেট স্ক্যানার লিংকটি সঠিক নয়।",
    })
  }

  if (!gate.isActive) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "এই গেট স্ক্যানারটি অ্যাডমিন কর্তৃক সাময়িকভাবে বন্ধ রাখা হয়েছে।",
    })
  }

  return { tenant, tenantDb, gate }
}

export async function listAttendanceMembers(tenantDb: any) {
  const [students, teachers] = await Promise.all([
    tenantDb.student.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    }),
    tenantDb.teacher.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    }),
  ])

  return { students, teachers }
}

export async function createAttendanceStudent(
  tenantDb: any,
  input: z.infer<typeof createStudentSchema>
) {
  let qrCode = generateShortQr("S")
  for (let i = 0; i < 5; i++) {
    const exists = await tenantDb.student.findUnique({ where: { qrCode } })
    if (!exists) break
    qrCode = generateShortQr("S")
  }

  return tenantDb.student.create({
    data: {
      qrCode,
      name: input.name.trim(),
      className: input.className?.trim() || null,
      batchName: input.batchName?.trim() || null,
      roll: input.roll?.trim() || null,
      guardianPhone: input.guardianPhone?.trim() || null,
      feeDueAmount: input.feeDueAmount ?? 0,
      isActive: true,
    },
  })
}

export async function createAttendanceTeacher(
  tenantDb: any,
  input: z.infer<typeof createTeacherSchema>
) {
  let qrCode = generateShortQr("T")
  for (let i = 0; i < 5; i++) {
    const exists = await tenantDb.teacher.findUnique({ where: { qrCode } })
    if (!exists) break
    qrCode = generateShortQr("T")
  }

  return tenantDb.teacher.create({
    data: {
      qrCode,
      name: input.name.trim(),
      subject: input.subject?.trim() || null,
      phone: input.phone?.trim() || null,
      perClassRate: input.perClassRate ?? 0,
      isActive: true,
    },
  })
}

export async function deleteAttendanceStudent(tenantDb: any, id: string) {
  await tenantDb.student.delete({ where: { id } })
  return { success: true }
}

export async function deleteAttendanceTeacher(tenantDb: any, id: string) {
  await tenantDb.teacher.delete({ where: { id } })
  return { success: true }
}

export async function listAttendanceGates(tenantDb: any) {
  return tenantDb.attendanceGate.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { logs: true } },
    },
  })
}

export async function createAttendanceGate(
  tenantDb: any,
  input: z.infer<typeof createGateSchema>
) {
  const token = `gate-${crypto.randomBytes(6).toString("hex")}`
  return tenantDb.attendanceGate.create({
    data: {
      name: input.name.trim(),
      lateTime: input.lateTime?.trim() || "08:15",
      token,
      isActive: true,
    },
  })
}

export async function toggleAttendanceGate(
  tenantDb: any,
  id: string,
  isActive: boolean
) {
  return tenantDb.attendanceGate.update({
    where: { id },
    data: { isActive },
  })
}

export async function getAttendanceOverview(
  tenantDb: any,
  input: z.infer<typeof listAttendanceLogsSchema>
) {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const whereLog: any = {}
  if (input.personType !== "ALL") {
    whereLog.personType = input.personType
  }

  const [studentsCount, teachersCount, todayStudentLogs, todayTeacherLogs, recentLogs, teachers] =
    await Promise.all([
      tenantDb.student.count({ where: { isActive: true } }),
      tenantDb.teacher.count({ where: { isActive: true } }),
      tenantDb.attendanceLog.findMany({
        where: { personType: "STUDENT", scannedAt: { gte: startOfDay } },
        select: { studentId: true },
      }),
      tenantDb.attendanceLog.findMany({
        where: { personType: "TEACHER", scannedAt: { gte: startOfDay } },
        orderBy: { scannedAt: "desc" },
        select: { teacherId: true, action: true, durationMinutes: true },
      }),
      tenantDb.attendanceLog.findMany({
        where: whereLog,
        take: input.limit,
        orderBy: { scannedAt: "desc" },
        include: {
          student: true,
          teacher: true,
          gate: { select: { id: true, name: true } },
        },
      }),
      tenantDb.teacher.findMany({
        where: { isActive: true },
        include: {
          logs: {
            where: { action: "CHECK_OUT" },
            select: { durationMinutes: true },
          },
        },
      }),
    ])

  const presentStudentsToday = new Set(
    todayStudentLogs.map((l: any) => l.studentId).filter(Boolean)
  ).size

  const latestTeacherAction = new Map<string, string>()
  for (const log of todayTeacherLogs) {
    if (log.teacherId && !latestTeacherAction.has(log.teacherId)) {
      latestTeacherAction.set(log.teacherId, log.action)
    }
  }
  const activeTeachersInClass = Array.from(latestTeacherAction.values()).filter(
    (a) => a === "CHECK_IN"
  ).length

  const teacherSummary = teachers.map((t: any) => {
    const completedClasses = t.logs.length
    const totalMinutes = t.logs.reduce(
      (sum: number, l: any) => sum + (l.durationMinutes ?? 0),
      0
    )
    return {
      id: t.id,
      name: t.name,
      subject: t.subject,
      qrCode: t.qrCode,
      perClassRate: t.perClassRate,
      completedClasses,
      totalMinutes,
      estimatedPay: completedClasses * (t.perClassRate ?? 0),
    }
  })

  return {
    stats: {
      totalStudents: studentsCount,
      totalTeachers: teachersCount,
      presentStudentsToday,
      activeTeachersInClass,
      totalLogsCount: recentLogs.length,
    },
    teacherSummary,
    recentLogs,
  }
}

export async function getGatePublicInfo(
  mainDb: PrismaClient,
  input: z.infer<typeof getGatePublicInfoSchema>
) {
  const { tenant, tenantDb, gate } = await resolvePublicGateContext(
    mainDb,
    input.tenantSlug,
    input.gateToken
  )

  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const [todayStudentLogs, students, teachers] = await Promise.all([
    tenantDb.attendanceLog.findMany({
      where: { personType: "STUDENT", scannedAt: { gte: startOfDay } },
      select: { studentId: true },
    }),
    tenantDb.student.findMany({
      where: { isActive: true },
      select: {
        id: true,
        qrCode: true,
        name: true,
        className: true,
        batchName: true,
        roll: true,
        feeDueAmount: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    tenantDb.teacher.findMany({
      where: { isActive: true },
      select: {
        id: true,
        qrCode: true,
        name: true,
        subject: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const presentTodayCount = new Set(
    todayStudentLogs.map((l: any) => l.studentId).filter(Boolean)
  ).size

  return {
    tenant: {
      name: tenant.name,
      nameBn: tenant.nameBn,
      slug: tenant.slug,
      logo: tenant.logo,
    },
    gate: {
      id: gate.id,
      name: gate.name,
      lateTime: gate.lateTime,
    },
    presentTodayCount,
    directory: {
      students,
      teachers,
    },
  }
}

export async function submitScanBatch(
  mainDb: PrismaClient,
  input: z.infer<typeof submitScanBatchSchema>
) {
  const { tenantDb, gate } = await resolvePublicGateContext(
    mainDb,
    input.tenantSlug,
    input.gateToken
  )

  const results: Array<{
    idempotencyKey: string
    qrCode: string
    status: "OK" | "DUPLICATE" | "NOT_FOUND"
    action?: "PRESENT" | "CHECK_IN" | "CHECK_OUT"
    personType?: "STUDENT" | "TEACHER"
    name?: string
    subtitle?: string
    scannedAt?: string
    durationMinutes?: number | null
    feeDueAmount?: number
  }> = []

  // Process chronologically so CHECK_IN -> CHECK_OUT pairing stays exact even on offline sync
  const orderedScans = [...input.scans].sort(
    (a, b) => new Date(a.scannedAt).getTime() - new Date(b.scannedAt).getTime()
  )

  for (const item of orderedScans) {
    const normalizedCode = item.qrCode.trim().toUpperCase()
    const scanDate = new Date(item.scannedAt)
    const validScanDate = Number.isNaN(scanDate.getTime()) ? new Date() : scanDate

    const existingIdem = await tenantDb.attendanceLog.findUnique({
      where: { idempotencyKey: item.idempotencyKey },
      include: { student: true, teacher: true },
    })

    if (existingIdem) {
      results.push({
        idempotencyKey: item.idempotencyKey,
        qrCode: normalizedCode,
        status: "DUPLICATE",
        action: existingIdem.action,
        personType: existingIdem.personType,
        name: existingIdem.student?.name ?? existingIdem.teacher?.name,
        scannedAt: existingIdem.scannedAt.toISOString(),
        durationMinutes: existingIdem.durationMinutes,
      })
      continue
    }

    if (normalizedCode.startsWith("S:")) {
      const student = await tenantDb.student.findUnique({
        where: { qrCode: normalizedCode },
      })
      if (!student || !student.isActive) {
        results.push({
          idempotencyKey: item.idempotencyKey,
          qrCode: normalizedCode,
          status: "NOT_FOUND",
        })
        continue
      }

      const log = await tenantDb.attendanceLog.create({
        data: {
          gateId: gate.id,
          personType: "STUDENT",
          studentId: student.id,
          qrCode: normalizedCode,
          action: "PRESENT",
          scannedAt: validScanDate,
          isOfflineSynced: item.isOfflineSynced,
          idempotencyKey: item.idempotencyKey,
        },
      })

      results.push({
        idempotencyKey: item.idempotencyKey,
        qrCode: normalizedCode,
        status: "OK",
        action: "PRESENT",
        personType: "STUDENT",
        name: student.name,
        subtitle: [student.className, student.batchName, student.roll ? `রোল: ${student.roll}` : null]
          .filter(Boolean)
          .join(" · "),
        scannedAt: log.scannedAt.toISOString(),
        feeDueAmount: student.feeDueAmount ?? 0,
      })
      continue
    }

    if (normalizedCode.startsWith("T:")) {
      const teacher = await tenantDb.teacher.findUnique({
        where: { qrCode: normalizedCode },
      })
      if (!teacher || !teacher.isActive) {
        results.push({
          idempotencyKey: item.idempotencyKey,
          qrCode: normalizedCode,
          status: "NOT_FOUND",
        })
        continue
      }

      const prevTeacherLog = await tenantDb.attendanceLog.findFirst({
        where: { teacherId: teacher.id, scannedAt: { lte: validScanDate } },
        orderBy: { scannedAt: "desc" },
      })

      let action: "CHECK_IN" | "CHECK_OUT" = "CHECK_IN"
      let durationMinutes: number | null = null

      if (prevTeacherLog && prevTeacherLog.action === "CHECK_IN") {
        action = "CHECK_OUT"
        durationMinutes = Math.max(
          1,
          Math.round(
            (validScanDate.getTime() - prevTeacherLog.scannedAt.getTime()) / 60_000
          )
        )
      }

      const log = await tenantDb.attendanceLog.create({
        data: {
          gateId: gate.id,
          personType: "TEACHER",
          teacherId: teacher.id,
          qrCode: normalizedCode,
          action,
          scannedAt: validScanDate,
          durationMinutes,
          isOfflineSynced: item.isOfflineSynced,
          idempotencyKey: item.idempotencyKey,
        },
      })

      results.push({
        idempotencyKey: item.idempotencyKey,
        qrCode: normalizedCode,
        status: "OK",
        action,
        personType: "TEACHER",
        name: teacher.name,
        subtitle: teacher.subject || "শিক্ষক",
        scannedAt: log.scannedAt.toISOString(),
        durationMinutes,
      })
      continue
    }

    results.push({
      idempotencyKey: item.idempotencyKey,
      qrCode: normalizedCode,
      status: "NOT_FOUND",
    })
  }

  return {
    syncedCount: results.filter((r) => r.status === "OK").length,
    results,
  }
}
