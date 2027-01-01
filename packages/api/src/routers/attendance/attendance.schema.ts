import { z } from "zod"

export const createStudentSchema = z.object({
  name: z.string().min(1, "শিক্ষার্থীর নাম আবশ্যক"),
  className: z.string().optional(),
  batchName: z.string().optional(),
  roll: z.string().optional(),
  guardianPhone: z.string().optional(),
  feeDueAmount: z.number().min(0).default(0),
})

export const createTeacherSchema = z.object({
  name: z.string().min(1, "শিক্ষকের নাম আবশ্যক"),
  subject: z.string().optional(),
  phone: z.string().optional(),
  perClassRate: z.number().min(0).default(0),
})

export const deleteMemberSchema = z.object({
  id: z.string().min(1),
})

export const createGateSchema = z.object({
  name: z.string().min(1, "গেটের নাম আবশ্যক"),
  lateTime: z.string().optional(), // HH:mm
})

export const toggleGateSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
})

export const getGatePublicInfoSchema = z.object({
  tenantSlug: z.string().min(1),
  gateToken: z.string().min(1),
})

export const scanBatchItemSchema = z.object({
  qrCode: z.string().min(1),
  scannedAt: z.string().min(1), // ISO timestamp from scanner device
  idempotencyKey: z.string().min(1),
  isOfflineSynced: z.boolean().default(false),
})

export const submitScanBatchSchema = z.object({
  tenantSlug: z.string().min(1),
  gateToken: z.string().min(1),
  scans: z.array(scanBatchItemSchema).min(1).max(200),
})

export const listAttendanceLogsSchema = z.object({
  limit: z.number().int().min(1).max(200).default(50),
  personType: z.enum(["ALL", "STUDENT", "TEACHER"]).default("ALL"),
})
