'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FloppyDisk, LockSimple } from '@phosphor-icons/react';
import { AxiosError } from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/app/_components/ui/input-group';
import { useResetPassword } from '../_hooks/use-reset-password';
import {
  resetPasswordSchema,
  ResetPasswordFormData,
} from '../_config/reset-password-schema';

type ApiError = 'expired' | 'rejected' | 'tooMany' | 'generic';

const API_ERROR_MESSAGES: Record<ApiError, string> = {
  expired: 'Este link venceu ou já foi usado.',
  rejected: 'A API recusou a senha. Confira as regras acima.',
  tooMany: 'Muitas tentativas. Aguarde antes de tentar novamente.',
  generic: 'Não foi possível salvar a nova senha. Tente novamente.',
};

function toApiError(error: Error): ApiError {
  if (!(error instanceof AxiosError)) return 'generic';
  switch (error.response?.status) {
    case 404:
      return 'expired';
    case 400:
      return 'rejected';
    case 429:
      return 'tooMany';
    default:
      return 'generic';
  }
}

export default function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  if (!token) {
    return (
      <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
        <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
          Link inválido
        </h1>
        <p className='mt-2 text-content-300'>
          Este link não funciona. Peça um novo link para criar a sua senha.
        </p>
        <Button asChild className='mt-8 w-full lg:w-72'>
          <Link href='/auth/forgot-password'>Pedir novo link</Link>
        </Button>
      </div>
    );
  }

  return <ResetPasswordForm token={token} />;
}

function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const { mutate: savePassword, isPending, isSuccess } = useResetPassword({
    onSuccess: () => {
      toast.success('Senha alterada. Entre com a nova senha.', {
        id: 'reset-password',
      });
      router.replace('/auth/login');
    },
    onError: (error) => {
      setApiError(toApiError(error));
    },
  });

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors, isValid, touchedFields },
  } = useForm<ResetPasswordFormData>({
    mode: 'onBlur',
    resolver: zodResolver(resetPasswordSchema),
  });

  function handleSave(data: ResetPasswordFormData) {
    setApiError(null);
    savePassword({ token, newPassword: data.newPassword });
  }

  const newPasswordRegister = register('newPassword', {
    onBlur: () => {
      if (touchedFields.confirmPassword) trigger('confirmPassword');
    },
  });
  const confirmPasswordRegister = register('confirmPassword');

  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
        Crie uma nova senha
      </h1>
      <p className='mt-2 text-content-300'>
        A senha precisa ter de 6 a 16 caracteres, com letra maiúscula, letra
        minúscula, número e símbolo.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(handleSave)}
        className='mt-8 flex w-full flex-col gap-8 [&>*:has([data-slot=field-error])]:-mb-4'
      >
        <Field className='w-full'>
          <InputGroup>
            <InputGroupAddon>
              <LockSimple size={28} className='text-content-200/75' />
            </InputGroupAddon>
            <InputGroupInput
              id='newPassword'
              placeholder='Nova senha'
              type='password'
              autoComplete='new-password'
              disabled={isPending || isSuccess}
              {...newPasswordRegister}
              onChange={(e) => {
                if (apiError) setApiError(null);
                newPasswordRegister.onChange(e);
              }}
              aria-invalid={!!errors.newPassword?.message}
            />
          </InputGroup>
          <FieldError>{errors.newPassword?.message}</FieldError>
        </Field>
        <Field className='w-full'>
          <InputGroup>
            <InputGroupAddon>
              <LockSimple size={28} className='text-content-200/75' />
            </InputGroupAddon>
            <InputGroupInput
              id='confirmPassword'
              placeholder='Confirme a nova senha'
              type='password'
              autoComplete='new-password'
              disabled={isPending || isSuccess}
              {...confirmPasswordRegister}
              onChange={(e) => {
                if (apiError) setApiError(null);
                confirmPasswordRegister.onChange(e);
              }}
              aria-invalid={!!errors.confirmPassword?.message}
            />
          </InputGroup>
          <FieldError>{errors.confirmPassword?.message}</FieldError>
        </Field>

        {apiError && (
          <p className='text-center text-sm text-error lg:text-left' role='alert' aria-live='polite'>
            {API_ERROR_MESSAGES[apiError]}
            {apiError === 'expired' && (
              <>
                {' '}
                <Link href='/auth/forgot-password' className='font-semibold underline'>
                  Pedir novo link
                </Link>
              </>
            )}
          </p>
        )}

        <Button
          type='submit'
          className='w-full lg:w-72'
          isLoading={isPending}
          disabled={!isValid || isPending || isSuccess}
        >
          <FloppyDisk size={28} />
          Salvar nova senha
        </Button>
      </form>
    </div>
  );
}
