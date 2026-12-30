/**
 * Utility helper functions.
 */

/**
 * Format date into a human readable string.
 */
export function formatDate(
  date: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = new Date(date)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    ...options,
  })
}

/**
 * Capitalize first letter of a string.
 */
export function capitalize(str: string): string {
  if (!str) return ""
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

/**
 * Truncate text with ellipsis if it exceeds maxLength.
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength)}...`
}

const PLATFORM_RESERVED_SUBDOMAINS = new Set([
  "www",
  "app",
  "portal",
  "admin",
  "dashboard",
  "api",
  "auth",
  "tenant",
  "staging",
  "preview",
  "mail",
  "cdn",
])

// Known cloud provider domains that run the platform itself rather than a single tenant
const PLATFORM_HOSTING_DOMAINS = [
  "vercel.app",
  "railway.app",
  "onrender.com",
  "fly.dev",
  "pages.dev",
  "workers.dev",
]

/**
 * Parses a tenant slug or custom domain from an HTTP Host header value.
 *
 * Resolution logic:
 *  1. Localhost subdomains   → "test.localhost[:port]"  → slug = "test"
 *  2. Main-domain subdomains → "test.shikhonary.com"    → slug = "test"
 *  3. Custom domains         → "myinstitution.edu.bd"   → customDomain = "myinstitution.edu.bd"
 *  4. Bare root / platform   → "shikhonary.com", "app.shikhonary.com", "localhost" → both null
 *
 * @param host        Raw value of the HTTP Host header (may include port)
 * @param mainDomain  The root domain of the platform (e.g. "shikhonary.com").
 *                    Callers should derive this from their env vars and pass it in.
 *                    Defaults to "" which means only localhost subdomain detection runs.
 */
export function parseTenantHost(
  host: string | null | undefined,
  mainDomain = "",
): { slug: string | null; customDomain: string | null } {
  if (!host) return { slug: null, customDomain: null }

  // Strip port (e.g. "test.localhost:3001" → "test.localhost", "basic.bec-admin.cloud:443" → "basic.bec-admin.cloud")
  const clean = (host.split(":")[0] ?? "").toLowerCase().trim()
  if (!clean) return { slug: null, customDomain: null }

  // ── Localhost subdomains ──────────────────────────────────────────────────
  // "test.localhost" → parts = ["test", "localhost"]
  if (clean.endsWith("localhost")) {
    const parts = clean.split(".")
    const sub = parts.length === 2 ? parts[0] : null
    if (sub && !PLATFORM_RESERVED_SUBDOMAINS.has(sub)) {
      return { slug: sub, customDomain: null }
    }
    return { slug: null, customDomain: null }
  }

  // Normalize root domain: strip protocol, path, and port
  const root = mainDomain
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    ?.split(":")[0]
    ?.toLowerCase()
    .trim() ?? ""

  // ── Exact Platform Root Match ─────────────────────────────────────────────
  // e.g. "bec-admin.cloud" or "shikhonary.com" bare domain
  if (root && clean === root) {
    return { slug: null, customDomain: null }
  }

  // ── Explicit Main-domain subdomains ───────────────────────────────────────
  // e.g. "basic.bec-admin.cloud" with root "bec-admin.cloud" → sub = "basic"
  if (root && clean !== root && clean.endsWith(`.${root}`)) {
    const sub = clean.slice(0, -(root.length + 1))
    // If it's a platform subdomain (e.g. app.shikhonary.com, admin.shikhonary.com), it's not a tenant slug
    if (sub && !PLATFORM_RESERVED_SUBDOMAINS.has(sub)) {
      return { slug: sub, customDomain: clean }
    }
    return { slug: null, customDomain: null }
  }

  // Ignore common hosting provider domains & raw IP addresses so they aren't treated as tenant custom domains
  const isHostingProvider = PLATFORM_HOSTING_DOMAINS.some(
    (domain) => clean === domain || clean.endsWith(`.${domain}`)
  )
  const isIpAddress = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(clean)

  if (isHostingProvider || isIpAddress) {
    return { slug: null, customDomain: null }
  }

  // ── Multi-part Subdomain / Platform Fallback ───────────────────────────────
  // Handles cases where root is not set, set to localhost:3001, or platform is deployed
  // on a custom domain like "basic.bec-admin.cloud" (parts >= 3: ["basic", "bec-admin", "cloud"])
  const cleanParts = clean.split(".")
  if (cleanParts.length >= 3) {
    const candidateSub = cleanParts[0]
    // If first segment is not a reserved system subdomain and is a valid slug format
    if (candidateSub && !PLATFORM_RESERVED_SUBDOMAINS.has(candidateSub) && /^[a-z0-9-]+$/.test(candidateSub)) {
      return { slug: candidateSub, customDomain: clean }
    }
    // If it's a reserved subdomain like "admin.bec-admin.cloud", it's a platform route, not a tenant
    if (candidateSub && PLATFORM_RESERVED_SUBDOMAINS.has(candidateSub)) {
      return { slug: null, customDomain: null }
    }
  }

  // ── Custom domain ─────────────────────────────────────────────────────────
  // A verified external custom domain configured for an institution (e.g. "school.edu.bd")
  return { slug: null, customDomain: clean }
}

/**
 * Generates a unique Citizen ID: YY + 7-digit GeoCode + 6-digit incrementing counter.
 */
export function generateCitizenId(
  geoCode: string | null | undefined,
  counterValue: number,
): string {
  const yearSuffix = new Date().getFullYear().toString().slice(-2)
  const cleanGeo = (geoCode || "").replace(/\D/g, "").padStart(7, "0").slice(0, 7)
  const cleanCounter = counterValue.toString().padStart(6, "0")
  return `${yearSuffix}${cleanGeo}${cleanCounter}`
}

/**
 * Smart JSON Syntax Repair Engine for bulk import and user/AI generated JSON.
 * Fixes:
 * - Markdown code fencing
 * - Smart / curly quotes
 * - Single-line comments
 * - LaTeX commands and unescaped backslashes (e.g. \( \), \rightarrow, \frac, etc.)
 * - Trailing commas
 * - Single object missing outer array brackets
 */
export function repairJsonSyntax(raw: string): string {
  let cleaned = raw.trim()

  // 1. Strip markdown code fencing (```json ... ``` or ``` ...)
  cleaned = cleaned.replace(/^```(?:json)?\s*/gi, "").replace(/\s*```$/g, "").trim()

  // 2. Normalize smart quotes to standard quotes
  cleaned = cleaned
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")

  // 3. Strip single-line comments (// comment)
  cleaned = cleaned.replace(/^\s*\/\/.*$/gm, "")

  // 4. Fix known LaTeX commands starting with characters that are valid JSON escapes (b, f, n, r, t)
  // e.g. \rightarrow, \times, \theta, \frac, \beta, \neq, \mathbf, \text, \tan, etc.
  cleaned = cleaned.replace(
    /(?<!\\)\\(rightarrow|right|rho|rangle|Rightarrow|roots|rceil|rfloor|times|theta|text|tan|tau|tilde|to|therefore|triangle|tanh|top|tiny|textbf|textit|texttt|tfrac|tag|frac|forall|flat|beta|begin|bar|mathbf|binom|big|Big|bullet|bot|boldsymbol|bmatrix|bmod|neq|nabla|nu|not|null|neg|natural|ni|norm)\b/g,
    "\\\\$1"
  )

  // 5. Fix any unescaped backslashes that are not valid JSON escape sequences (\", \\, \/, \b, \f, \n, \r, \t, \uXXXX)
  // e.g. \(, \), \[, \], \alpha, \sum, \sqrt, \int, \le, \ge, \pm, etc.
  cleaned = cleaned.replace(/(?<!\\)\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, "\\\\")

  // 6. Remove trailing commas in objects & arrays (e.g. , ] -> ] and , } -> })
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1")

  // 7. Wrap single object in array if not already an array
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    cleaned = `[\n${cleaned}\n]`
  }

  return cleaned
}

/**
 * Line & Column Position Diagnostic Extractor from JSON parsing error message.
 */
export function findJsonErrorPosition(raw: string, errMessage: string) {
  const lines = raw.split("\n")

  // Try position number e.g. "at position 123"
  const posMatch = errMessage.match(/position\s+(\d+)/i)
  let charPos = -1
  if (posMatch && posMatch[1]) {
    charPos = parseInt(posMatch[1], 10)
  }

  // Try line number e.g. "at line 12 column 4" or "line 12"
  const lineMatch = errMessage.match(/line\s+(\d+)/i)
  const colMatch = errMessage.match(/column\s+(\d+)/i)

  let errorLine = lineMatch && lineMatch[1] ? parseInt(lineMatch[1], 10) : -1
  let errorCol = colMatch && colMatch[1] ? parseInt(colMatch[1], 10) : -1

  if (charPos >= 0 && errorLine === -1) {
    let count = 0
    for (let i = 0; i < lines.length; i++) {
      const lineLen = (lines[i]?.length || 0) + 1 // +1 for newline
      if (count + lineLen >= charPos) {
        errorLine = i + 1
        errorCol = charPos - count + 1
        break
      }
      count += lineLen
    }
  }

  if (errorLine === -1) return null

  const targetLineIdx = Math.max(0, errorLine - 1)
  const startIdx = Math.max(0, targetLineIdx - 2)
  const endIdx = Math.min(lines.length - 1, targetLineIdx + 2)

  const linesContext = []
  for (let i = startIdx; i <= endIdx; i++) {
    linesContext.push({
      num: i + 1,
      content: lines[i] || "",
      isError: i === targetLineIdx,
    })
  }

  return {
    line: errorLine,
    col: errorCol,
    linesContext,
  }
}

/**
 * Detects whether a question resource, paper, or distribution is in English.
 * Evaluates subject name, question type label, and textual content.
 */
export function isResourceEnglish(options?: {
  subjectName?: string | null;
  subjectNameEn?: string | null;
  subjectNameBn?: string | null;
  questionTypeLabel?: string | null;
  questionTypeName?: string | null;
  content?: string | null;
}): boolean {
  if (!options) return false;

  const combinedSubject = `${options.subjectName || ""} ${options.subjectNameEn || ""} ${options.subjectNameBn || ""}`.trim();
  if (combinedSubject) {
    if (/english|ইংরেজি/i.test(combinedSubject)) return true;
    if (/bangla|বাংলা/i.test(combinedSubject)) return false;
  }

  // Content script is the most direct indicator: if content is provided, check its characters.
  if (options.content && options.content.trim().length > 0) {
    // If the content contains ANY Bengali script, it is Bengali.
    if (/[\u0980-\u09FF]/.test(options.content)) {
      return false;
    }
    // If the content contains English letters and no Bengali script, it is English.
    if (/[a-zA-Z]/.test(options.content)) {
      return true;
    }
  }

  // If content gave no conclusion, check human question type label or name
  if (options.questionTypeLabel && options.questionTypeLabel.trim().length > 0) {
    if (/[\u0980-\u09FF]/.test(options.questionTypeLabel)) return false;
    // Don't treat database system codes / enum names (e.g. DAN_BAM_MILKORON, MCQ) as English indicators
    if (/[a-zA-Z]/.test(options.questionTypeLabel) && !/^[A-Z0-9_-]+$/.test(options.questionTypeLabel.trim())) {
      return true;
    }
  }

  if (options.questionTypeName && options.questionTypeName.trim().length > 0) {
    if (/[\u0980-\u09FF]/.test(options.questionTypeName)) return false;
    if (/[a-zA-Z]/.test(options.questionTypeName) && !/^[A-Z0-9_-]+$/.test(options.questionTypeName.trim())) {
      return true;
    }
  }

  return false;
}

/**
 * Builds the canonical question paper title based on class, exam, and subjects.
 * Naming convention:
 * - Single subject: `${className} - ${subjectName} - ${examName} প্রশ্নপত্র`
 * - Multiple subjects or none: `${className} - ${examName} প্রশ্নপত্র`
 */
export function buildQuestionPaperTitle({
  className,
  examName,
  subjects,
}: {
  className?: string | null
  examName?: string | null
  subjects?: Array<{ subjectName?: string | null }> | null
}): string {
  const cls = (className || "").trim()
  const exam = (examName || "").trim()
  const validSubjects = (subjects || []).filter((s) => Boolean(s?.subjectName?.trim()))

  if (validSubjects.length === 1) {
    const subName = validSubjects[0]!.subjectName!.trim()
    if (cls && exam) return `${cls} - ${subName} - ${exam} প্রশ্নপত্র`
    if (cls) return `${cls} - ${subName} প্রশ্নপত্র`
    if (exam) return `${subName} - ${exam} প্রশ্নপত্র`
    return `${subName} প্রশ্নপত্র`
  }

  // Multiple subjects or no subjects -> Keep class name + exam name convention
  if (cls && exam) return `${cls} - ${exam} প্রশ্নপত্র`
  if (cls) return `${cls} প্রশ্নপত্র`
  if (exam) return `${exam} প্রশ্নপত্র`
  return "প্রশ্নপত্র"
}

export * from "./bengali"
export * from "./reference"
export * from "./resolve-dist-category"
export * from "./resolve-paper-slots"
export * from "./section-instruction"
export * from "./spell-check"
export * from "./subscription"

