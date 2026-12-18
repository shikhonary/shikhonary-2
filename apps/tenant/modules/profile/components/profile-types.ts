import type React from "react"

export type ProfileTab = "basic" | "location" | "officials" | "branding"

export interface LocationOption {
  id: string
  name: string
  nameBn?: string | null
}

export interface ProfileFormValues {
  name: string
  nameBn: string
  description: string
  establishedYear: string
  email: string
  phone: string
  website: string
  divisionId: string
  divisionName: string
  districtId: string
  districtName: string
  upazilaId: string
  upazilaName: string
  unionId: string
  unionName: string
  principalName: string
  principalSignature: string
  vicePrincipalName: string
  vicePrincipalSignature: string
  logo: string
}

export interface ProfileSharedViewProps {
  activeTab: ProfileTab
  onTabChange: (tab: ProfileTab) => void
  values: ProfileFormValues
  onFieldChange: <K extends keyof ProfileFormValues>(
    field: K,
    value: ProfileFormValues[K]
  ) => void
  divisions: LocationOption[]
  districts: LocationOption[]
  upazilas: LocationOption[]
  unions: LocationOption[]
  onDivisionChange: (val: string) => void
  onDistrictChange: (val: string) => void
  onUpazilaChange: (val: string) => void
  onUnionChange: (val: string) => void
  isSaving: boolean
  isUploadingLogo: boolean
  logoUploadProgress: number
  isLogoDragging: boolean
  onLogoDraggingChange: (dragging: boolean) => void
  logoInputRef: React.RefObject<HTMLInputElement | null>
  onLogoFiles: (files: FileList | File[] | null) => void
  onClearLogo: () => void
  onSubmit: (e: React.FormEvent) => void
}
