# Notifications frontend

Generic in-app notifications with optimistic read/delete, filtering, Socket.io realtime delivery and optional Firebase Cloud Messaging.

## Backend contract

- `GET /notifications?page=1&limit=20`
- `GET /notifications/unread-count`
- `POST /notifications/:id/read`
- `POST /notifications/read-all`
- `DELETE /notifications/:id`
- `POST /devices` and `DELETE /devices`
- Socket event: `notification:new`

The implementation matches `backend/nodejs/src/features/notifications`.

Open `/notifications/demo` to inspect and interact with the UI without a backend. `/notifications` is the real API-connected page.

## Customize notification types

Edit `config.ts`. Type/category/redirect behavior is policy-as-data, so product-specific types stay outside UI components.

## Push notifications

Set the Firebase variables from `.env.example`. When they are absent, FCM safely does nothing; in-app REST and Socket.io notifications continue to work. The service worker receives public Firebase config through its registration URL, so no project credentials are hard-coded in the boilerplate.
