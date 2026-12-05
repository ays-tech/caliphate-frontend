'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { authApi } from '@/lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'SCHOLAR' | 'ADMIN' | 'SUPER_ADMIN';
  approved: boolean;
  createdAt?: string;
}

const cookieOpts = (): Cookies.CookieAttributes => ({
  expires:  7,
  sameSite: 'lax',
  secure:   typeof window !== 'undefined' && window.location.protocol === 'https:',
});

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isScholar: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: () => {},
  logout: () => {},
  isAdmin: false,
  isSuperAdmin: false,
  isScholar: false,
  loading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = Cookies.get('token');
    const savedUser = Cookies.get('user');
    if (!savedToken) { setLoading(false); return; }

    setToken(savedToken);
    let hasCached = false;
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); hasCached = true; } catch {}
    }
    // Render immediately from the cached user; only block on /auth/me if there is none.
    if (hasCached) setLoading(false);

    // Refresh the cached user so role changes (e.g. scholar approval) are picked up.
    let cancelled = false;
    authApi.me()
      .then((res) => {
        if (cancelled) return;
        const fresh: User = res.data;
        setUser(fresh);
        Cookies.set('user', JSON.stringify(fresh), cookieOpts());
      })
      .catch((err) => {
        if (cancelled) return;
        // Token rejected — the api interceptor clears cookies; mirror that in state.
        if (err?.response?.status === 401) { setToken(null); setUser(null); }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  const login = (newToken: string, newUser: User) => {
    Cookies.set('token', newToken, cookieOpts());
    Cookies.set('user', JSON.stringify(newUser), cookieOpts());
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    Cookies.remove('token');
    Cookies.remove('user');
    setToken(null);
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        isAdmin: user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN',
        isSuperAdmin: user?.role === 'SUPER_ADMIN',
        isScholar: user?.role === 'SCHOLAR',
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
