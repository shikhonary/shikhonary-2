// Firebase Cloud Messaging Service Worker for Shikhonary
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js")
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js")

const firebaseConfig = {
  apiKey: "AIzaSyBmQNaycQ4TnWE7SiY0Wj1B0FqLmNB2W8U",
  authDomain: "shikhonary-1d095.firebaseapp.com",
  projectId: "shikhonary-1d095",
  storageBucket: "shikhonary-1d095.firebasestorage.app",
  messagingSenderId: "68928025623",
  appId: "1:68928025623:web:28472812624f9d6481d852",
}

firebase.initializeApp(firebaseConfig)
const messaging = firebase.messaging()

// Background push notification event handler
messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] Received background message:", payload)

  const title = payload.notification?.title || payload.data?.title || payload.data?.titleBn || "শিখনারী বিজ্ঞপ্তি"
  const body = payload.notification?.body || payload.data?.body || payload.data?.message || payload.data?.messageBn || ""
  const actionUrl = payload.fcmOptions?.link || payload.data?.actionUrl || "/"

  const notificationOptions = {
    body,
    icon: payload.notification?.icon || "/logo.png",
    badge: payload.notification?.badge || "/logo.png",
    vibrate: [200, 100, 200],
    requireInteraction: true,
    data: {
      url: actionUrl,
    },
  }

  return clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
    const hasFocusedWindow = clientList.some(
      (client) => client.focused && client.visibilityState === "visible"
    )
    if (hasFocusedWindow) {
      return
    }
    return self.registration.showNotification(title, notificationOptions)
  })
})

// Handle click on OS notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const targetUrl = event.notification.data?.url || "/"

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
    })
  )
})
