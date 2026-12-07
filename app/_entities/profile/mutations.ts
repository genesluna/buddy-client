import api from '@/app/_lib/api/axios-instance';
import { ProfileRequest } from './model';

export async function registerProfile(request: ProfileRequest): Promise<void> {
  await api.post('/profiles/register', request);
}
