import { initializeApp, getApps, cert, type App } from "firebase-admin/app"
import { getMessaging } from "firebase-admin/messaging"
import fs from "fs"
import path from "path"

let initializedApp: App | null = null

export function getFirebaseAdmin(): App | null {
  if (initializedApp) {
    return initializedApp
  }

  const existingApps = getApps()
  if (existingApps.length > 0) {
    initializedApp = existingApps[0]!
    return initializedApp
  }

  // 1. Candidate paths to look for service-account.json
  const candidatePaths = [
    process.env["FIREBASE_SERVICE_ACCOUNT_PATH"],
    path.resolve(process.cwd(), "service-account.json"),
    path.resolve(process.cwd(), "..", "..", "service-account.json"),
    path.resolve(process.cwd(), "..", "service-account.json"),
    "C:\\Users\\Basic\\Documents\\shikhonary\\service-account.json",
  ].filter(Boolean) as string[]

  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        const fileContent = fs.readFileSync(p, "utf-8")
        const serviceAccount = JSON.parse(fileContent)
        initializedApp = initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || process.env["FIREBASE_PROJECT_ID"] || "shikhonary-1d095",
        })
        console.log(`[Firebase Admin] Successfully initialized with service account from ${p}`)
        return initializedApp
      }
    } catch (err) {
      console.warn(`[Firebase Admin] Could not load service account from ${p}:`, err)
    }
  }

  // 2. Fallback to individual environment variables
  const clientEmail = process.env["FIREBASE_CLIENT_EMAIL"]
  const privateKey = process.env["FIREBASE_PRIVATE_KEY"]?.replace(/\\n/g, "\n")
  const projectId = process.env["FIREBASE_PROJECT_ID"] || "shikhonary-1d095"

  if (clientEmail && privateKey) {
    try {
      initializedApp = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
      })
      console.log("[Firebase Admin] Successfully initialized with environment variables")
      return initializedApp
    } catch (err) {
      console.warn("[Firebase Admin] Failed initializing with environment variables:", err)
    }
  }

  console.warn("[Firebase Admin] No valid Firebase credentials found. Push notifications will be skipped.")
  return null
}

export async function sendMulticastPush(
  tokens: string[],
  payload: {
    title: string
    body: string
    actionUrl?: string
    icon?: string
    badge?: string
    data?: Record<string, string>
  }
): Promise<{ successCount: number; failureCount: number; invalidTokens: string[] }> {
  const firebase = getFirebaseAdmin()
  if (!firebase || tokens.length === 0) {
    return { successCount: 0, failureCount: 0, invalidTokens: [] }
  }

  try {
    const messaging = getMessaging(firebase)
    const stringifiedData: Record<string, string> = {
      title: payload.title,
      body: payload.body,
      actionUrl: payload.actionUrl || "/",
    }
    if (payload.data) {
      for (const [k, v] of Object.entries(payload.data)) {
        stringifiedData[k] = typeof v === "string" ? v : JSON.stringify(v)
      }
    }

    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      webpush: {
        headers: {
          Urgency: "high",
        },
        fcmOptions: {
          link: payload.actionUrl || "/",
        },
        notification: {
          title: payload.title,
          body: payload.body,
          icon: payload.icon || "/logo.png",
          badge: payload.badge || "/logo.png",
          requireInteraction: true,
        },
        data: stringifiedData,
      },
      data: stringifiedData,
    })

    const invalidTokens: string[] = []
    response.responses.forEach((resp: any, idx: number) => {
      if (!resp.success) {
        console.warn(`[Firebase Admin] Token delivery failed for token [${tokens[idx]?.slice(0, 15)}...]:`, resp.error?.message || resp.error)
        const error = resp.error
        if (
          error?.code === "messaging/invalid-registration-token" ||
          error?.code === "messaging/registration-token-not-registered"
        ) {
          invalidTokens.push(tokens[idx]!)
        }
      }
    })

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      invalidTokens,
    }
  } catch (err) {
    console.error("[Firebase Admin] Error sending multicast message:", err)
    return { successCount: 0, failureCount: tokens.length, invalidTokens: [] }
  }
}
