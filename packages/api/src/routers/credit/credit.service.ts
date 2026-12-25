import type { PrismaClient } from "@workspace/db/main"
import { notFound } from "../../utils/errors"
import { NotificationDispatcher } from "../../services/notification-dispatcher"
import { OVERAGE_CREDIT_RATES } from "../subscription/quota-enforcer.helper"
import { evaluateSubscriptionValidity, roundCredits } from "../question-paper/services/helpers/credit-charge"
import type {
  CreditPackItem,
  EstimatePaperCostInput,
  ListCreditTransactionsInput,
} from "./credit.schema"

export async function getTenantCreditBalance(db: PrismaClient, tenantId: string) {
  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      creditBalance: true,
      totalCreditsUsed: true,
        subscription: {
          select: {
            status: true,
            currentPeriodStart: true,
            currentPeriodEnd: true,
            trialEndsAt: true,
            plan: {
              select: {
                name: true,
                displayName: true,
                defaultCreditLimit: true,
              },
            },
          },
        },
      },
    })

    if (!tenant) throw notFound("Tenant")

    const validity = evaluateSubscriptionValidity(tenant.subscription)

    return {
      tenantId: tenant.id,
      creditBalance: roundCredits(tenant.creditBalance),
      totalCreditsUsed: roundCredits(tenant.totalCreditsUsed),
      subscriptionStatus: tenant.subscription?.status ?? "INACTIVE",
      hasValidSubscription: validity.isValid,
      creditPolicy: {
        unlimitedValidity: true,
        requiresActiveSubscription: true,
        isEffective: validity.isValid,
        lockReason: validity.reason,
        billingMode: "LIMIT_FIRST_HYBRID" as const,
        overageRates: OVERAGE_CREDIT_RATES,
      },
      planName: tenant.subscription?.plan?.displayName ?? "Free Plan",
      defaultCreditLimit: tenant.subscription?.plan?.defaultCreditLimit ?? 0,
      currentPeriodEnd: tenant.subscription?.currentPeriodEnd ?? null,
    }
}

export async function listTenantCreditTransactions(
  db: PrismaClient,
  tenantId: string,
  input: ListCreditTransactionsInput
) {
  const where: any = { tenantId }
  if (input.type) {
    where.type = input.type
  }

  const page = input.page ?? 1
  const limit = input.limit ?? 20
  const skip = input.cursor ? 1 : (page - 1) * limit

  const [transactions, totalItems] = await Promise.all([
    db.creditTransaction.findMany({
      where,
      take: limit,
      skip,
      cursor: input.cursor ? { id: input.cursor } : undefined,
      orderBy: { createdAt: "desc" },
    }),
    db.creditTransaction.count({ where }),
  ])

  const nextCursor =
    transactions.length === limit ? transactions[transactions.length - 1]?.id : undefined

  return {
    transactions,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    page,
    limit,
    nextCursor,
  }
}

export async function getQuestionTypePricing(db: PrismaClient) {
  return db.questionType.findMany({
    where: { isActive: true },
    select: {
      id: true,
      nameEn: true,
      nameBn: true,
      label: true,
      mark: true,
      creditCost: true,
      position: true,
      descriptionEn: true,
      descriptionBn: true,
    },
    orderBy: { position: "asc" },
  })
}

export async function estimatePaperCost(
  db: PrismaClient,
  input: EstimatePaperCostInput
) {
  const typeIds = input.questionTypeCounts.map((q) => q.questionTypeId)
  const questionTypes = await db.questionType.findMany({
    where: { id: { in: typeIds } },
    select: { id: true, nameEn: true, nameBn: true, creditCost: true },
  })

  const typeMap = new Map(questionTypes.map((qt) => [qt.id, qt]))
  let totalCredits = 0

  const breakdown = input.questionTypeCounts.map((item) => {
    const qt = typeMap.get(item.questionTypeId)
    const costPerUnit = (qt as any)?.creditCost ?? 1
    const subtotal = item.count * costPerUnit
    totalCredits += subtotal

    return {
      questionTypeId: item.questionTypeId,
      nameEn: qt?.nameEn ?? "Unknown",
      nameBn: qt?.nameBn ?? "অজানা",
      count: item.count,
      costPerUnit,
      subtotal,
    }
  })

  return {
    totalCredits,
    breakdown,
  }
}

export async function listCreditPacks(db?: PrismaClient): Promise<CreditPackItem[]> {
  if (db && (db as any).creditPack) {
    try {
      const dbPacks = await (db as any).creditPack.findMany({
        where: { isActive: true },
        orderBy: { position: "asc" },
      })
      if (dbPacks.length > 0) {
        return dbPacks.map((p: any) => ({
          id: p.id,
          name: p.name,
          displayName: p.displayName,
          description: p.description,
          credits: p.credits,
          bonusCredits: p.bonusCredits,
          totalCredits: p.credits + p.bonusCredits,
          priceBDT: p.priceBDT,
          isPopular: p.isPopular,
          badge: p.bonusCredits > 0 ? `+${p.bonusCredits} বোনাস` : undefined,
        }))
      }
    } catch {
      // Fallback to static definitions
    }
  }

  const { DEFAULT_CREDIT_PACKS } = await import("./credit.schema")
  return DEFAULT_CREDIT_PACKS
}

export async function purchaseCreditPack(
  db: PrismaClient,
  tenantId: string,
  input: { packId: string; paymentMethod?: string; paymentReference?: string }
) {
  const packs = await listCreditPacks(db)
  const pack = packs.find((p: CreditPackItem) => p.id === input.packId || p.name === input.packId)
  if (!pack) {
    throw notFound("Credit pack")
  }

  const tenant = await db.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, creditBalance: true },
  })
  if (!tenant) throw notFound("Tenant")

  const totalCreditsToAdd = pack.totalCredits
  const currentBalance = roundCredits(tenant.creditBalance)

  // Never mint credits or mark invoices PAID without verified payment gateway confirmation
  // or explicit admin approval. Create a PENDING invoice awaiting payment verification.
  const now = new Date()
  const invoiceNumber = `INV-CR-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`

  const invoice = await db.invoice.create({
    data: {
      tenantId,
      invoiceNumber,
      amount: pack.priceBDT,
      currency: "BDT",
      status: "PENDING",
      periodStart: now,
      periodEnd: now,
      paidAt: null,
      paymentMethod: input.paymentMethod || "BKASH",
      paymentReference: input.paymentReference || null,
      description: `ক্রেডিট টপ-আপ অনুরোধ: ${pack.displayName} (${totalCreditsToAdd} ক্রেডিট)`,
      lineItems: [
        {
          type: "CREDIT_PACK",
          packId: pack.id,
          packName: pack.name,
          displayName: pack.displayName,
          baseCredits: pack.credits,
          bonusCredits: pack.bonusCredits,
          totalCredits: totalCreditsToAdd,
          priceBDT: pack.priceBDT,
        },
      ],
    },
  })

  void NotificationDispatcher.sendToSuperAdmins(
    {
      title: "নতুন ক্রেডিট টপ-আপ অনুরোধ",
      titleBn: "নতুন ক্রেডিট টপ-আপ অনুরোধ",
      message: `"${tenant.name}" ${pack.displayName} (${totalCreditsToAdd} ক্রেডিট, ৳${pack.priceBDT}) ক্রয়ের অনুরোধ পাঠিয়েছে (ইনভয়েস: ${invoiceNumber})।`,
      messageBn: `"${tenant.name}" ${pack.displayName} (${totalCreditsToAdd} ক্রেডিট, ৳${pack.priceBDT}) ক্রয়ের অনুরোধ পাঠিয়েছে (ইনভয়েস: ${invoiceNumber})।`,
      category: "FEE_PAYMENT",
      priority: "HIGH",
      actionUrl: "/subscriptions",
      metadata: {
        tenantId,
        invoiceId: invoice.id,
        invoiceNumber,
        packId: pack.id,
        totalCredits: totalCreditsToAdd,
        amount: pack.priceBDT,
      },
    },
    db
  ).catch((err) =>
    console.error("[CreditPack] Failed notifying super admins:", err)
  )

  return {
    success: true,
    pendingVerification: true,
    invoiceId: invoice.id,
    invoiceNumber,
    pack,
    requestedCredits: totalCreditsToAdd,
    creditsAdded: 0,
    newBalance: currentBalance,
    transactionId: null,
  }
}
