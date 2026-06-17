'use client';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<User>;
  register: (full_name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthResponse = { access_token: string; refresh_token: string; user: User };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });
  const refreshPromise = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) { setState({ user: null, loading: false }); return; }
    let cancelled = false;
    api.get<User>('/api/v1/auth/me')
      .then((user) => { if (!cancelled) setState({ user, loading: false }); })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        document.cookie = 'ct_token=; path=/; max-age=0';
        setState({ user: null, loading: false });
      });
    return () => { cancelled = true; };
  }, []);

  const storeTokens = useCallback((res: AuthResponse) => {
    localStorage.setItem('access_token', res.access_token);
    localStorage.setItem('refresh_token', res.refresh_token);
    document.cookie = `ct_token=${res.access_token}; path=/; max-age=31536000; SameSite=Lax`;
    setState({ user: res.user, loading: false });
    return res.user;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password });
    return storeTokens(res);
  }, [storeTokens]);

  const register = useCallback(async (full_name: string, email: string, password: string) => {
    const res = await api.post<AuthResponse>('/api/v1/auth/register', { full_name, email, password });
    return storeTokens(res);
  }, [storeTokens]);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      api.post('/api/v1/auth/logout', { refresh_token: refreshToken }).catch(() => {});
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    document.cookie = 'ct_token=; path=/; max-age=0';
    setState({ user: null, loading: false });
  }, []);

  const setUser = useCallback((user: User | null) => {
    setState((s) => ({ ...s, user }));
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
