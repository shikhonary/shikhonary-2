export interface SubscriptionBrandingCandidate {
  status?: string | null
  plan?: {
    name?: string | null
    features?: unknown
  } | null
}

/**
 * Checks whether a tenant's subscription permits hiding the Shikhonary footer branding
 * (white-label mode, enabled on the Campus plan).
 */
export function canTenantRemoveFooterBranding(
  subscription: SubscriptionBrandingCandidate | null | undefined,
): boolean {
  if (!subscription) return false

  const status = String(subscription.status ?? "").toUpperCase()
  if (status !== "ACTIVE" && status !== "TRIALING") {
    return false
  }

  const plan = subscription.plan
  if (!plan) return false

  const qbFeatures = (plan.features as Record<string, any> | null | undefined)?.questionPaperBuilder
  if (typeof qbFeatures?.canRemoveFooterBranding === "boolean") {
    return qbFeatures.canRemoveFooterBranding
  }

  return String(plan.name ?? "").toLowerCase() === "campus"
}
