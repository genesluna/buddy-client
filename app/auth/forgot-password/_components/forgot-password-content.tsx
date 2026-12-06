'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EnvelopeSimple, PaperPlaneTilt, SignIn } from '@phosphor-icons/react';
import { AxiosError } from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/app/_components/ui/input-group';
import { useForgotPassword } from '../_hooks/use-forgot-password';
import {
  forgotPasswordSchema,
  ForgotPasswordFormData,
} from '../_config/forgot-password-schema';

export default function ForgotPasswordContent() {
  const [isSent, setIsSent] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const { mutate: requestReset, isPending } = useForgotPassword({
    onSuccess: () => {
      setIsSent(true);
    },
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 429) {
        setApiError('Muitas tentativas. Aguarde antes de tentar novamente.');
      } else {
        setApiError('Não foi possível enviar o link. Tente novamente.');
      }
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<ForgotPasswordFormData>({
    mode: 'onBlur',
    resolver: zodResolver(forgotPasswordSchema),
  });

  function handleRequest(data: ForgotPasswordFormData) {
    setApiError(null);
    requestReset({ email: data.email });
  }

  const emailRegister = register('email');

  if (isSent) {
    return (
      <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
        <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
          Confira seu email
        </h1>
        <p className='mt-2 text-content-300'>
          Se este email tiver cadastro, enviamos um link para criar uma nova
          senha. Olhe também a caixa de spam.
        </p>
        <Button asChild className='mt-8 w-full lg:w-72'>
          <Link href='/auth/login'>
            <SignIn size={28} />
            Ir para o login
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
        Esqueceu a senha?
      </h1>
      <p className='mt-2 text-content-300'>
        Digite o email da sua conta. Enviamos um link para você criar uma nova
        senha.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(handleRequest)}
        className='mt-8 flex w-full flex-col gap-8 [&>*:has([data-slot=field-error])]:-mb-4'
      >
        <Field className='w-full'>
          <InputGroup>
            <InputGroupAddon>
              <EnvelopeSimple size={28} className='text-content-200/75' />
            </InputGroupAddon>
            <InputGroupInput
              id='email'
              placeholder='Seu email'
              type='email'
              autoComplete='email'
              disabled={isPending}
              {...emailRegister}
              onChange={(e) => {
                if (apiError) setApiError(null);
                emailRegister.onChange(e);
              }}
              aria-invalid={!!errors.email?.message}
            />
          </InputGroup>
          <FieldError>{errors.email?.message}</FieldError>
        </Field>

        {apiError && (
          <p className='text-center text-sm text-error lg:text-left' role='alert' aria-live='polite'>
            {apiError}
          </p>
        )}

        <Button
          type='submit'
          className='w-full lg:w-72'
          isLoading={isPending}
          disabled={!isValid || isPending}
        >
          <PaperPlaneTilt size={28} />
          Enviar link
        </Button>
      </form>
    </div>
  );
}
