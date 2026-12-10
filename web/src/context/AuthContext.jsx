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

    setAuthTokenProvider(async () => {
      if (!auth.currentUser) {
        return null;
      }
      return auth.currentUser.getIdToken();
    });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });

    return () => {
      unsubscribe();
      setAuthTokenProvider(null);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    if (!auth) {
      throw new Error(firebaseConfigError);
    }
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return credential.user;
  }, []);

  const register = useCallback(async (email, password) => {
    if (!auth) {
      throw new Error(firebaseConfigError);
    }
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    return credential.user;
  }, []);

  const logout = useCallback(async () => {
    if (!auth) {
      return;
    }
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!auth?.currentUser) {
      return null;
    }
    return auth.currentUser.getIdToken(forceRefresh);
  }, []);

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
