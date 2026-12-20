import { api, ApiError } from '@/lib/api';

import type { ChangePasswordInput, LoginInput, LoginResult, Me } from './types';

export async function fetchMe(): Promise<Me | null> {
  try {
    return await api.get<Me>('/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const login = (input: LoginInput) => api.post<LoginResult>('/auth/login', input);

export const logout = () => api.post<void>('/auth/logout');

export const changePassword = (input: ChangePasswordInput) =>
  api.post<void>('/auth/change-password', input);
