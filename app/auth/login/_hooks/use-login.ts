'use client';

import { useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login, reloadSession, AuthRequest, CurrentAccount } from '@/app/_entities/auth';

export class SessionNotConfirmedError extends Error {
  constructor() {
    super('The session could not be confirmed after login');
    this.name = 'SessionNotConfirmedError';
  }
}

interface UseLoginOptions {
  onSuccess?: (account: CurrentAccount) => void;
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
    mutationFn: async (credentials: AuthRequest): Promise<CurrentAccount> => {
      await login(credentials);
      let account: CurrentAccount | null;
      try {
        account = await reloadSession(queryClient);
      } catch {
        throw new SessionNotConfirmedError();
      }
      if (!account) throw new SessionNotConfirmedError();
      return account;
    },
    onSuccess: (account) => {
      optionsRef.current?.onSuccess?.(account);
    },
    onError: (error: Error) => {
      optionsRef.current?.onError?.(error);
    },
  });
}
