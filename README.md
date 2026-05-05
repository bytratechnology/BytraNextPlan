# BytraPlanApp

Task planning and management for React Native (Expo) with Firebase Authentication, Firestore, React Navigation, deadline reminders, and light/dark themes.

## Prerequisites

- Node.js 20+ (LTS recommended)
- Xcode (for iOS Simulator) and/or Android Studio (for Android Emulator)
- A [Firebase](https://firebase.google.com/) project with **Authentication** (Email/Password) and **Cloud Firestore** enabled

## 1. Install dependencies

From the project directory:

```bash
npm install
```

## 2. Firebase console setup

### Create a Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. **Add project** and follow the wizard.

### Enable Authentication

1. Go to **Build → Authentication → Sign-in method**.
2. Enable **Email/Password** (the “Email/Password” provider; you can leave “Email link” off).

### Create a Firestore database

1. Go to **Build → Firestore Database**.
2. **Create database**.
3. Choose **Start in production mode** (you will replace rules below in `## 4. Firestore rules`).

### Register the app and get web config values

1. In **Project settings** (gear icon), under **Your apps**, add a **Web** app (`</>`).
2. Copy the `firebaseConfig` object values. Each maps to an environment variable:

| Firebase config key   | Environment variable                      |
| --------------------- | ----------------------------------------- |
| `apiKey`              | `EXPO_PUBLIC_FIREBASE_API_KEY`           |
| `authDomain`          | `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`       |
| `projectId`           | `EXPO_PUBLIC_FIREBASE_PROJECT_ID`        |
| `storageBucket`       | `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`    |
| `messagingSenderId`   | `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` |
| `appId`               | `EXPO_PUBLIC_FIREBASE_APP_ID`            |

These are **not** secrets in a client app, but you should still treat your workspace carefully and keep production keys in environment files, not committed to public repos.

## 3. Local environment variables

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Fill in all `EXPO_PUBLIC_FIREBASE_*` values from the Firebase web app config.

Expo injects variables prefixed with `EXPO_PUBLIC_` into the JS bundle at bundle time. Restart the dev server after changing `.env`.

## 4. Firestore security rules

Use rules that restrict reads and writes to documents owned by the signed-in user (`userId` matches `request.auth.uid`):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /tasks/{taskId} {
      allow read, update, delete: if request.auth != null
        && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null
        && request.resource.data.userId == request.auth.uid;
    }
  }
}
```

Publish the rules in **Firestore → Rules**.

## 5. Firestore index (for task queries)

Tasks are queried with:

- `where('userId', '==', currentUserUid)`
- `orderBy('deadlineAt', 'asc')`

Firestore usually prompts you to create a **composite index** the first time this query runs from the app. If development logs show a URL to create the index, open it and confirm.  
Alternatively, in **Firestore → Indexes → Composite**, add:

- Collection: `tasks`
- Fields: `userId` ascending, `deadlineAt` ascending

## 6. Run the app

Start the bundler:

```bash
npm run start
```

Then press `i` for iOS simulator, `a` for Android emulator, or scan the QR code with **Expo Go** on a device.

Platform-specific scripts:

```bash
npm run ios
npm run android
```

## 7. Notifications (deadline reminders)

The app schedules **local** notifications at each task’s deadline for tasks that are not completed and are still in the future.

- Grant notification permission when prompted.
- **Expo Go** can be limited for advanced notification behavior; for production-like testing, use an [EAS development build](https://docs.expo.dev/develop/development-builds/introduction/).

Android uses a channel named **Deadline reminders**.

## Project layout

| Path            | Role                                                |
| --------------- | --------------------------------------------------- |
| `/screens`      | Full-screen views (auth, lists, form, stats)        |
| `/components`   | Reusable UI (buttons, cards, theme, layout)         |
| `/services`     | Firebase bootstrap, auth/tasks APIs, notifications |
| `/navigation`   | Auth stack, main stack with tabs, routing types     |

## Tech stack

- Expo SDK 54, React Native 0.81
- Firebase JS SDK (Auth + Firestore)
- React Navigation (native stack + bottom tabs)
- `expo-notifications` for reminders
- Functional components and hooks throughout

## Troubleshooting

- **“Missing Firebase environment variables”** at launch: ensure `.env` exists, all `EXPO_PUBLIC_FIREBASE_*` keys are set, and restart `npx expo start` with cache clear: `npx expo start -c`.
- **Firestore “permission denied”**: check security rules and that each task’s `userId` matches the authenticated user.
- **Query requires an index**: create the composite index from the error link or manually as in section 5.
