import { apiClient, API_ENDPOINTS, setMemoryAccessToken } from './client';
import type { AuthSession, User } from '@/types/loadmind';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  organization?: string;
}

export interface AuthResponse {
  user: User;
  access_token?: string;
  token_type?: string;
}

export async function loginRequest(payload: LoginPayload): Promise<AuthSession> {
  const { data } = await apiClient.post<AuthResponse>(API_ENDPOINTS.auth.login, payload);
  if (data.access_token) {
    setMemoryAccessToken(data.access_token);
  }
  return {
    user: data.user,
    tokenType: 'bearer-memory',
    accessToken: data.access_token,
  };
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthSession> {
  const { data } = await apiClient.post<AuthResponse>(API_ENDPOINTS.auth.register, payload);
  if (data.access_token) {
    setMemoryAccessToken(data.access_token);
  }
  return {
    user: data.user,
    tokenType: 'bearer-memory',
    accessToken: data.access_token,
  };
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>(API_ENDPOINTS.auth.me);
  return data;
}

export async function forgotPasswordRequest(email: string): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>(API_ENDPOINTS.auth.forgotPassword, {
    email,
  });
  return data;
}

export async function logoutRequest(): Promise<void> {
  try {
    await apiClient.post(API_ENDPOINTS.auth.logout);
  } finally {
    setMemoryAccessToken(null);
  }
}
