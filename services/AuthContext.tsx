import type { User } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loginWithEmail,
  registerWithEmail,
  signOut as authSignOut,
  subscribeToAuth,
} from './authService';

type AuthContextValue = {
  user: User | null;
  ready: boolean;
  configError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeToAuth((next) => {
        setUser(next);
        setReady(true);
      });
    } catch (e) {
      setConfigError(e instanceof Error ? e.message : 'Firebase initialization failed.');
      setReady(true);
    }
    return () => unsubscribe?.();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await loginWithEmail(email, password);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    await registerWithEmail(email, password);
  }, []);

  const signOutUser = useCallback(async () => {
    await authSignOut();
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      configError,
      signIn,
      signUp,
      signOut: signOutUser,
    }),
    [user, ready, configError, signIn, signUp, signOutUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
