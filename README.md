# pwa-app

Vue + Vite asosida tayyorlangan PWA notification test loyihasi.

## Nima qo‘shildi

- Service worker orqali test notification yuborish
- PWA manifest va install metadata
- `push` event handler tayyorlangan, keyin server push ulash mumkin
- iPhone uchun kerakli `standalone` metadata

## Muhim cheklov

- iPhone fon rejimida WebSocket barqaror background delivery bermaydi.
- iPhone uchun real background notification faqat Home Screen ga o‘rnatilgan PWA + Web Push bilan ishlaydi.
- Shu sabab worker ichidagi `push` handler keyingi backend integratsiya uchun tayyorlab qo‘yildi.

## Project Setup

```sh
pnpm install
```

## Ishga tushirish

```sh
pnpm dev
```

## Test notificationni sinash

```sh
pnpm build
pnpm preview
```

1. Ilovani brauzerda oching.
2. `Notification ruxsatini so‘rash` tugmasini bosing.
3. `Test notification yuborish` tugmasini bosing.
4. iPhone uchun Safari ichida `Add to Home Screen` qilib, o‘rnatilgan PWA ichidan sinang.

## Keyingi integratsiya

- Foreground event kelsa, app ichidan `sendNotificationFromWorker(...)` ni chaqirish mumkin.
- Real background notification uchun browserdan Push Subscription olib, server tomondan Web Push yuborish kerak.

## Testlar

```sh
pnpm test:unit
```
