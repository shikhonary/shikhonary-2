import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@workspace/auth/server";
import { db, TenantRole } from "@workspace/db/main";
import { parseTenantHost } from "@workspace/utils";
import { DashboardLayout } from "@/modules/layout/ui/layout/dashboard-layout";
import { TenantProvider } from "@/modules/layout/ui/components/tenant-provider";

interface RootLayoutProps {
  children: React.ReactNode;
}

/**
 * Root layout — Server Component auth gate for the tenant app.
 *
 * Authorization steps:
 *  1. Resolve Better Auth session from request cookies.
 *  2. Redirect unauthenticated users to /auth/sign-in.
 *  3. Resolve target tenant from Host header (subdomain, slug, or custom domain).
 *  4. Verify membership or owner/admin relationship (with auto-heal for creators and Super Admins).
 *  5. Check active/suspended lifecycle status (redirect to /suspended if blocked).
 *  6. Only genuine new users with zero tenant relations are sent to /onboarding.
 *  7. Pass tenant context to child components via TenantProvider.
 */
const Layout = async ({ children }: RootLayoutProps) => {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });

  if (!session) {
    redirect("/auth/sign-in");
  }

  // Resolve the tenant from the Host header so that visiting
  // basic.bec-admin.cloud or school.shikhonary.com always shows that school's data.
  // Supports reverse proxies (x-forwarded-host) in production.
  const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host");
  const platformDomain =
    process.env["NEXT_PUBLIC_TENANT_URL"] ||
    process.env["NEXT_PUBLIC_APP_URL"] ||
    process.env["BETTER_AUTH_URL"];
  const { slug, customDomain } = parseTenantHost(host, platformDomain);

  const tenantSelect = {
    id: true,
    name: true,
    nameBn: true,
    slug: true,
    logo: true,
    isActive: true,
    isSuspended: true,
    suspendReason: true,
    principalName: true,
    phone: true,
    email: true,
    createdById: true,
    divisionId: true,
    districtId: true,
    upazilaId: true,
    unionId: true,
    division: { select: { name: true, nameBn: true } },
    district: { select: { name: true, nameBn: true } },
    upazila: { select: { name: true, nameBn: true } },
    union: { select: { name: true, nameBn: true } },
  };

  // Check if current user is a platform SUPER_ADMIN
  const userWithRoles = await db.user.findUnique({
    where: { id: session.user.id },
    select: { roles: { select: { name: true } } },
  });
  const isSuperAdmin = Boolean(
    userWithRoles?.roles.some((r) => {
      const upper = r.name?.toUpperCase();
      return upper === "SUPER_ADMIN" || upper === "SUPERADMIN";
    })
  );

  let targetTenant: any = null;
  if (slug || customDomain) {
    targetTenant = await db.tenant.findFirst({
      where: {
        OR: [
          ...(slug ? [{ slug }, { subdomain: slug }] : []),
          ...(customDomain ? [{ customDomain }] : []),
        ],
      },
      select: tenantSelect,
    });
  }

  type ResolvedMembership = {
    id: string;
    role: string;
    joinedAt: Date;
    isActive: boolean;
    tenant: typeof targetTenant;
  };

  let resolved: ResolvedMembership | null = null;

  // 1. If target tenant was identified by host, verify user membership or owner status
  if (targetTenant) {
    const existingMember = await db.tenantMember.findFirst({
      where: {
        userId: session.user.id,
        tenantId: targetTenant.id,
      },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        isActive: true,
      },
    });

    if (existingMember) {
      resolved = {
        ...existingMember,
        tenant: targetTenant,
      };
    } else {
      // User is visiting a valid tenant domain but doesn't have a TenantMember row yet.
      // Check if user is the tenant owner/creator, an approved applicant, or platform superadmin
      const isCreator = targetTenant.createdById === session.user.id;
      let hasApprovedApp = false;
      if (!isCreator && !isSuperAdmin) {
        const app = await db.onboardingApplication.findFirst({
          where: {
            userId: session.user.id,
            status: "APPROVED",
          },
          select: { id: true },
        });
        hasApprovedApp = Boolean(app);
      }

      if (isCreator || isSuperAdmin || hasApprovedApp) {
        // Auto-heal / bridge: upsert active OWNER membership
        const createdMember = await db.tenantMember.upsert({
          where: {
            userId_tenantId: {
              userId: session.user.id,
              tenantId: targetTenant.id,
            },
          },
          create: {
            userId: session.user.id,
            tenantId: targetTenant.id,
            role: TenantRole.OWNER,
            isActive: true,
          },
          update: {
            isActive: true,
          },
          select: {
            id: true,
            role: true,
            joinedAt: true,
            isActive: true,
          },
        });

        resolved = {
          ...createdMember,
          tenant: targetTenant,
        };
      }
    }
  }

  // 2. Fallback: If no target tenant matched by host (e.g. visiting bare platform domain/port),
  // check if user has an existing membership in ANY tenant
  if (!resolved) {
    const fallbackMember = await db.tenantMember.findFirst({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        joinedAt: "asc",
      },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        isActive: true,
        tenant: { select: tenantSelect },
      },
    });

    if (fallbackMember) {
      resolved = fallbackMember;
    } else {
      // Check if user created ANY tenant (Owner)
      const ownedTenant = await db.tenant.findFirst({
        where: {
          createdById: session.user.id,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: tenantSelect,
      });

      if (ownedTenant) {
        const createdMember = await db.tenantMember.upsert({
          where: {
            userId_tenantId: {
              userId: session.user.id,
              tenantId: ownedTenant.id,
            },
          },
          create: {
            userId: session.user.id,
            tenantId: ownedTenant.id,
            role: TenantRole.OWNER,
            isActive: true,
          },
          update: {
            isActive: true,
          },
          select: {
            id: true,
            role: true,
            joinedAt: true,
            isActive: true,
          },
        });

        resolved = {
          ...createdMember,
          tenant: ownedTenant,
        };
      } else if (isSuperAdmin) {
        // Platform Super Admin proxying access
        const firstActiveTenant = await db.tenant.findFirst({
          where: { isActive: true },
          select: tenantSelect,
        });
        if (firstActiveTenant) {
          resolved = {
            id: "super-admin-root",
            role: TenantRole.OWNER,
            joinedAt: new Date(),
            isActive: true,
            tenant: firstActiveTenant,
          };
        }
      }
    }
  }

  // 3. ONLY redirect to onboarding if user truly has NO active tenant connection
  if (!resolved) {
    redirect("/onboarding");
  }

  const { tenant } = resolved;

  // Membership deactivated
  if (!resolved.isActive) {
    redirect("/suspended?reason=membership_inactive");
  }

  // Tenant inactive → redirect to suspended page
  if (!tenant.isActive) {
    redirect("/suspended?reason=inactive");
  }

  // Tenant suspended → redirect to suspended page with reason
  if (tenant.isSuspended) {
    const params = new URLSearchParams({ reason: "suspended" });
    if (tenant.suspendReason) params.set("detail", tenant.suspendReason);
    redirect(`/suspended?${params.toString()}`);
  }

  return (
    <TenantProvider
      tenant={{
        id: tenant.id,
        name: tenant.name,
        nameBn: tenant.nameBn,
        slug: tenant.slug,
        logo: tenant.logo,
        divisionId: tenant.divisionId,
        districtId: tenant.districtId,
        upazilaId: tenant.upazilaId,
        unionId: tenant.unionId,
        upazilaName: tenant.upazila?.name,
        districtName: tenant.district?.name,
        divisionName: tenant.division?.name,
        unionName: tenant.union?.name,
        divisionNameBn: tenant.division?.nameBn,
        districtNameBn: tenant.district?.nameBn,
        upazilaNameBn: tenant.upazila?.nameBn,
        unionNameBn: tenant.union?.nameBn,
        principalName: tenant.principalName,
        phone: tenant.phone,
        email: tenant.email,
      }}
      membership={{
        id: resolved.id,
        role: resolved.role,
        joinedAt: resolved.joinedAt,
      }}
      user={{
        id: session.user.id,
        name: session.user.name ?? null,
        email: session.user.email ?? null,
        image: session.user.image ?? null,
      }}
    >
      <DashboardLayout>{children}</DashboardLayout>
    </TenantProvider>
  );
};

export default Layout;
