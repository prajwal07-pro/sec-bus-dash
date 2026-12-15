import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, inMemoryPersistence, initializeAuth } from 'firebase/auth';
import { getFirestore, memoryLocalCache, initializeFirestore } from 'firebase/firestore';

const env = import.meta.env;
const required = {
  VITE_FIREBASE_API_KEY: env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_MESSAGING_SENDER_ID: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: env.VITE_FIREBASE_APP_ID,
};
const missing = Object.entries(required).filter(([, value]) => !value).map(([key]) => key);
export const firebaseConfigError = missing.length
  ? `Missing Firebase configuration: ${missing.join(', ')}. Copy .env.example to .env in this application.`
  : null;

// A placeholder makes the setup screen render even before credentials are supplied.
// No network request can authenticate against it.
const existingApp = getApps().length > 0;
export const app = existingApp ? getApp() : initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'missing-api-key',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'missing.invalid',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'missing-project',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '0',
  appId: env.VITE_FIREBASE_APP_ID || 'missing-app-id',
});
export const auth = existingApp ? getAuth(app) : initializeAuth(app, { persistence: inMemoryPersistence });
export const db = existingApp ? getFirestore(app) : initializeFirestore(app, { localCache: memoryLocalCache() });
