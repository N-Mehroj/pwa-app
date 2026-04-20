import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { registerNotificationWorker } from './services/notifications'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

registerNotificationWorker().catch(() => undefined)
