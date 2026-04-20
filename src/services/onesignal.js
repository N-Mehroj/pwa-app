const ONE_SIGNAL_TIMEOUT_MS = 12000;

const getBrowserFamily = (userAgent) => {
  if (/Edg\//i.test(userAgent)) {
    return "Edge";
  }

  if (/Chrome\//i.test(userAgent) && !/Edg\//i.test(userAgent)) {
    return "Chrome";
  }

  if (/Safari\//i.test(userAgent) && !/Chrome\//i.test(userAgent)) {
    return "Safari";
  }

  if (/Firefox\//i.test(userAgent)) {
    return "Firefox";
  }

  return "Unknown";
};

const getPlatformFamily = (userAgent) => {
  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return "iOS";
  }

  if (/Android/i.test(userAgent)) {
    return "Android";
  }

  if (/Windows/i.test(userAgent)) {
    return "Windows";
  }

  if (/Macintosh|Mac OS/i.test(userAgent)) {
    return "macOS";
  }

  if (/Linux/i.test(userAgent)) {
    return "Linux";
  }

  return "Unknown";
};

const waitForOneSignal = async () => {
  if (typeof window === "undefined") {
    throw new Error("OneSignal faqat brauzerda ishlaydi.");
  }

  if (window.OneSignal?.User) {
    return window.OneSignal;
  }

  const deferredQueue = (window.OneSignalDeferred = window.OneSignalDeferred || []);

  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error("OneSignal yuklanmadi yoki init bo‘lmadi."));
    }, ONE_SIGNAL_TIMEOUT_MS);

    deferredQueue.push((OneSignal) => {
      window.clearTimeout(timeoutId);
      resolve(OneSignal);
    });
  });
};

export const getOneSignalDeviceIdentity = async () => {
  const oneSignal = await waitForOneSignal();
  const subscription = oneSignal?.User?.PushSubscription;
  const userAgent = window.navigator?.userAgent ?? "unknown";

  return {
    oneSignalUserId: oneSignal?.User?.onesignalId ?? null,
    subscriptionId: subscription?.id ?? null,
    subscriptionToken: subscription?.token ?? null,
    optedIn: typeof subscription?.optedIn === "boolean" ? subscription.optedIn : null,
    notificationPermission:
      oneSignal?.Notifications?.permission ?? Notification.permission,
    browser: getBrowserFamily(userAgent),
    platform: getPlatformFamily(userAgent),
    language: window.navigator?.language ?? "unknown",
    userAgent,
  };
};
