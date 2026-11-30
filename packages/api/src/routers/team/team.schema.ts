import { z } from "zod"

export const inviteMemberSchema = z.object({
  email: z.string().email("সঠিক ইমেইল ঠিকানা প্রদান করুন"),
  name: z.string().optional(),
  role: z.enum(["ADMIN", "TEACHER", "OPERATOR"]).default("TEACHER"),
  message: z.string().optional(),
})

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>

export const updateMemberRoleSchema = z.object({
  memberId: z.string().min(1, "মেম্বার আইডি আবশ্যক"),
  role: z.enum(["ADMIN", "TEACHER", "OPERATOR"]),
})

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>

export const removeMemberSchema = z.object({
  memberId: z.string().min(1, "মেম্বার আইডি আবশ্যক"),
})

export type RemoveMemberInput = z.infer<typeof removeMemberSchema>

export const revokeInvitationSchema = z.object({
  invitationId: z.string().min(1, "ইনভাইটেশন আইডি আবশ্যক"),
})

export type RevokeInvitationInput = z.infer<typeof revokeInvitationSchema>

export const resendInvitationSchema = z.object({
  invitationId: z.string().min(1, "ইনভাইটেশন আইডি আবশ্যক"),
})

export type ResendInvitationInput = z.infer<typeof resendInvitationSchema>
