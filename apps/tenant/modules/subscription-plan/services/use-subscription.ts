"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { authClient } from "@workspace/auth/client"

function isActivelySigningOut(): boolean {
  if (typeof window === "undefined") return false
  const raw = sessionStorage.getItem("shikhonary_signing_out")
  if (!raw) return false
  const ts = Number(raw)
  if (!Number.isFinite(ts) || Date.now() - ts > 5000) {
    sessionStorage.removeItem("shikhonary_signing_out")
    return false
  }
  return true
}

export function useMySubscription() {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function useAvailableSubscriptionPlans() {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.subscription.listAvailablePlans.queryOptions(),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function useSubscriptionInvoices() {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.subscription.getMyInvoices.queryOptions(),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function useChangeSubscriptionPlan() {
  const queryClient = useQueryClient()

  return useMutation(
    trpc.subscription.requestPlanChange.mutationOptions({
      onSuccess: (data: any) => {
        if (data?.pendingApproval) {
          toast.success(
            `প্ল্যান পরিবর্তনের অনুরোধ জমা হয়েছে (ইনভয়েস: ${data.invoiceNumber})। পেমেন্ট যাচাই শেষে প্ল্যান ও ক্রেডিট সক্রিয় হবে।`
          )
        } else {
          toast.success("সাবস্ক্রিপশন প্ল্যান সফলভাবে হালনাগাদ করা হয়েছে")
        }
        queryClient.invalidateQueries({
          queryKey: trpc.subscription.getMySubscription.queryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: trpc.subscription.getMyInvoices.queryKey(),
        })
      },
      onError: (err: any) => {
        toast.error(err.message || "প্ল্যান পরিবর্তনে ত্রুটি হয়েছে")
      },
    })
  )
}

export function useCreditBalance() {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.credit.getBalance.queryOptions(),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function useCreditTransactions(limit: number = 10) {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.credit.getTransactions.queryOptions({ limit }),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function useCreditPacks() {
  const { data: session } = authClient.useSession()
  const isSigningOut = isActivelySigningOut()

  return useQuery({
    ...trpc.credit.listPacks.queryOptions(),
    enabled: Boolean(session?.user?.id) && !isSigningOut,
  })
}

export function usePurchaseCreditPack() {
  const queryClient = useQueryClient()

  return useMutation(
    trpc.credit.purchasePack.mutationOptions({
      onSuccess: (data: any) => {
        if (data?.pendingVerification) {
          toast.success(
            `ক্রেডিট টপ-আপ অনুরোধ গৃহীত হয়েছে (ইনভয়েস: ${data.invoiceNumber})। পেমেন্ট যাচাই সম্পন্ন হলে ${data.requestedCredits || ""} ক্রেডিট স্বয়ংক্রিয়ভাবে যোগ হবে।`
          )
        } else {
          toast.success(
            `অভিনন্দন! আপনার ওয়ালেটে ${data?.creditsAdded || ""} ক্রেডিট সফলভাবে যোগ হয়েছে`
          )
        }
        queryClient.invalidateQueries({
          queryKey: trpc.credit.getBalance.queryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: trpc.subscription.getMySubscription.queryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: trpc.subscription.getMyInvoices.queryKey(),
        })
        queryClient.invalidateQueries({
          queryKey: trpc.credit.getTransactions.queryKey(),
        })
      },
      onError: (err: any) => {
        toast.error(err.message || "ক্রেডিট টপ-আপ ব্যর্থ হয়েছে")
      },
    })
  )
}

export function useQuestionTypePricing() {
  return useQuery(trpc.credit.getPricing.queryOptions())
}

export function useEstimatePaperCost() {
  return useMutation(trpc.credit.estimateCost.mutationOptions())
}
