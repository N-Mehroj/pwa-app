const ONE_SIGNAL_TIMEOUT_MS = 12000;
const ONE_SIGNAL_POLL_MS = 250;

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

const waitForIdentity = async (oneSignal, timeoutMs = 8000) => {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeoutMs) {
        const pushSubscription = oneSignal?.User?.PushSubscription;
        const oneSignalUserId = oneSignal?.User?.onesignalId ?? null;
        const subscriptionId = pushSubscription?.id ?? null;
        const subscriptionToken = pushSubscription?.token ?? null;

        if (oneSignalUserId || subscriptionId || subscriptionToken) {
            return;
        }

        await new Promise((resolve) => {
            window.setTimeout(resolve, ONE_SIGNAL_POLL_MS);
        });
    }
};

export const ensureOneSignalSubscription = async () => {
    const oneSignal = await waitForOneSignal();
    const permission = oneSignal?.Notifications?.permission ?? Notification.permission;

    if (permission !== "granted") {
        await oneSignal.Notifications.requestPermission();
    }

    const pushSubscription = oneSignal?.User?.PushSubscription;

    if (pushSubscription && typeof pushSubscription.optIn === "function") {
        const shouldOptIn =
            oneSignal?.Notifications?.permission === "granted" &&
            typeof pushSubscription.optedIn === "boolean" &&
            !pushSubscription.optedIn;

        if (shouldOptIn) {
            await pushSubscription.optIn();
        }
    }

    await waitForIdentity(oneSignal);

    return oneSignal;
};

export const getOneSignalDeviceIdentity = async () => {
    const oneSignal = await waitForOneSignal();
    const subscription = oneSignal?.User?.PushSubscription;
    const userAgent = window.navigator?.userAgent ?? "unknown";
    const displayModeStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
    const navigatorStandalone = window.navigator?.standalone === true;
    const isStandalone = displayModeStandalone || navigatorStandalone;
    const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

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
        isSecureContext: window.isSecureContext,
        isStandalone,
        isIOS,
    };
};
