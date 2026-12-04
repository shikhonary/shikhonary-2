import { redirect } from "next/navigation";
import { getTenantOnboardingUrl } from "@/lib/constants";

export default async function ReferralRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(getTenantOnboardingUrl({ ref: code }));
}
