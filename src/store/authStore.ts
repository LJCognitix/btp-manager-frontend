import { useState, useCallback } from 'react';
import type { AuthUser } from '../types';
import { authService } from '../services/authService';
import { clearToken } from '../services/api';

// Lightweight auth store for when switching from Supabase to custom backend.
// Currently the app uses AuthContext (Supabase). This store is the drop-in
// replacement to use once the Express backend is live.
//
// Usage after backend migration:
//   Replace <AuthProvider> in main.tsx with this store + a context wrapper.

export interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

export function createAuthStore() {
  let state: AuthState = { user: null, loading: false, error: null };
  const listeners: Set<() => void> = new Set();

  const notify = () => listeners.forEach(fn => fn());

  const setState = (patch: Partial<AuthState>) => {
    state = { ...state, ...patch };
    notify();
  };

  const getState = () => state;

  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  const login = async (email: string, password: string) => {
    setState({ loading: true, error: null });
    try {
      const { user } = await authService.login({ email, password });
      setState({ user, loading: false });
    } catch (err: any) {
      setState({ loading: false, error: err.message });
      throw err;
    }
  };

  const register = async (email: string, password: string, fullName: string, companyName: string) => {
    setState({ loading: true, error: null });
    try {
      const { user } = await authService.register({ email, password, fullName, companyName });
      setState({ user, loading: false });
    } catch (err: any) {
      setState({ loading: false, error: err.message });
      throw err;
    }
  };

  const logout = () => {
    clearToken();
    authService.logout();
    setState({ user: null, loading: false, error: null });
  };

  const hydrate = async () => {
    setState({ loading: true });
    try {
      const user = await authService.me();
      setState({ user, loading: false });
    } catch {
      setState({ user: null, loading: false });
    }
  };

  return { getState, subscribe, login, register, logout, hydrate };
}

export const authStore = createAuthStore();

// React hook to consume the auth store
export function useAuthStore() {
  const [, forceUpdate] = useState(0);

  const subscribe = useCallback(() => {
    return authStore.subscribe(() => forceUpdate(n => n + 1));
  }, []);

  useState(subscribe);

  return {
    ...authStore.getState(),
    login: authStore.login,
    register: authStore.register,
    logout: authStore.logout,
    hydrate: authStore.hydrate,
  };
}
