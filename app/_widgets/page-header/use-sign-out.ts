'use client';

import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'sonner';
import { AUTH_MUTATION_KEYS, useLogout } from '@/app/_entities/auth';

export const SIGN_OUT_FAILED =
  'Não foi possível encerrar a sessão no servidor. Quando a conexão voltar, entre e saia de novo.';

function serverMayKeepSession(error: unknown): boolean {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return status !== 401 && status !== 403;
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const logout = useLogout({
    redirectTo: '/',
    onError: (error) => {
      if (serverMayKeepSession(error)) {
        toast.error(SIGN_OUT_FAILED, { id: 'sign-out-failed' });
      }
    },
  });
  const isSigningOut = useIsMutating({ mutationKey: AUTH_MUTATION_KEYS.logout }) > 0;

  const signOut = () => {
    if (queryClient.isMutating({ mutationKey: AUTH_MUTATION_KEYS.logout }) === 0) {
      logout.mutate();
    }
  };

  return { signOut, isSigningOut };
}
