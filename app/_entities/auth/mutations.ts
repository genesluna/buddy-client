import api, { runSessionTransition } from '@/app/_lib/api/axios-instance';
import { AuthRequest, AuthResponse } from './model';

export async function login(credentials: AuthRequest): Promise<AuthResponse> {
  const response = await runSessionTransition(() =>
    api.post<AuthResponse>('/auth/login', credentials)
  );
  return response.data;
}

export async function logout(): Promise<void> {
  await runSessionTransition(() => api.post('/auth/logout'));
}
