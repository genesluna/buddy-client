'use client';

import { useMutation } from '@tanstack/react-query';
import { requestPasswordReset } from '@/app/_entities/account/mutations';
import { ForgotPasswordRequest } from '@/app/_entities/account/model';

interface UseForgotPasswordOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useForgotPassword(options?: UseForgotPasswordOptions) {
  return useMutation({
    mutationFn: (data: ForgotPasswordRequest) => requestPasswordReset(data),
    onSuccess: () => {
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}
