import api from '@/app/_lib/api/axios-instance';
import { QueryClient, queryOptions } from '@tanstack/react-query';
import axios from 'axios';
import { CurrentAccount } from './model';
import { AUTH_QUERY_KEYS } from './query-keys';
import { clearSessionCopy, writeSessionCopy } from './session-copy';

async function fetchMe(signal?: AbortSignal): Promise<CurrentAccount | null> {
  try {
    const { data } = await api.get<CurrentAccount>('/auth/me', { signal });
    writeSessionCopy(data);
    return data;
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status === 401 || status === 403) {
      clearSessionCopy();
      return null;
    }
    throw error;
  }
}

export const authQueries = {
  me: () =>
    queryOptions({
      queryKey: AUTH_QUERY_KEYS.me(),
      queryFn: ({ signal }) => fetchMe(signal),
      retry: false,
      staleTime: Infinity,
      gcTime: Infinity,
      refetchOnWindowFocus: (query) =>
        query.state.data && !query.state.data.isVerified ? 'always' : false,
    }),
};

export async function reloadSession(queryClient: QueryClient): Promise<CurrentAccount | null> {
  await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEYS.me() });
  // Without 'always', a fetch that starts offline pauses before axios and its timeout.
  return queryClient.fetchQuery({ ...authQueries.me(), staleTime: 0, networkMode: 'always' });
}
