const VISITOR_TOKEN_KEY = "shikhonary_home_visitor_token"
const GUEST_PROFILE_KEY = "shikhonary_home_guest_profile"

export interface GuestProfile {
  name: string
  phone: string
  institution?: string
}

export function getOrCreateVisitorToken(): string {
  if (typeof window === "undefined") return ""
  try {
    const existing = localStorage.getItem(VISITOR_TOKEN_KEY)
    if (existing && existing.length >= 12) {
      return existing
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `home_${crypto.randomUUID()}`
        : `home_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`
    localStorage.setItem(VISITOR_TOKEN_KEY, generated)
    return generated
  } catch {
    return `home_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`
  }
}

export function getSavedGuestProfile(): GuestProfile {
  if (typeof window === "undefined") return { name: "", phone: "" }
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_KEY)
    if (!raw) return { name: "", phone: "" }
    const parsed = JSON.parse(raw)
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      institution: typeof parsed.institution === "string" ? parsed.institution : "",
    }
  } catch {
    return { name: "", phone: "" }
  }
}

export function saveGuestProfile(profile: GuestProfile): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore storage errors
  }
}
