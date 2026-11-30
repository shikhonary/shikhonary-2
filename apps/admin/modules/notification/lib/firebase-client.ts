import { initializeApp, getApps, getApp } from "firebase/app"
import { getMessaging, isSupported } from "firebase/messaging"

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBmQNaycQ4TnWE7SiY0Wj1B0FqLmNB2W8U",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "shikhonary-1d095.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "shikhonary-1d095",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "shikhonary-1d095.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "68928025623",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:68928025623:web:28472812624f9d6481d852",
}

export const getClientFirebaseApp = () => {
  if (typeof window === "undefined") return null
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

export const getClientMessaging = async () => {
  if (typeof window === "undefined") return null
  try {
    const supported = await isSupported()
    if (!supported) return null
    const app = getClientFirebaseApp()
    return app ? getMessaging(app) : null
  } catch (err) {
    console.warn("[Firebase Client] Messaging not supported or failed to initialize:", err)
    return null
  }
}
