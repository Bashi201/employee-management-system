import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, firebaseConfigError, isFirebaseConfigured } from '../services/firebase.js';
import { setAuthTokenProvider } from '../services/api.js';
import { AuthContext } from './authContext.js';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) {
      setAuthTokenProvider(null);
      return undefined;
    }

    // Supply fresh Firebase ID tokens to the API client for every request
    setAuthTokenProvider(async () => {
      if (!auth.currentUser) {
        return null;
      }
      return auth.currentUser.getIdToken();
    });

    // Subscribe to login/logout state changes from Firebase
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.info('[Auth] Session active for user:', user.uid);
      } else {
        console.info('[Auth] No active session');
      }
      setCurrentUser(user);
      setLoading(false);
    });

    // Clean up listener and token hook on unmount
    return () => {
      unsubscribe();
      setAuthTokenProvider(null);
    };
  }, []);

  // Sign in an existing user with email and password
  const login = useCallback(async (email, password) => {
    if (!auth) {
      throw new Error(firebaseConfigError);
    }
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return credential.user;
  }, []);

  // Register a new user account in Firebase Auth
  const register = useCallback(async (email, password) => {
    if (!auth) {
      throw new Error(firebaseConfigError);
    }
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    return credential.user;
  }, []);

  // Sign out the current Firebase user
  const logout = useCallback(async () => {
    if (!auth) {
      return;
    }
    await signOut(auth);
  }, []);

  // Return current user's JWT (optionally forcing a refresh)
  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!auth?.currentUser) {
      return null;
    }
    return auth.currentUser.getIdToken(forceRefresh);
  }, []);

  // Memoize context value to prevent unnecessary consumer re-renders
  const value = useMemo(
    () => ({
      currentUser,
      loading,
      isFirebaseConfigured,
      firebaseConfigError,
      login,
      register,
      logout,
      getIdToken,
    }),
    [currentUser, loading, login, register, logout, getIdToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
