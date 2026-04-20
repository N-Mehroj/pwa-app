const DEFAULT_NOTIFICATION = {
  title: 'Test bildirishnoma',
  body: 'Bu sinov notification service worker orqali yuborildi.',
  tag: 'notify-bridge-test',
  url: '/',
  icon: '/icons/icon-192.svg',
  badge: '/favicon.ico',
}

const getUserAgent = () => globalThis.navigator?.userAgent ?? ''

export const getNotificationEnvironment = () => {
  const standaloneMatch = globalThis.matchMedia?.('(display-mode: standalone)').matches ?? false
  const standaloneNavigator = globalThis.navigator?.standalone === true
  const isAppleMobile = /iPad|iPhone|iPod/i.test(getUserAgent())

  return {
    notificationsSupported: typeof globalThis.Notification !== 'undefined',
    serviceWorkerSupported: typeof globalThis.navigator?.serviceWorker !== 'undefined',
    pushSupported:
      typeof globalThis.PushManager !== 'undefined' &&
      typeof globalThis.navigator?.serviceWorker !== 'undefined',
    isAppleMobile,
    isStandalone: standaloneMatch || standaloneNavigator,
  }
}

export const registerNotificationWorker = async () => {
  if (typeof globalThis.navigator?.serviceWorker === 'undefined') {
    return null
  }

  const registration = await globalThis.navigator.serviceWorker.register('/sw.js', {
    scope: '/',
  })

  return registration
}

export const requestNotificationPermission = async () => {
  if (typeof globalThis.Notification === 'undefined') {
    return 'unsupported'
  }

  return globalThis.Notification.requestPermission()
}

const buildPayload = (payload = {}) => ({
  ...DEFAULT_NOTIFICATION,
  ...payload,
})

export const sendNotificationFromWorker = async (registration, payload = {}) => {
  const workerRegistration = registration ?? (await globalThis.navigator?.serviceWorker?.ready)

  if (!workerRegistration) {
    throw new Error('Service worker tayyor emas.')
  }

  const messagePayload = buildPayload(payload)
  const worker =
    workerRegistration.active ?? workerRegistration.waiting ?? workerRegistration.installing ?? null

  if (worker) {
    worker.postMessage({
      type: 'SHOW_NOTIFICATION',
      payload: messagePayload,
    })
    return
  }

  await workerRegistration.showNotification(messagePayload.title, {
    body: messagePayload.body,
    tag: messagePayload.tag,
    data: {
      url: messagePayload.url,
    },
    icon: messagePayload.icon,
    badge: messagePayload.badge,
  })
}