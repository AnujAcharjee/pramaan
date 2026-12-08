import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { isBackendUnavailableResponse, parseJsonSafe } from '../utils/backendError';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  roles?: string[];
  mfaEnabled?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  backendUnavailable: boolean;
  setBackendUnavailable: React.Dispatch<React.SetStateAction<boolean>>;
  checkAuth: () => Promise<void>;
  signout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        credentials: 'include',
      });
      if (res.ok) {
        setBackendUnavailable(false);
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
          return;
        }
      } else {
        const data = await parseJsonSafe(res);
        setBackendUnavailable(isBackendUnavailableResponse(res, data));
      }
      setUser(null);
    } catch {
      setBackendUnavailable(true);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const signout = async () => {
    try {
      await fetch('/api/v1/auth/signout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // ignore network errors
    } finally {
      setUser(null);
      window.location.href = '/signin';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        backendUnavailable,
        setBackendUnavailable,
        checkAuth,
        signout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
