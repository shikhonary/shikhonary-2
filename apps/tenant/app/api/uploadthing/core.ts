import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@workspace/auth/server";
import { createTenantCaller, createTRPCContext } from "@workspace/api";

const f = createUploadthing();

export const ourFileRouter: FileRouter = {
  institutionLogo: f(
    {
      image: {
        maxFileSize: "4MB",
        maxFileCount: 1,
      },
    },
    { awaitServerData: false }
  )
    .middleware(async ({ req }) => {
      const session = await auth.api.getSession({
        headers: req.headers,
      });

      if (!session || !session.user) {
        throw new UploadThingError("Unauthorized");
      }

      // Enforce active, non-suspended tenant membership before accepting uploads
      try {
        const trpcContext = await createTRPCContext({ headers: req.headers });
        const caller = createTenantCaller(trpcContext);
        const tenant = await caller.tenant.current();
        return {
          userId: session.user.id,
          tenantId: tenant.id,
        };
      } catch {
        throw new UploadThingError("Forbidden: Active tenant membership required.");
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return {
        uploadedBy: metadata.userId,
        tenantId: metadata.tenantId,
        url: file.ufsUrl || file.url,
        name: file.name,
      };
    }),
};

export type OurFileRouter = typeof ourFileRouter;
