import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

const FIREBASE_ERROR_MESSAGES = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled. Contact an administrator.',
  'auth/user-not-found': 'Invalid email or password.',
  'auth/wrong-password': 'Invalid email or password.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Network error while contacting Firebase Authentication.',
  'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Console.',
};

// Translate Firebase Auth error codes into user-friendly messages
export function getFirebaseAuthErrorMessage(error) {
  if (!error) {
    return 'Authentication failed. Please try again.';
  }
  if (error.code && FIREBASE_ERROR_MESSAGES[error.code]) {
    return FIREBASE_ERROR_MESSAGES[error.code];
  }
  return error.message || 'Authentication failed. Please try again.';
}

// Hook to access AuthContext; throws if called outside AuthProvider
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
