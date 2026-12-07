'use client';

import { useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout } from './mutations';
import { useRouter } from 'next/navigation';
import { AxiosError } from 'axios';
import { reportError } from '@/app/_lib/error-reporting';
import { AUTH_MUTATION_KEYS, AUTH_QUERY_KEYS } from './query-keys';
import { clearSessionCopy } from './session-copy';

interface UseLogoutOptions {
  redirectTo?: string;
  onError?: (error: AxiosError) => void;
}

export function useLogout(options?: UseLogoutOptions) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.redirectTo, options?.onError]);

  async function endLocalSession() {
    await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEYS.me() });
    clearSessionCopy();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me(), null);
    if (optionsRef.current?.redirectTo) {
      router.push(optionsRef.current.redirectTo);
    }
  }

  return useMutation({
    mutationKey: AUTH_MUTATION_KEYS.logout,
    mutationFn: logout,
    networkMode: 'always',
    onMutate: () => queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEYS.me() }),
    onSuccess: endLocalSession,
    onError: async (error: AxiosError) => {
      reportError(error, {
        source: 'useLogout',
        message: 'Logout API failed, proceeding with local logout (fail-safe)',
        status: error.response?.status,
      });
      await endLocalSession();
      optionsRef.current?.onError?.(error);
    },
  });
}
