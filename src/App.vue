<script setup>
import { computed, onMounted, ref } from "vue";

import {
  getNotificationEnvironment,
  registerNotificationWorker,
  requestNotificationPermission,
  sendNotificationFromWorker,
} from "./services/notifications";
import {
  ensureOneSignalSubscription,
  getOneSignalDeviceIdentity,
} from "./services/onesignal";

const environment = getNotificationEnvironment();
const permission = ref(
  environment.notificationsSupported ? Notification.permission : "unsupported"
);
const registration = ref(null);
const errorMessage = ref("");
const statusMessage = ref("Service worker tayyorlanmoqda...");
const sending = ref(false);
const identityLoading = ref(false);
const oneSignalEnrolling = ref(false);
const deviceIdentity = ref({
  oneSignalUserId: "",
  subscriptionId: "",
  subscriptionToken: "",
  optedIn: "",
  notificationPermission: "",
  browser: "",
  platform: "",
  language: "",
  userAgent: "",
});

const supportRows = computed(() => [
  {
    label: "Notifications API",
    value: environment.notificationsSupported ? "Bor" : "Yo‘q",
  },
  {
    label: "Service worker",
    value: environment.serviceWorkerSupported ? "Bor" : "Yo‘q",
  },
  {
    label: "Push API",
    value: environment.pushSupported ? "Bor" : "Yo‘q",
  },
  {
    label: "iPhone standalone",
    value: environment.isAppleMobile ? (environment.isStandalone ? "Ha" : "Yo‘q") : "N/A",
  },
]);

const permissionLabel = computed(() => {
  if (permission.value === "granted") {
    return "Ruxsat berilgan";
  }

  if (permission.value === "denied") {
    return "Ruxsat bloklangan";
  }

  if (permission.value === "unsupported") {
    return "Brauzer qo‘llamaydi";
  }

  return "Hali so‘ralmagan";
});

const canEnableNotifications = computed(
  () => environment.notificationsSupported && permission.value !== "granted"
);

const canSendTest = computed(
  () => permission.value === "granted" && environment.serviceWorkerSupported
);

onMounted(async () => {
  if (!environment.serviceWorkerSupported) {
    statusMessage.value = "Bu brauzer service worker qo‘llamaydi.";
    return;
  }

  try {
    registration.value = await registerNotificationWorker();
    statusMessage.value = "Service worker tayyor. Test notification yuborish mumkin.";
  } catch (error) {
    statusMessage.value = "Service worker ro‘yxatdan o‘tmadi.";
    errorMessage.value = error instanceof Error ? error.message : "Noma’lum xatolik";
  }
});

const enableNotifications = async () => {
  errorMessage.value = "";

  try {
    const nextPermission = await requestNotificationPermission();
    permission.value = nextPermission;

    if (nextPermission === "granted") {
      registration.value = registration.value ?? (await registerNotificationWorker());
      statusMessage.value =
        "Ruxsat berildi. Endi test notification yuborishingiz mumkin.";
      return;
    }

    statusMessage.value = "Notification ruxsati berilmadi.";
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Ruxsat so‘rashda xatolik";
  }
};

const sendTestNotification = async () => {
  errorMessage.value = "";
  sending.value = true;

  try {
    await sendNotificationFromWorker(registration.value, {
      title: "Sinov bildirishnomasi",
      body: `Service worker orqali yuborildi: ${new Date().toLocaleTimeString("uz-UZ")}`,
      tag: "notify-bridge-manual-test",
    });
    statusMessage.value = "Test notification yuborildi.";
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "Notification yuborilmadi";
  } finally {
    sending.value = false;
  }
};

const loadOneSignalIdentity = async () => {
  errorMessage.value = "";
  identityLoading.value = true;

  try {
    const identity = await getOneSignalDeviceIdentity();

    deviceIdentity.value = {
      oneSignalUserId: identity.oneSignalUserId ?? "topilmadi",
      subscriptionId: identity.subscriptionId ?? "topilmadi",
      subscriptionToken: identity.subscriptionToken ?? "topilmadi",
      optedIn: identity.optedIn === null ? "noma’lum" : identity.optedIn ? "ha" : "yo‘q",
      notificationPermission: identity.notificationPermission ?? "default",
      browser: identity.browser ?? "unknown",
      platform: identity.platform ?? "unknown",
      language: identity.language ?? "unknown",
      userAgent: identity.userAgent ?? "unknown",
    };

    if (
      !identity.oneSignalUserId &&
      !identity.subscriptionId &&
      !identity.subscriptionToken
    ) {
      statusMessage.value =
        identity.isIOS && !identity.isStandalone
          ? "iPhone’da Safari ichida ochilgan. Add to Home Screen qilib, o‘rnatilgan PWA ichida qayta urinib ko‘ring."
          : "OneSignal identity hali yaratilmagan. OneSignal opt-in tugmasini bosing.";
    } else {
      statusMessage.value = "OneSignal identity olindi.";
    }
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "OneSignal identity olinmadi.";
  } finally {
    identityLoading.value = false;
  }
};

const enrollOneSignalDevice = async () => {
  errorMessage.value = "";
  oneSignalEnrolling.value = true;

  try {
    await ensureOneSignalSubscription();
    statusMessage.value = "OneSignal opt-in bajarildi. Endi identity qayta olinadi.";
    await loadOneSignalIdentity();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : "OneSignal opt-in bajarilmadi.";
  } finally {
    oneSignalEnrolling.value = false;
  }
};
</script>

<template>
  <main class="shell">
    <section class="hero">
      <p class="eyebrow">PWA Notification Bridge</p>
      <h1>Test notification oqimi tayyor.</h1>
      <p class="lede">
        Hozircha tugma orqali service worker notification yuboradi. Keyin server yoki push
        provider ulanib, shu worker ichidagi <strong>push</strong> event orqali real
        background delivery qilish mumkin.
      </p>
      <div class="actions">
        <button
          v-if="canEnableNotifications"
          class="primary"
          type="button"
          @click="enableNotifications"
        >
          Notification ruxsatini so‘rash
        </button>
        <button
          :disabled="!canSendTest || sending"
          class="secondary"
          type="button"
          @click="sendTestNotification"
        >
          {{ sending ? "Yuborilmoqda..." : "Test notification yuborish" }}
        </button>
        <button
          class="primary"
          type="button"
          :disabled="oneSignalEnrolling"
          @click="enrollOneSignalDevice"
        >
          {{ oneSignalEnrolling ? "Ulanmoqda..." : "OneSignal opt-in (device yaratish)" }}
        </button>
        <button
          class="secondary"
          type="button"
          :disabled="identityLoading"
          @click="loadOneSignalIdentity"
        >
          {{ identityLoading ? "Olinmoqda..." : "OneSignal device ID olish" }}
        </button>
      </div>
      <p class="status">Holat: {{ statusMessage }}</p>
      <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    </section>

    <section class="panel-grid">
      <article class="panel">
        <h2>Qurilma tekshiruvi</h2>
        <dl>
          <div v-for="row in supportRows" :key="row.label" class="row">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
          <div class="row">
            <dt>Ruxsat holati</dt>
            <dd>{{ permissionLabel }}</dd>
          </div>
        </dl>
      </article>

      <article class="panel accent">
        <h2>iPhone uchun muhim shart</h2>
        <p>
          iPhone background notification ishlashi uchun sayt Safari ichida emas,
          <strong>Add to Home Screen</strong>
          qilingan o‘rnatilgan PWA bo‘lishi kerak.
        </p>
        <p>
          WebSocket iPhone fon rejimida ilovani uyg‘otmaydi. Real background yuborish
          uchun keyingi qadamda
          <strong>Web Push</strong> subscription va server tomondan push yuborish kerak
          bo‘ladi.
        </p>
      </article>

      <article class="panel">
        <h2>OneSignal device identity</h2>
        <dl>
          <div class="row">
            <dt>OneSignal user id</dt>
            <dd class="mono">{{ deviceIdentity.oneSignalUserId || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Subscription id</dt>
            <dd class="mono">{{ deviceIdentity.subscriptionId || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Subscription token</dt>
            <dd class="mono">
              {{ deviceIdentity.subscriptionToken || "hali olinmagan" }}
            </dd>
          </div>
          <div class="row">
            <dt>Opted in</dt>
            <dd>{{ deviceIdentity.optedIn || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Permission</dt>
            <dd>{{ deviceIdentity.notificationPermission || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Platform</dt>
            <dd>{{ deviceIdentity.platform || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Browser</dt>
            <dd>{{ deviceIdentity.browser || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>Language</dt>
            <dd>{{ deviceIdentity.language || "hali olinmagan" }}</dd>
          </div>
          <div class="row">
            <dt>User agent</dt>
            <dd class="mono ua">{{ deviceIdentity.userAgent || "hali olinmagan" }}</dd>
          </div>
        </dl>
      </article>
    </section>
  </main>
</template>

<style scoped>
:global(body) {
  margin: 0;
  font-family: "Avenir Next", "Segoe UI", sans-serif;
  color: #f3f7f0;
  background: radial-gradient(circle at top, rgba(123, 223, 242, 0.26), transparent 36%),
    linear-gradient(160deg, #08141b, #10212b 52%, #183745);
  min-block-size: 100vh;
}

:global(*) {
  box-sizing: border-box;
}

.shell {
  inline-size: min(980px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 3.5rem 0 4rem;
}

.hero {
  padding: 2rem;
  border: 1px solid rgba(243, 247, 240, 0.12);
  border-radius: 28px;
  background: rgba(8, 20, 27, 0.68);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.24);
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-size: 0.78rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #7bdff2;
}

h1,
h2,
p {
  margin-block-start: 0;
}

h1 {
  max-inline-size: 11ch;
  margin-block-end: 1rem;
  font-size: clamp(2.8rem, 8vw, 5.5rem);
  line-height: 0.95;
}

.lede {
  max-inline-size: 56rem;
  margin-block-end: 1.5rem;
  color: rgba(243, 247, 240, 0.84);
  font-size: 1.02rem;
  line-height: 1.7;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  margin-block-end: 1rem;
}

button {
  border: 0;
  border-radius: 999px;
  padding: 0.95rem 1.35rem;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  transition: transform 160ms ease, opacity 160ms ease, background-color 160ms ease;
}

button:hover:enabled {
  transform: translateY(-1px);
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.primary {
  color: #08141b;
  background: #b2f7ef;
}

.secondary {
  color: #f3f7f0;
  background: rgba(243, 247, 240, 0.12);
}

.status,
.error {
  margin-block-end: 0;
  font-size: 0.96rem;
}

.status {
  color: rgba(243, 247, 240, 0.8);
}

.error {
  margin-block-start: 0.75rem;
  color: #ffb3a7;
}

.panel-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-block-start: 1rem;
}

.panel {
  padding: 1.5rem;
  border-radius: 24px;
  background: rgba(243, 247, 240, 0.08);
  border: 1px solid rgba(243, 247, 240, 0.1);
}

.accent {
  background: linear-gradient(
    180deg,
    rgba(247, 178, 103, 0.16),
    rgba(243, 247, 240, 0.08)
  );
}

dl {
  margin: 0;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.8rem 0;
  border-block-end: 1px solid rgba(243, 247, 240, 0.08);
}

.row:last-child {
  border-block-end: 0;
  padding-block-end: 0;
}

dt {
  color: rgba(243, 247, 240, 0.66);
}

dd {
  margin: 0;
  font-weight: 700;
}

.mono {
  font-family: "JetBrains Mono", "Cascadia Code", monospace;
  font-size: 0.82rem;
  font-weight: 600;
}

.ua {
  max-inline-size: 24ch;
  overflow-wrap: anywhere;
}

@media (max-width: 980px) {
  .panel-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .shell {
    inline-size: min(100% - 1rem, 980px);
    padding-block-start: 1rem;
  }

  .hero,
  .panel {
    padding: 1.25rem;
  }

  .panel-grid {
    grid-template-columns: 1fr;
  }

  h1 {
    max-inline-size: none;
  }

  .row {
    flex-direction: column;
    gap: 0.35rem;
  }
}
</style>
