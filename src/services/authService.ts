import { api, setToken, clearToken } from './api';
import type { AuthUser, LoginPayload, RegisterPayload } from '../types';

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/login', payload);
    setToken(res.token);
    return res;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/register', payload);
    setToken(res.token);
    return res;
  },

  async me(): Promise<AuthUser> {
    return api.get<AuthUser>('/auth/me');
  },

  logout(): void {
    clearToken();
  },
};
