import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

const PLACEHOLDER_VALUES = new Set([
  '',
  'your_api_key',
  'your_project.firebaseapp.com',
  'your_project_id',
  'your_project.appspot.com',
  'your_messaging_sender_id',
  'your_app_id',
]);

// Ensure an env value is present and not still set to a template placeholder
function isConfiguredValue(value) {
  return Boolean(value) && !PLACEHOLDER_VALUES.has(value);
}

export const isFirebaseConfigured =
  isConfiguredValue(firebaseConfig.apiKey) &&
  isConfiguredValue(firebaseConfig.authDomain) &&
  isConfiguredValue(firebaseConfig.projectId) &&
  isConfiguredValue(firebaseConfig.appId);

export const firebaseConfigError = isFirebaseConfigured
  ? null
  : 'Firebase Web SDK is not configured. Add your VITE_FIREBASE_* values in web/.env and restart Vite.';

if (!isFirebaseConfigured) {
  console.warn('[Firebase]', firebaseConfigError);
}

// Initialize Firebase once (reusing existing app during Vite HMR)
const hasExistingApp = getApps().length > 0;
export const firebaseApp = isFirebaseConfigured
  ? hasExistingApp
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

if (firebaseApp && !hasExistingApp) {
  console.info('[Firebase] Initialized Firebase app');
}

export const auth = firebaseApp ? getAuth(firebaseApp) : null;
