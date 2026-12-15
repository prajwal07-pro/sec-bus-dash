/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_GROQ_API_KEY?: string;
  readonly VITE_GROQ_MODEL?: string;
  readonly VITE_COLLEGE_NAME?: string;
  readonly VITE_COLLEGE_TIMEZONE?: string;
  readonly VITE_CAMPUS_LATITUDE?: string;
  readonly VITE_CAMPUS_LONGITUDE?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
