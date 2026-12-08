import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

if (import.meta.env.DEV && !import.meta.env.VITE_FIREBASE_API_KEY) {
  console.warn(
    "[FreshCart] VITE_FIREBASE_* variables are missing. Copy .env.example to .env.local and add your Firebase Web App keys.",
  );
}

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
