import "dotenv/config"
import fs from "node:fs"
import path from "node:path"
import crypto from "node:crypto"
import { fileURLToPath } from "node:url"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient as MainPrismaClient, TenantRole } from "../generated/main/client.js"
import { PrismaClient as TenantPrismaClient } from "../generated/tenant/client.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const BACKUP_PATH = path.resolve(__dirname, "../scratch/video-showcase-backup.json")

const CAMPUS_PLAN_ID = "cmv2324w20002ucmk88s610gc" // ক্যাম্পাস প্যাক

interface BackupManifest {
  appliedAt: string
  tenantId: string
  originalTenantFields: {
    address: string | null
    eiin: string | null
    board: string | null
    phone: string | null
    principalName: string | null
  }
  originalSubscriptionPlanId: string | null
  originalOwnerName: string | null
  ownerUserId: string | null
  createdUserIds: string[]
  createdMemberIds: string[]
  createdInvitationIds: string[]
  deletedOriginalInvitations: any[]
  softHiddenPaperIds: string[]
  softHiddenOmrSessionIds: string[]
  softHiddenOnlineExamIds: string[]
  createdPaperIds: string[]
  createdHistoryIds: string[]
  touchedPapersOriginalUpdatedAt: Array<{ id: string; updatedAt: string }>
  createdOmrSessionIds: string[]
  createdOnlineExamIds: string[]
}

const JUNK_REGEX = /(\bfaf\w*|\bffaff\b|\bgsg\b|\bnnnn\b|\btest\b|\bbb\b|v„v|\(কপি\))/i

const STUDENT_ROSTER = [
  { name: "তাহমিদ হাসান রাকিন", roll: "102401", set: "ক", correct: 29, wrong: 1 },
  { name: "নুসরাত ফারিয়া তাসনিম", roll: "102402", set: "খ", correct: 28, wrong: 1 },
  { name: "আরিফুল ইসলাম সিয়াম", roll: "102403", set: "গ", correct: 28, wrong: 2 },
  { name: "মেহেদী হাসান নাবিল", roll: "102404", set: "ঘ", correct: 27, wrong: 2 },
  { name: "সাদিয়া আফরিন মিম", roll: "102405", set: "ক", correct: 26, wrong: 2 },
  { name: "তানভীর আহমেদ অনিক", roll: "102406", set: "খ", correct: 26, wrong: 3 },
  { name: "জান্নাতুল ফেরদৌস ইভা", roll: "102407", set: "গ", correct: 25, wrong: 3 },
  { name: "রাফিউল করিম মাহিন", roll: "102408", set: "ঘ", correct: 25, wrong: 4 },
  { name: "মালিহা তাবাসসুম ঐশী", roll: "102409", set: "ক", correct: 24, wrong: 3 },
  { name: "সাকিব আল মাহমুদ", roll: "102410", set: "খ", correct: 24, wrong: 4 },
  { name: "তাসনিয়া রহমান প্রভা", roll: "102411", set: "গ", correct: 23, wrong: 4 },
  { name: "নাজমুল হুদা ফাহিম", roll: "102412", set: "ঘ", correct: 23, wrong: 5 },
  { name: "রুবাইয়া সুলতানা নিশি", roll: "102413", set: "ক", correct: 22, wrong: 4 },
  { name: "আব্দুল্লাহ আল মামুন", roll: "102414", set: "খ", correct: 22, wrong: 5 },
  { name: "ফাহমিদা ইয়াসমিন তন্বী", roll: "102415", set: "গ", correct: 21, wrong: 5 },
  { name: "ইমরান হোসেন রাব্বি", roll: "102416", set: "ঘ", correct: 21, wrong: 6 },
  { name: "সুমাইয়া আক্তার জ্যোতি", roll: "102417", set: "ক", correct: 20, wrong: 5 },
  { name: "শাহরিয়ার কবির তুষার", roll: "102418", set: "খ", correct: 19, wrong: 6 },
  { name: "আফসানা মিমি রিয়া", roll: "102419", set: "গ", correct: 19, wrong: 7 },
  { name: "মাহমুদুল হাসান জয়", roll: "102420", set: "ঘ", correct: 18, wrong: 6 },
  { name: "ইশরাত জাহান মৌ", roll: "102421", set: "ক", correct: 17, wrong: 7 },
  { name: "রাকিবুল ইসলাম হৃদয়", roll: "102422", set: "খ", correct: 16, wrong: 8 },
  { name: "শারমিন আক্তার কেয়া", roll: "102423", set: "গ", correct: 15, wrong: 8 },
  { name: "হাসিবুল ইসলাম শান্ত", roll: "102424", set: "ঘ", correct: 14, wrong: 9 },
  { name: "তানজিলা হক বর্ষা", roll: "102425", set: "ক", correct: 11, wrong: 10 },
  { name: "সোহানুর রহমান সোহান", roll: "102426", set: "খ", correct: 10, wrong: 12 },
]

const BENGALI_OPTIONS = ["ক", "খ", "গ", "ঘ"] as const

async function revertShowcase(mainPrisma: MainPrismaClient) {
  if (!fs.existsSync(BACKUP_PATH)) {
    console.log("No backup manifest found at", BACKUP_PATH)
    return
  }

  const backup: BackupManifest = JSON.parse(fs.readFileSync(BACKUP_PATH, "utf-8"))
  const tenant = await mainPrisma.tenant.findUniqueOrThrow({ where: { id: backup.tenantId } })
  const tenantPrisma = new TenantPrismaClient({
    adapter: new PrismaPg({ connectionString: tenant.connectionString! }),
  })

  console.log("Reverting showcase data for tenant:", tenant.slug)

  // 1. Delete created tenant records
  if (backup.createdOnlineExamIds.length > 0) {
    await tenantPrisma.onlineExam.deleteMany({ where: { id: { in: backup.createdOnlineExamIds } } })
  }
  if (backup.createdOmrSessionIds.length > 0) {
    await tenantPrisma.omrVerificationSession.deleteMany({ where: { id: { in: backup.createdOmrSessionIds } } })
  }
  if (backup.createdHistoryIds.length > 0) {
    await tenantPrisma.questionPaperHistory.deleteMany({ where: { id: { in: backup.createdHistoryIds } } })
  }
  if (backup.createdPaperIds.length > 0) {
    for (const pid of backup.createdPaperIds) {
      await tenantPrisma.questionPaperQuestion.deleteMany({ where: { questionPaperId: pid } })
      await tenantPrisma.questionPaper.deleteMany({ where: { id: pid } })
    }
  }

  // 2. Restore soft-hidden records
  if (backup.softHiddenPaperIds.length > 0) {
    await tenantPrisma.questionPaper.updateMany({
      where: { id: { in: backup.softHiddenPaperIds } },
      data: { deletedAt: null },
    })
  }
  if (backup.softHiddenOmrSessionIds.length > 0) {
    await tenantPrisma.omrVerificationSession.updateMany({
      where: { id: { in: backup.softHiddenOmrSessionIds } },
      data: { deletedAt: null },
    })
  }
  if (backup.softHiddenOnlineExamIds.length > 0) {
    await tenantPrisma.onlineExam.updateMany({
      where: { id: { in: backup.softHiddenOnlineExamIds } },
      data: { deletedAt: null },
    })
  }

  // 3. Restore touched paper updatedAt timestamps via raw SQL so @updatedAt doesn't override
  for (const item of backup.touchedPapersOriginalUpdatedAt) {
    await tenantPrisma.$executeRawUnsafe(
      `UPDATE "question_paper" SET "updatedAt" = $1::timestamptz WHERE "id" = $2`,
      item.updatedAt,
      item.id,
    )
  }

  // 4. Delete created invitations, members, users in main DB
  if (backup.createdInvitationIds.length > 0) {
    await mainPrisma.tenantInvitation.deleteMany({ where: { id: { in: backup.createdInvitationIds } } })
  }
  for (const inv of backup.deletedOriginalInvitations) {
    await mainPrisma.tenantInvitation.create({
      data: {
        id: inv.id,
        tenantId: inv.tenantId,
        email: inv.email,
        role: inv.role,
        token: inv.token,
        expiresAt: new Date(inv.expiresAt),
        invitedBy: inv.invitedBy,
        acceptedAt: inv.acceptedAt ? new Date(inv.acceptedAt) : null,
        acceptedBy: inv.acceptedBy,
        message: inv.message,
        name: inv.name,
        status: inv.status,
        referralCode: inv.referralCode,
      },
    })
  }
  if (backup.createdMemberIds.length > 0) {
    await mainPrisma.tenantMember.deleteMany({ where: { id: { in: backup.createdMemberIds } } })
  }
  if (backup.createdUserIds.length > 0) {
    await mainPrisma.user.deleteMany({ where: { id: { in: backup.createdUserIds } } })
  }

  // 5. Restore owner name, subscription plan, and tenant fields
  if (backup.ownerUserId && backup.originalOwnerName !== null) {
    await mainPrisma.user.update({
      where: { id: backup.ownerUserId },
      data: { name: backup.originalOwnerName },
    })
  }
  if (backup.originalSubscriptionPlanId) {
    await mainPrisma.subscription.update({
      where: { tenantId: backup.tenantId },
      data: { planId: backup.originalSubscriptionPlanId },
    })
  }
  await mainPrisma.tenant.update({
    where: { id: backup.tenantId },
    data: backup.originalTenantFields,
  })

  await tenantPrisma.$disconnect()
  fs.unlinkSync(BACKUP_PATH)
  console.log("✅ Successfully reverted basic tenant back to exact original state!")
}

async function applyShowcase(mainPrisma: MainPrismaClient) {
  if (fs.existsSync(BACKUP_PATH)) {
    console.log("Existing showcase found — reverting first for clean idempotent apply...")
    await revertShowcase(mainPrisma)
  }

  const tenant = await mainPrisma.tenant.findUniqueOrThrow({
    where: { slug: "basic" },
    include: {
      subscription: true,
      members: { include: { user: true } },
      invitations: true,
    },
  })

  const tenantPrisma = new TenantPrismaClient({
    adapter: new PrismaPg({ connectionString: tenant.connectionString! }),
  })

  const ownerMember = tenant.members.find((m) => m.role === "OWNER")

  const backup: BackupManifest = {
    appliedAt: new Date().toISOString(),
    tenantId: tenant.id,
    originalTenantFields: {
      address: tenant.address,
      eiin: tenant.eiin,
      board: tenant.board,
      phone: tenant.phone,
      principalName: tenant.principalName,
    },
    originalSubscriptionPlanId: tenant.subscription?.planId ?? null,
    originalOwnerName: ownerMember?.user?.name ?? null,
    ownerUserId: ownerMember?.userId ?? null,
    createdUserIds: [],
    createdMemberIds: [],
    createdInvitationIds: [],
    deletedOriginalInvitations: [],
    softHiddenPaperIds: [],
    softHiddenOmrSessionIds: [],
    softHiddenOnlineExamIds: [],
    createdPaperIds: [],
    createdHistoryIds: [],
    touchedPapersOriginalUpdatedAt: [],
    createdOmrSessionIds: [],
    createdOnlineExamIds: [],
  }

  // ── 1. Upgrade Tenant Profile & Campus Subscription ──
  await mainPrisma.tenant.update({
    where: { id: tenant.id },
    data: {
      address: "মিরপুর-১০, ঢাকা-১২১৬",
      board: "মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা",
      eiin: "108245",
      phone: "01711-248900",
      principalName: "মোঃ আনিসুর রহমান",
    },
  })

  if (tenant.subscription) {
    await mainPrisma.subscription.update({
      where: { tenantId: tenant.id },
      data: { planId: CAMPUS_PLAN_ID, status: "ACTIVE" },
    })
  }

  if (ownerMember) {
    await mainPrisma.user.update({
      where: { id: ownerMember.userId },
      data: { name: "মোঃ আনিসুর রহমান" },
    })
  }

  // ── 2. Seed Realistic Bangladeshi Faculty Team & Invitations ──
  const facultyToCreate: Array<{
    name: string
    email: string
    phone: string
    role: TenantRole
  }> = [
    {
      name: "ড. মাহবুবুর রহমান",
      email: "mahbub.coord.showcase@shikhonary.demo",
      phone: "+8801712001101",
      role: TenantRole.ADMIN,
    },
    {
      name: "ফারজানা আক্তার (English)",
      email: "farzana.eng.showcase@shikhonary.demo",
      phone: "+8801712001102",
      role: TenantRole.TEACHER,
    },
    {
      name: "সাব্বির আহমেদ (Physics)",
      email: "sabbir.phy.showcase@shikhonary.demo",
      phone: "+8801712001103",
      role: TenantRole.TEACHER,
    },
    {
      name: "নুসরাত জাহান (বাংলা)",
      email: "nusrat.bn.showcase@shikhonary.demo",
      phone: "+8801712001104",
      role: TenantRole.TEACHER,
    },
    {
      name: "তানভীর হাসান (প্রিন্ট ও OMR)",
      email: "tanvir.op.showcase@shikhonary.demo",
      phone: "+8801712001105",
      role: TenantRole.OPERATOR,
    },
  ]

  for (const f of facultyToCreate) {
    const user = await mainPrisma.user.create({
      data: {
        name: f.name,
        email: f.email,
        emailVerified: true,
        phoneNumber: f.phone,
        phoneNumberVerified: true,
      },
    })
    backup.createdUserIds.push(user.id)

    const member = await mainPrisma.tenantMember.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        role: f.role,
        isActive: true,
      },
    })
    backup.createdMemberIds.push(member.id)
  }

  // Backup and temporarily replace pending invitations if they contain test emails/names
  const pendingInvs = await mainPrisma.tenantInvitation.findMany({
    where: { tenantId: tenant.id },
  })
  backup.deletedOriginalInvitations = pendingInvs.map((inv) => ({
    ...inv,
    expiresAt: inv.expiresAt.toISOString(),
    acceptedAt: inv.acceptedAt?.toISOString() ?? null,
    createdAt: inv.createdAt.toISOString(),
    updatedAt: inv.updatedAt.toISOString(),
  }))
  if (pendingInvs.length > 0) {
    await mainPrisma.tenantInvitation.deleteMany({
      where: { id: { in: pendingInvs.map((i) => i.id) } },
    })
  }

  const showcaseInvites = [
    {
      name: "রাশেদুল করিম (গণিত বিভাগ)",
      email: "rashed.math@basiceducation.edu.bd",
      role: TenantRole.TEACHER,
      message: "দশম শ্রেণির অর্ধ-বার্ষিক গণিত প্রশ্নপত্র প্রণয়নে যুক্ত হওয়ার আমন্ত্রণ।",
    },
    {
      name: "সাদিয়া ইসলাম (অফিস অপারেটর)",
      email: "sadia.office@basiceducation.edu.bd",
      role: TenantRole.OPERATOR,
      message: "ফাইনাল প্রশ্নপত্র প্রিন্ট ও OMR স্ক্যানিং প্যানেলে যুক্ত হওয়ার আমন্ত্রণ।",
    },
  ]
  for (const inv of showcaseInvites) {
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)
    const createdInv = await mainPrisma.tenantInvitation.create({
      data: {
        tenantId: tenant.id,
        name: inv.name,
        email: inv.email,
        role: inv.role,
        message: inv.message,
        token: crypto.randomBytes(24).toString("hex"),
        expiresAt,
        invitedBy: "মোঃ আনিসুর রহমান",
        status: "PENDING",
      },
    })
    backup.createdInvitationIds.push(createdInv.id)
  }

  // ── 3. Soft-Hide Gibberish Test Papers, OMR Sessions & Online Exams ──
  const allActivePapers = await tenantPrisma.questionPaper.findMany({
    where: { deletedAt: null },
    select: { id: true, title: true, examName: true },
  })
  const junkPaperIds = allActivePapers
    .filter((p) => JUNK_REGEX.test(p.title) || JUNK_REGEX.test(p.examName))
    .map((p) => p.id)

  const hideTimestamp = new Date()
  if (junkPaperIds.length > 0) {
    await tenantPrisma.questionPaper.updateMany({
      where: { id: { in: junkPaperIds } },
      data: { deletedAt: hideTimestamp },
    })
    backup.softHiddenPaperIds = junkPaperIds
  }

  const allActiveOmr = await tenantPrisma.omrVerificationSession.findMany({
    where: { deletedAt: null },
    select: { id: true, title: true },
  })
  // Capture sample real scan previewImage BEFORE hiding old OMR sessions!
  const realScanWithImage = await tenantPrisma.omrScanRecord.findFirst({
    where: { previewImage: { not: null } },
    select: { previewImage: true, detectedData: true },
  })

  const junkOmrIds = allActiveOmr
    .filter((s) => JUNK_REGEX.test(s.title))
    .map((s) => s.id)
  if (junkOmrIds.length > 0) {
    await tenantPrisma.omrVerificationSession.updateMany({
      where: { id: { in: junkOmrIds } },
      data: { deletedAt: hideTimestamp },
    })
    backup.softHiddenOmrSessionIds = junkOmrIds
  }

  const allActiveExams = await tenantPrisma.onlineExam.findMany({
    where: { deletedAt: null },
    select: { id: true, title: true },
  })
  const junkExamIds = allActiveExams
    .filter((e) => JUNK_REGEX.test(e.title))
    .map((e) => e.id)
  if (junkExamIds.length > 0) {
    await tenantPrisma.onlineExam.updateMany({
      where: { id: { in: junkExamIds } },
      data: { deletedAt: hideTimestamp },
    })
    backup.softHiddenOnlineExamIds = junkExamIds
  }

  // ── 4. Create 1 Complete Class 10 Physics/Science Showcase Paper + Elevate Best Existing Papers ──
  // Find Class 10 & Physics (fallback to Science if Physics has fewer questions)
  const class10 = await mainPrisma.academicClass.findFirst({
    where: { nameBn: { contains: "দশম" }, isActive: true },
  })
  const physicsSub = await mainPrisma.academicSubject.findFirst({
    where: { id: "cmx4etb71000084tocq2jjdfe" },
  })
  const scienceSub = await mainPrisma.academicSubject.findFirst({
    where: { id: "cmwd7s7500000q8ej5i4vxeif" },
  })

  let chosenSub = physicsSub
  let subMcqs = chosenSub
    ? await mainPrisma.mcq.findMany({ where: { subjectId: chosenSub.id, isActive: true }, take: 25 })
    : []
  let subCqs = chosenSub
    ? await mainPrisma.cq.findMany({ where: { subjectId: chosenSub.id, isActive: true }, take: 8 })
    : []

  if (subMcqs.length < 15 && scienceSub) {
    const sciMcqs = await mainPrisma.mcq.findMany({ where: { subjectId: scienceSub.id, isActive: true }, take: 25 })
    const sciCqs = await mainPrisma.cq.findMany({ where: { subjectId: scienceSub.id, isActive: true }, take: 8 })
    if (sciMcqs.length > subMcqs.length) {
      chosenSub = scienceSub
      subMcqs = sciMcqs
      subCqs = sciCqs
    }
  }

  const mcqType = await mainPrisma.questionType.findFirst({ where: { id: "cmtr5l4rr001mp4tyxj9q3sva" } })
  const cqType = await mainPrisma.questionType.findFirst({ where: { nameBn: { contains: "সৃজনশীল" } } })

  if (class10 && chosenSub && subMcqs.length >= 10 && mcqType) {
    const mcqCount = Math.min(25, subMcqs.length)
    const cqCount = Math.min(8, subCqs.length)
    const cqAttempt = cqCount >= 5 ? 5 : cqCount
    const totalMarks = mcqCount * 1 + (cqType && cqCount > 0 ? cqAttempt * 10 : 0)

    const physicsPaper = await tenantPrisma.questionPaper.create({
      data: {
        title: `দশম - ${chosenSub.nameBn} - অর্ধ-বার্ষিক পরীক্ষা ২০২৬ প্রশ্নপত্র`,
        examName: "অর্ধ-বার্ষিক পরীক্ষা ২০২৬",
        classId: class10.id,
        className: class10.nameBn,
        status: "Published",
        total: totalMarks,
        timeInMinutes: 150,
        publishedAt: new Date(),
        createdBy: ownerMember?.userId ?? null,
        settings: {
          examName: "অর্ধ-বার্ষিক পরীক্ষা ২০২৬",
          institutionName: "বেসিক এডুকেশন কেয়ার",
          institutionAddress: "মিরপুর-১০, ঢাকা-১২১৬",
          showLogo: true,
          showWatermark: true,
          columns: 2,
          fontFamily: "SolaimanLipi",
          showOMRSheet: true,
          omrSettings: {
            includeRollNumber: true,
            includeSetCode: true,
            columns: 3,
          },
        },
      },
    })
    backup.createdPaperIds.push(physicsPaper.id)

    const paperSub = await tenantPrisma.questionPaperSubject.create({
      data: {
        questionPaperId: physicsPaper.id,
        subjectId: chosenSub.id,
        subjectName: chosenSub.nameBn,
        orderIndex: 0,
        subjectTotal: totalMarks,
      },
    })

    let qOrder = 0
    if (cqType && cqCount > 0) {
      const cqDist = await tenantPrisma.questionPaperSubjectMarkDistribution.create({
        data: {
          paperSubjectId: paperSub.id,
          questionTypeId: cqType.id,
          questionTypeName: cqType.nameBn,
          questionTypeNameBn: cqType.nameBn,
          marksPerQuestion: 10,
          questionCount: cqCount,
          questionsToAttempt: cqAttempt,
          totalMarks: cqAttempt * 10,
          orderIndex: 0,
        },
      })
      for (const cq of subCqs.slice(0, cqCount)) {
        await tenantPrisma.questionPaperQuestion.create({
          data: {
            questionPaperId: physicsPaper.id,
            distributionId: cqDist.id,
            cqId: cq.id,
            orderIndex: qOrder++,
            assignedMarks: 10,
          },
        })
      }
    }

    const mcqDist = await tenantPrisma.questionPaperSubjectMarkDistribution.create({
      data: {
        paperSubjectId: paperSub.id,
        questionTypeId: mcqType.id,
        questionTypeName: mcqType.nameBn,
        questionTypeNameBn: mcqType.nameBn,
        marksPerQuestion: 1,
        questionCount: mcqCount,
        totalMarks: mcqCount,
        orderIndex: 1,
      },
    })
    for (const mcq of subMcqs.slice(0, mcqCount)) {
      await tenantPrisma.questionPaperQuestion.create({
        data: {
          questionPaperId: physicsPaper.id,
          distributionId: mcqDist.id,
          mcqId: mcq.id,
          orderIndex: qOrder++,
          assignedMarks: 1,
        },
      })
    }
  }

  // Elevate best existing showcase papers to the top of Recent Papers!
  const heroExistingPaperIds = [
    "cmxh7q4ci000x7ctomqxky9mi", // দশম - English 2nd Paper - মডেল টেস্ট প্রশ্নপত্র (14 NCTB dists!)
    "cmvf99znm00dgiosxh7lb66s7", // তৃতীয় - মাসিক পরীক্ষা প্রশ্নপত্র (18 dists, 70 questions!)
    "cmxjbe8lr0000zwtopt5r2qbf", // নবম - English 1st Paper - মডেল টেস্ট প্রশ্নপত্র (16 questions)
    "cmwgi1u5j0010mwej0cuzmc10", // দশম - বাংলা ২য় পত্র - মডেল টেস্ট পার্ট-১ (30 questions)
    "cmx0bc9f8000d01vwk2ojd211", // দশম - ভূগোল ও পরিবেশ - মডেল টেস্ট পার্ট-১ (31 questions)
  ]

  let offsetSeconds = 60
  for (const pid of heroExistingPaperIds) {
    const existing = await tenantPrisma.questionPaper.findUnique({
      where: { id: pid },
      select: { id: true, updatedAt: true, title: true },
    })
    if (existing) {
      backup.touchedPapersOriginalUpdatedAt.push({
        id: existing.id,
        updatedAt: existing.updatedAt.toISOString(),
      })
      const newTime = new Date(Date.now() - offsetSeconds * 1000)
      offsetSeconds += 60
      await tenantPrisma.$executeRawUnsafe(
        `UPDATE "question_paper" SET "updatedAt" = $1::timestamptz WHERE "id" = $2`,
        newTime.toISOString(),
        existing.id,
      )
    }
  }

  // Add 5 clean audit history items so Dashboard Recent Activity Timeline looks spotless
  const historySpecs = [
    { paperId: "cmxh7q4ci000x7ctomqxky9mi", action: "QUESTION_ADDED", actorType: "AI" },
    { paperId: backup.createdPaperIds[0] || "cmxh7q4ci000x7ctomqxky9mi", action: "PUBLISHED", actorType: "USER" },
    { paperId: "cmvf99znm00dgiosxh7lb66s7", action: "SETTINGS_UPDATED", actorType: "USER" },
    { paperId: "cmxjbe8lr0000zwtopt5r2qbf", action: "CREATED", actorType: "AI" },
    { paperId: "cmwgi1u5j0010mwej0cuzmc10", action: "PUBLISHED", actorType: "USER" },
  ]
  for (let i = 0; i < historySpecs.length; i++) {
    const hSpec = historySpecs[i]!
    const h = await tenantPrisma.questionPaperHistory.create({
      data: {
        questionPaperId: hSpec.paperId,
        action: hSpec.action,
        actorType: hSpec.actorType,
        actorId: ownerMember?.userId ?? null,
        createdAt: new Date(Date.now() - i * 180_000),
      },
    })
    backup.createdHistoryIds.push(h.id)
  }

  // ── 5. Create Rich 28-Student OMR Verification Session (/omr-verifier) ──
  const defaultAnswerKey: Record<string, string> = {}
  for (let q = 1; q <= 30; q++) {
    defaultAnswerKey[String(q)] = BENGALI_OPTIONS[(q * 3 + 1) % 4]!
  }
  const omrAnswerKeyBundle = {
    default: defaultAnswerKey,
    sets: {
      "ক": defaultAnswerKey,
      "খ": Object.fromEntries(
        Object.entries(defaultAnswerKey).map(([k, v]) => [
          k,
          BENGALI_OPTIONS[(BENGALI_OPTIONS.indexOf(v as any) + 1) % 4]!,
        ]),
      ),
      "গ": Object.fromEntries(
        Object.entries(defaultAnswerKey).map(([k, v]) => [
          k,
          BENGALI_OPTIONS[(BENGALI_OPTIONS.indexOf(v as any) + 2) % 4]!,
        ]),
      ),
      "ঘ": Object.fromEntries(
        Object.entries(defaultAnswerKey).map(([k, v]) => [
          k,
          BENGALI_OPTIONS[(BENGALI_OPTIONS.indexOf(v as any) + 3) % 4]!,
        ]),
      ),
    },
  }

  const omrSession = await tenantPrisma.omrVerificationSession.create({
    data: {
      title: "দশম শ্রেণি — পদার্থবিজ্ঞান মডেল টেস্ট ২০২৬ (OMR মূল্যায়ন)",
      sourceType: "CUSTOM",
      columns: 3,
      totalQuestions: 30,
      hasRollNumber: true,
      hasSetCode: true,
      answerKey: omrAnswerKeyBundle,
      marksPerCorrect: 1,
      negativeMarking: true,
      negativeMarkPerWrong: 0.25,
      passMarks: 12,
      createdBy: ownerMember?.userId ?? null,
    },
  })
  backup.createdOmrSessionIds.push(omrSession.id)

  const baseDetectedData = (realScanWithImage?.detectedData as any) || {}

  // Create 26 VERIFIED scans
  for (let idx = 0; idx < STUDENT_ROSTER.length; idx++) {
    const st = STUDENT_ROSTER[idx]!
    const activeSetMap = (omrAnswerKeyBundle.sets as any)[st.set] || defaultAnswerKey
    const unanswered = Math.max(0, 30 - st.correct - st.wrong)
    const score = Math.round((st.correct * 1 - st.wrong * 0.25) * 100) / 100

    const questions = Array.from({ length: 30 }, (_, qIdx) => {
      const qNum = qIdx + 1
      const expected = activeSetMap[String(qNum)] || "ক"
      if (qIdx < st.correct) {
        const expIdx = BENGALI_OPTIONS.indexOf(expected)
        const scores = [0.01, 0.01, 0.01, 0.01]
        scores[expIdx >= 0 ? expIdx : 0] = 0.91
        return {
          questionNumber: qNum,
          selectedOption: expected,
          bestGuess: expected,
          expectedOption: expected,
          status: "SELECTED",
          outcome: "CORRECT",
          confidence: 0.96,
          scores,
        }
      } else if (qIdx < st.correct + st.wrong) {
        const expIdx = BENGALI_OPTIONS.indexOf(expected)
        const wrongOpt = BENGALI_OPTIONS[(expIdx + 1) % 4]!
        const scores = [0.02, 0.02, 0.02, 0.02]
        scores[(expIdx + 1) % 4] = 0.86
        return {
          questionNumber: qNum,
          selectedOption: wrongOpt,
          bestGuess: wrongOpt,
          expectedOption: expected,
          status: "SELECTED",
          outcome: "WRONG",
          confidence: 0.92,
          scores,
        }
      } else {
        return {
          questionNumber: qNum,
          selectedOption: null,
          bestGuess: null,
          expectedOption: expected,
          status: "BLANK",
          outcome: "UNANSWERED",
          confidence: 0.98,
          scores: [0.01, 0.01, 0.01, 0.01],
        }
      }
    })

    await tenantPrisma.omrScanRecord.create({
      data: {
        sessionId: omrSession.id,
        sourceFilename: `omr_roll_${st.roll}_set_${idx + 1}.jpg`,
        pageNumber: 1,
        status: "VERIFIED",
        studentRoll: st.roll,
        studentName: st.name,
        setCode: st.set,
        score,
        correctCount: st.correct,
        wrongCount: st.wrong,
        unansweredCount: unanswered,
        multiMarkedCount: 0,
        ambiguousCount: 0,
        averageConfidence: 0.95,
        reviewReasons: [],
        previewImage: idx < 4 ? (realScanWithImage?.previewImage ?? null) : null,
        detectedData: {
          ...baseDetectedData,
          questions,
        },
        verifiedBy: ownerMember?.userId ?? null,
        verifiedAt: new Date(),
      },
    })
  }

  // Create 2 NEEDS_REVIEW scans with real previewImage so review queue looks awesome
  const reviewCandidates = [
    {
      name: "আদনান সামি তন্ময়",
      roll: "102427",
      set: "ক",
      reason: "AMBIGUOUS_ANSWERS",
      ambiguousQ: 7,
    },
    {
      name: "রাইসা তাবাসসুম",
      roll: "102428",
      set: "খ",
      reason: "MULTI_MARKED_ANSWERS",
      ambiguousQ: 12,
    },
  ]

  for (let rIdx = 0; rIdx < reviewCandidates.length; rIdx++) {
    const rc = reviewCandidates[rIdx]!
    const activeSetMap = (omrAnswerKeyBundle.sets as any)[rc.set] || defaultAnswerKey
    const questions = Array.from({ length: 30 }, (_, qIdx) => {
      const qNum = qIdx + 1
      const expected = activeSetMap[String(qNum)] || "ক"
      if (qNum === rc.ambiguousQ) {
        const isMulti = rc.reason === "MULTI_MARKED_ANSWERS"
        return {
          questionNumber: qNum,
          selectedOption: null,
          markedOptions: isMulti ? ["ক", "গ"] : ["খ"],
          bestGuess: "খ",
          expectedOption: expected,
          status: isMulti ? "MULTI_MARK" : "AMBIGUOUS",
          outcome: isMulti ? "MULTI_MARK" : "AMBIGUOUS",
          confidence: 0.42,
          scores: isMulti ? [0.78, 0.03, 0.74, 0.02] : [0.05, 0.41, 0.08, 0.02],
        }
      }
      const isCorrect = qIdx < 21
      const chosen = isCorrect
        ? expected
        : BENGALI_OPTIONS[(BENGALI_OPTIONS.indexOf(expected) + 1) % 4]!
      return {
        questionNumber: qNum,
        selectedOption: chosen,
        bestGuess: chosen,
        expectedOption: expected,
        status: "SELECTED",
        outcome: isCorrect ? "CORRECT" : "WRONG",
        confidence: 0.94,
        scores: [0.88, 0.02, 0.01, 0.01],
      }
    })

    await tenantPrisma.omrScanRecord.create({
      data: {
        sessionId: omrSession.id,
        sourceFilename: `omr_camera_scan_${rc.roll}.jpg`,
        pageNumber: 1,
        status: "NEEDS_REVIEW",
        studentRoll: rc.roll,
        studentName: rc.name,
        setCode: rc.set,
        score: 19.0,
        correctCount: 21,
        wrongCount: 8,
        unansweredCount: 0,
        multiMarkedCount: rc.reason === "MULTI_MARKED_ANSWERS" ? 1 : 0,
        ambiguousCount: rc.reason === "AMBIGUOUS_ANSWERS" ? 1 : 0,
        averageConfidence: 0.89,
        reviewReasons: [rc.reason],
        previewImage: realScanWithImage?.previewImage ?? null,
        detectedData: {
          ...baseDetectedData,
          questions,
        },
      },
    })
  }

  // ── 6. Create Thriving LIVE Online Exam (/online-exam + /exam/basic/PHY2026X) ──
  // Pick 25 clean MCQs with 4 options for the online exam
  let examMcqs = subMcqs.filter((m) => Array.isArray(m.options) && m.options.length >= 4)
  if (examMcqs.length < 20) {
    examMcqs = await mainPrisma.mcq.findMany({
      where: { isActive: true },
      take: 25,
    })
  }
  const selectedExamMcqs = examMcqs.slice(0, 20)

  const liveExam = await tenantPrisma.onlineExam.create({
    data: {
      title: `দশম শ্রেণি — ${chosenSub?.nameBn || "বিজ্ঞান"} অনলাইন মডেল কুইজ ২০২৬`,
      description: "অর্ধ-বার্ষিক পরীক্ষার প্রস্তুতির জন্য ফুলস্ক্রিন অ্যান্টি-চিটিং অনলাইন মূল্যায়ন।",
      examCode: "PHY2026X",
      passcode: "2026",
      classId: class10?.id ?? null,
      className: class10?.nameBn ?? "দশম",
      subjectId: chosenSub?.id ?? null,
      startTime: new Date(Date.now() - 3600_000),
      endTime: new Date(Date.now() + 7 * 24 * 3600_000),
      durationMinutes: 25,
      status: "LIVE",
      totalMarks: selectedExamMcqs.length,
      passMarks: Math.ceil(selectedExamMcqs.length * 0.4),
      negativeMarking: true,
      negativeMarkPerWrong: 0.25,
      questionDisplayMode: "ONE_BY_ONE",
      enableWatermark: true,
      showLeaderboard: true,
      shuffleQuestions: true,
      shuffleOptions: true,
      maxAttempts: 1,
      requireFullscreen: true,
      maxTabSwitches: 3,
      autoSubmitOnViolation: true,
      disableCopyPaste: true,
      showResultImmediately: true,
      showCorrectAnswers: true,
      createdBy: ownerMember?.userId ?? null,
      publishedAt: new Date(Date.now() - 3600_000),
    },
  })
  backup.createdOnlineExamIds.push(liveExam.id)

  const createdExamQuestions = []
  for (let i = 0; i < selectedExamMcqs.length; i++) {
    const m = selectedExamMcqs[i]!
    const eq = await tenantPrisma.onlineExamQuestion.create({
      data: {
        examId: liveExam.id,
        sourceMcqId: m.id,
        orderIndex: i,
        marks: 1,
        question: m.question,
        options: m.options,
        statements: m.statements || [],
        isMath: m.isMath ?? false,
        questionUrl: m.questionUrl ?? null,
        correctAnswer: m.answer,
        explanation: m.explanation ?? null,
      },
    })
    createdExamQuestions.push(eq)
  }

  const qOrderIds = createdExamQuestions.map((q) => q.id)

  // Seed 18 SUBMITTED + 3 IN_PROGRESS + 1 AUTO_SUBMITTED (anti-cheat violation) attempts
  for (let idx = 0; idx < 22; idx++) {
    const st = STUDENT_ROSTER[idx]!
    const isLiveInProgress = idx >= 18 && idx <= 20
    const isAutoSubmittedViolation = idx === 21

    const targetCorrect = Math.min(
      createdExamQuestions.length,
      Math.max(8, createdExamQuestions.length - idx + (idx > 10 ? 3 : 0)),
    )
    const targetWrong = Math.max(0, Math.min(createdExamQuestions.length - targetCorrect, (idx % 4) + 1))
    const unanswered = createdExamQuestions.length - targetCorrect - targetWrong
    const score = isLiveInProgress
      ? 0
      : Math.round((targetCorrect * 1 - targetWrong * 0.25) * 100) / 100

    const startedAt = new Date(Date.now() - (25 - idx) * 60_000)
    const expiresAt = new Date(startedAt.getTime() + 25 * 60_000)

    const attempt = await tenantPrisma.examAttempt.create({
      data: {
        examId: liveExam.id,
        studentName: st.name,
        studentIdentifier: st.roll,
        batchName: "প্রভাতী শাখা (বিজ্ঞান)",
        institution: "বেসিক এডুকেশন কেয়ার",
        attemptTokenHash: crypto.randomBytes(32).toString("hex"),
        deviceIdHash: crypto.randomBytes(32).toString("hex"),
        status: isLiveInProgress
          ? "IN_PROGRESS"
          : isAutoSubmittedViolation
            ? "AUTO_SUBMITTED"
            : "SUBMITTED",
        startedAt,
        expiresAt: isLiveInProgress ? new Date(Date.now() + 14 * 60_000) : expiresAt,
        submittedAt: isLiveInProgress ? null : new Date(startedAt.getTime() + 18 * 60_000),
        lastHeartbeatAt: isLiveInProgress ? new Date() : new Date(startedAt.getTime() + 18 * 60_000),
        questionOrder: qOrderIds,
        score,
        correctCount: isLiveInProgress ? 0 : targetCorrect,
        wrongCount: isLiveInProgress ? 0 : targetWrong,
        unansweredCount: isLiveInProgress ? createdExamQuestions.length : unanswered,
        tabSwitchCount: isAutoSubmittedViolation ? 3 : idx % 5 === 0 ? 1 : 0,
        violationCount: isAutoSubmittedViolation ? 3 : idx % 5 === 0 ? 1 : 0,
      },
    })

    if (isAutoSubmittedViolation) {
      await tenantPrisma.examViolationLog.createMany({
        data: [
          { attemptId: attempt.id, type: "TAB_SWITCH" },
          { attemptId: attempt.id, type: "FULLSCREEN_EXIT" },
          { attemptId: attempt.id, type: "TAB_SWITCH" },
        ],
      })
    }
  }

  fs.mkdirSync(path.dirname(BACKUP_PATH), { recursive: true })
  fs.writeFileSync(BACKUP_PATH, JSON.stringify(backup, null, 2), "utf-8")

  console.log("✅ Showcase staging complete!")
  console.log({
    tenant: "basic (বেসিক এডুকেশন কেয়ার)",
    plan: "ক্যাম্পাস প্যাক (ACTIVE)",
    softHiddenJunkPapers: backup.softHiddenPaperIds.length,
    createdPhysicsPaperId: backup.createdPaperIds[0],
    english2ndPaperId: "cmxh7q4ci000x7ctomqxky9mi",
    class3BanglaPaperId: "cmvf99znm00dgiosxh7lb66s7",
    teamMembersAdded: backup.createdMemberIds.length,
    omrSessionId: omrSession.id,
    omrScansSeeded: 28,
    onlineExamId: liveExam.id,
    onlineExamJoinUrl: `/exam/basic/${liveExam.examCode} (passcode: ${liveExam.passcode})`,
    revertCommand: "npx.cmd tsx scripts/stage-video-showcase.ts --revert",
  })

  await tenantPrisma.$disconnect()
}

async function main() {
  const mainPrisma = new MainPrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.MAIN_DATABASE_URL! }),
  })

  try {
    if (process.argv.includes("--revert")) {
      await revertShowcase(mainPrisma)
    } else {
      await applyShowcase(mainPrisma)
    }
  } finally {
    await mainPrisma.$disconnect()
  }
}

main().catch((err) => {
  console.error("Showcase script failed:", err)
  process.exit(1)
})
