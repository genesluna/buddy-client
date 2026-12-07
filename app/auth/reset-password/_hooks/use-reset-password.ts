'use client';

import { useMutation } from '@tanstack/react-query';
import { resetPassword } from '@/app/_entities/account/mutations';
import { ResetPasswordRequest } from '@/app/_entities/account/model';

interface UseResetPasswordOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useResetPassword(options?: UseResetPasswordOptions) {
  return useMutation({
    mutationFn: (data: ResetPasswordRequest) => resetPassword(data),
    onSuccess: () => {
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}
