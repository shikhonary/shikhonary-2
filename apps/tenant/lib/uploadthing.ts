import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

const helpers = generateReactHelpers<OurFileRouter>();

export interface UploadedLogoFile {
  url: string;
  ufsUrl?: string;
  name: string;
  serverData?: {
    url?: string;
  };
}

export function useInstitutionLogoUpload(opts?: {
  onUploadProgress?: (progress: number) => void;
  onClientUploadComplete?: (res: UploadedLogoFile[]) => void;
  onUploadError?: (error: Error) => void;
}): {
  startUpload: (files: File[]) => Promise<UploadedLogoFile[] | undefined>;
  isUploading: boolean;
} {
  return helpers.useUploadThing("institutionLogo", opts);
}
