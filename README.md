# Security and Driver Portal

Independent React/Vite personnel app. Guards see approved gate passes and log completed exits. Drivers select an authorized bus and broadcast GPS from the active browser trip. It uses the same Firebase Authentication and Cloud Firestore project as the student and teacher apps; those websites need not run for this portal to connect.

## Setup

1. Create or use the shared Firebase Spark project with Email/Password Authentication and Cloud Firestore. Apply the teacher repository's `firestore.rules` and indexes; its `DATABASE_SCHEMA.md` defines the shared records.
2. Register a Firebase web app. Copy `.env.example` to `.env` here and fill the five `VITE_FIREBASE_*` values. The project ID must match both other apps. `VITE_COLLEGE_TIMEZONE` defaults to `Asia/Kolkata`.
3. Register guard and driver accounts, then approve their pending `users/{authUid}` profiles from the root `../admin.html` page after the first admin is bootstrapped in Firebase Console. Create `buses/{id}` through that page with `busNumber`, permanent `route`, `status: "STOPPED"`, and optionally `assignedDriverUid`. No passwords belong in Firestore.
4. Run `npm ci`, `npm run dev` (port 8082), `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` as needed.

Auth is in memory, so a refresh requires a new password sign in. Facial enrollment is an optional client-side prototype check, not an identity provider. GPS requires HTTPS, location permission, and an open foreground browser; it cannot reliably continue on a locked phone or suspended tab. If an Auth account exists without its profile, sign in and finish registration with the same email. Existing Firestore-only users need new Firebase Auth accounts with matching UID profiles.

Deploy this directory alone to Vercel with Vite, `npm ci`, `npm run build`, output `dist`, and its own environment variables. Add the deployed domain to Firebase Authentication authorized domains if needed. `vercel.json` handles direct routes. If no buses appear, create the bus configuration records; if updates fail, check the assigned driver UID and Firestore rules.
