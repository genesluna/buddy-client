'use client';

import { useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login, AuthRequest, authQueries, AUTH_QUERY_KEYS } from '@/app/_entities/auth';

export class SessionNotConfirmedError extends Error {
  constructor() {
    super('The session could not be confirmed after login');
    this.name = 'SessionNotConfirmedError';
  }
}

interface UseLoginOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useLogin(options?: UseLoginOptions) {
  const queryClient = useQueryClient();

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.onSuccess, options?.onError]);

  return useMutation({
    mutationFn: async (credentials: AuthRequest) => {
      await login(credentials);
      await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEYS.me() });
      let account;
      try {
        account = await queryClient.fetchQuery({ ...authQueries.me(), staleTime: 0 });
      } catch {
        throw new SessionNotConfirmedError();
      }
      if (!account) throw new SessionNotConfirmedError();
      return account;
    },
    onSuccess: () => {
      optionsRef.current?.onSuccess?.();
    },
    onError: (error: Error) => {
      optionsRef.current?.onError?.(error);
    },
  });
}
