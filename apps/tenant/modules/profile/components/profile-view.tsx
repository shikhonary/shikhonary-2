"use client"

import React, { useEffect, useRef, useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { trpc } from "@/trpc/client"
import { useInstitutionLogoUpload } from "@/lib/uploadthing"
import { toast } from "@workspace/ui/components/sonner"
import { DesktopProfileView } from "./desktop-profile-view"
import { MobileProfileView } from "./mobile-profile-view"
import type {
  ProfileTab,
  ProfileFormValues,
  LocationOption,
} from "./profile-types"

const INITIAL_VALUES: ProfileFormValues = {
  name: "",
  nameBn: "",
  description: "",
  establishedYear: "",
  email: "",
  phone: "",
  website: "",
  divisionId: "",
  divisionName: "",
  districtId: "",
  districtName: "",
  upazilaId: "",
  upazilaName: "",
  unionId: "",
  unionName: "",
  principalName: "",
  principalSignature: "",
  vicePrincipalName: "",
  vicePrincipalSignature: "",
  logo: "",
}

export function ProfileView() {
  const queryClient = useQueryClient()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<ProfileTab>("basic")
  const [values, setValues] = useState<ProfileFormValues>(INITIAL_VALUES)
  const [logoUploadProgress, setLogoUploadProgress] = useState(0)
  const [isLogoDragging, setIsLogoDragging] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const { data: tenant, isLoading, isError } = useQuery(
    trpc.tenant.current.queryOptions()
  )

  const { data: divisions = [] } = useQuery(
    trpc.location.divisions.queryOptions()
  )
  const { data: districts = [] } = useQuery(
    trpc.location.districts.queryOptions(
      { divisionId: values.divisionId },
      { enabled: !!values.divisionId }
    )
  )
  const { data: upazilas = [] } = useQuery(
    trpc.location.upazilas.queryOptions(
      { districtId: values.districtId },
      { enabled: !!values.districtId }
    )
  )
  const { data: unions = [] } = useQuery(
    trpc.location.unions.queryOptions(
      { upazilaId: values.upazilaId },
      { enabled: !!values.upazilaId }
    )
  )

  useEffect(() => {
    if (!tenant) return
    setValues({
      name: tenant.name || "",
      nameBn: tenant.nameBn || "",
      description: tenant.description || "",
      establishedYear: (tenant as any).establishedYear
        ? String((tenant as any).establishedYear)
        : "",
      email: tenant.email || "",
      phone: tenant.phone || "",
      website: tenant.website || "",
      divisionId: tenant.divisionId || "",
      divisionName: tenant.divisionName || "",
      districtId: tenant.districtId || "",
      districtName: tenant.districtName || "",
      upazilaId: tenant.upazilaId || "",
      upazilaName: tenant.upazilaName || "",
      unionId: tenant.unionId || "",
      unionName: tenant.unionName || "",
      principalName: (tenant as any).principalName || "",
      principalSignature: (tenant as any).principalSignature || "",
      vicePrincipalName: (tenant as any).vicePrincipalName || "",
      vicePrincipalSignature: (tenant as any).vicePrincipalSignature || "",
      logo: tenant.logo || "",
    })
  }, [tenant])

  const handleFieldChange = <K extends keyof ProfileFormValues>(
    field: K,
    value: ProfileFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  const handleDivisionChange = (val: string) => {
    const selected = (divisions as LocationOption[]).find((d) => d.id === val)
    setValues((prev) => ({
      ...prev,
      divisionId: val,
      divisionName: selected ? selected.name : "",
      districtId: "",
      districtName: "",
      upazilaId: "",
      upazilaName: "",
      unionId: "",
      unionName: "",
    }))
  }

  const handleDistrictChange = (val: string) => {
    const selected = (districts as LocationOption[]).find((d) => d.id === val)
    setValues((prev) => ({
      ...prev,
      districtId: val,
      districtName: selected ? selected.name : "",
      upazilaId: "",
      upazilaName: "",
      unionId: "",
      unionName: "",
    }))
  }

  const handleUpazilaChange = (val: string) => {
    const selected = (upazilas as LocationOption[]).find((u) => u.id === val)
    setValues((prev) => ({
      ...prev,
      upazilaId: val,
      upazilaName: selected ? selected.name : "",
      unionId: "",
      unionName: "",
    }))
  }

  const handleUnionChange = (val: string) => {
    const selected = (unions as LocationOption[]).find((u) => u.id === val)
    setValues((prev) => ({
      ...prev,
      unionId: val,
      unionName: selected ? selected.name : "",
    }))
  }

  const updateMutation = useMutation({
    ...trpc.tenant.updateCurrent.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.tenant.pathFilter())
      toast.success("প্রতিষ্ঠানের প্রোফাইল সফলভাবে আপডেট করা হয়েছে।")
      router.refresh()
    },
    onError: (err: any) => {
      toast.error(err.message || "প্রোফাইল আপডেট করতে ব্যর্থ হয়েছে।")
    },
  })

  const logoPersistMutation = useMutation({
    ...trpc.tenant.updateCurrent.mutationOptions(),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries(trpc.tenant.pathFilter())
      router.refresh()
      toast.success(
        variables.logo
          ? "প্রতিষ্ঠানের লোগো আপলোড ও সংরক্ষণ করা হয়েছে!"
          : "প্রতিষ্ঠানের লোগো ডিলিট করা হয়েছে।"
      )
    },
    onError: (err: any) => {
      toast.error(
        err.message ||
          "লোগো সংরক্ষণ করতে ব্যর্থ হয়েছে। নিচের সংরক্ষণ বোতামে ক্লিক করে আবার চেষ্টা করুন।"
      )
    },
  })

  const { startUpload: startLogoUpload, isUploading: isUploadingLogo } =
    useInstitutionLogoUpload({
      onUploadProgress: (progress) => setLogoUploadProgress(progress),
      onClientUploadComplete: (res) => {
        setLogoUploadProgress(0)
        const uploaded = res?.[0]
        const uploadedUrl =
          uploaded?.ufsUrl || uploaded?.url || uploaded?.serverData?.url
        if (uploadedUrl) {
          handleFieldChange("logo", uploadedUrl)
          const resolvedName = values.name.trim() || tenant?.name?.trim()
          if (resolvedName) {
            logoPersistMutation.mutate({
              name: resolvedName,
              logo: uploadedUrl,
            })
          } else {
            toast.success("লোগো আপলোড হয়েছে! পরিবর্তনের পর সংরক্ষণ করুন।")
          }
        }
      },
      onUploadError: (error) => {
        setLogoUploadProgress(0)
        toast.error(`লোগো আপলোড ব্যর্থ হয়েছে: ${error.message}`)
      },
    })

  const optimizeLogoFile = async (file: File): Promise<File> => {
    const isRaster =
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      file.type === "image/webp"
    if (!isRaster || file.size <= 150 * 1024 || typeof window === "undefined") {
      return file
    }

    try {
      const objectUrl = URL.createObjectURL(file)
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image()
          el.onload = () => resolve(el)
          el.onerror = reject
          el.src = objectUrl
        })

        const maxDim = 512
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        if (scale >= 1 && file.size <= 350 * 1024) return file

        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (!ctx) return file
        ctx.drawImage(img, 0, 0, width, height)

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", 0.9)
        )
        if (!blob || blob.size >= file.size) return file

        const baseName = file.name.replace(/\.[^.]+$/, "") || "logo"
        return new File([blob], `${baseName}.webp`, { type: "image/webp" })
      } finally {
        URL.revokeObjectURL(objectUrl)
      }
    } catch {
      return file
    }
  }

  const handleLogoFiles = async (files: FileList | File[] | null) => {
    if (
      !files ||
      files.length === 0 ||
      isUploadingLogo ||
      updateMutation.isPending
    ) {
      return
    }
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error(
        "অনুগ্রহ করে একটি বৈধ ছবি ফাইল (PNG, JPG, SVG, WebP) নির্বাচন করুন।"
      )
      return
    }
    const preparedFile = await optimizeLogoFile(file)
    await startLogoUpload([preparedFile])
  }

  const handleClearLogo = () => {
    handleFieldChange("logo", "")
    const resolvedName = values.name.trim() || tenant?.name?.trim()
    if (resolvedName) {
      logoPersistMutation.mutate({ name: resolvedName, logo: null })
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!values.name.trim()) {
      toast.error("প্রতিষ্ঠানের ইংরেজি নামটি আবশ্যক।")
      return
    }

    const estYearNum = values.establishedYear.trim()
      ? parseInt(values.establishedYear.trim(), 10)
      : null

    updateMutation.mutate({
      name: values.name.trim(),
      nameBn: values.nameBn.trim() || null,
      description: values.description.trim() || null,
      logo: values.logo.trim() || null,
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
      website: values.website.trim() || null,
      establishedYear: Number.isInteger(estYearNum) ? estYearNum : null,
      divisionId: values.divisionId || null,
      divisionName: values.divisionName.trim() || null,
      districtId: values.districtId || null,
      districtName: values.districtName.trim() || null,
      upazilaId: values.upazilaId || null,
      upazilaName: values.upazilaName.trim() || null,
      unionId: values.unionId || null,
      unionName: values.unionName.trim() || null,
      principalName: values.principalName.trim() || null,
      principalSignature: values.principalSignature.trim() || null,
      vicePrincipalName: values.vicePrincipalName.trim() || null,
      vicePrincipalSignature: values.vicePrincipalSignature.trim() || null,
    })
  }

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto animate-pulse">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-muted" />
            <div className="space-y-2">
              <div className="h-6 w-48 bg-muted rounded" />
              <div className="h-3 w-64 bg-muted/70 rounded" />
            </div>
          </div>
          <div className="h-10 w-28 bg-muted rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-3 h-64 rounded-2xl bg-card border border-border/70" />
          <div className="md:col-span-9 h-96 rounded-2xl bg-card border border-border/70" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-card p-8 text-center space-y-2 max-w-xl mx-auto">
        <h3 className="text-base font-bold text-destructive">ত্রুটি ঘটেছে</h3>
        <p className="text-xs text-muted-foreground">
          প্রতিষ্ঠানের প্রোফাইল তথ্য লোড করতে ব্যর্থ হয়েছে। অনুগ্রহ করে পেজটি
          রিফ্রেশ করুন।
        </p>
      </div>
    )
  }

  const sharedProps = {
    activeTab,
    onTabChange: setActiveTab,
    values,
    onFieldChange: handleFieldChange,
    divisions: divisions as LocationOption[],
    districts: districts as LocationOption[],
    upazilas: upazilas as LocationOption[],
    unions: unions as LocationOption[],
    onDivisionChange: handleDivisionChange,
    onDistrictChange: handleDistrictChange,
    onUpazilaChange: handleUpazilaChange,
    onUnionChange: handleUnionChange,
    isSaving: updateMutation.isPending || logoPersistMutation.isPending,
    isUploadingLogo,
    logoUploadProgress,
    isLogoDragging,
    onLogoDraggingChange: setIsLogoDragging,
    logoInputRef,
    onLogoFiles: handleLogoFiles,
    onClearLogo: handleClearLogo,
    onSubmit: handleSubmit,
  }

  return (
    <>
      {/* ── Desktop View (Hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <DesktopProfileView {...sharedProps} />
      </div>

      {/* ── Mobile View (Hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileProfileView {...sharedProps} />
      </div>
    </>
  )
}
