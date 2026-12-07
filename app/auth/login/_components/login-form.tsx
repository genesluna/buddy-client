'use client';

import {
  EnvelopeIcon,
  LockSimpleIcon,
  SignInIcon,
} from '@phosphor-icons/react/dist/ssr';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/app/_components/ui/input-group';
import { choosesProfileAfterLogin } from '@/app/_entities/auth';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { useLogin } from '../_hooks/use-login';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { string, z } from 'zod';
import { useState } from 'react';
import { AxiosError } from 'axios';

const loginSchema = z.object({
  email: string().trim().toLowerCase().email('Insira um email válido'),
  password: string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres')
    .max(16, 'A senha deve ter no máximo 16 caracteres'),
});

type LoginData = z.infer<typeof loginSchema>;

interface LoginFormProps {
  redirectTo?: string;
}

export default function LoginForm({ redirectTo = '/' }: LoginFormProps) {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);

  const { mutate: loginMutate, isPending } = useLogin({
    onSuccess: (account) => {
      router.replace(
        choosesProfileAfterLogin(account)
          ? withRedirect('/auth/choose-profile', redirectTo)
          : redirectTo
      );
    },
    onError: (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          setApiError('Email ou senha inválidos');
        } else if (error.response?.status === 403) {
          setApiError('Esta conta não está ativa.');
        } else if (error.response?.status === 429) {
          setApiError('Muitas tentativas. Aguarde antes de tentar novamente.');
        } else {
          setApiError('Erro ao fazer login. Tente novamente.');
        }
      } else {
        setApiError('Erro ao fazer login. Tente novamente.');
      }
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginData>({
    mode: 'onBlur',
    criteriaMode: 'all',
    resolver: zodResolver(loginSchema),
  });

  function handleLogin(data: LoginData) {
    setApiError(null);
    loginMutate(data);
  }

  function clearApiError() {
    if (apiError) {
      setApiError(null);
    }
  }

  const emailRegister = register('email');
  const passwordRegister = register('password');

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleLogin)}
      className='mt-8 flex w-full max-w-[467px] flex-col gap-4 lg:gap-8 lg:[&>*:has([data-slot=field-error])]:-mb-4'
    >
      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <EnvelopeIcon size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='email'
            placeholder='Email'
            type='email'
            autoComplete='email'
            autoCapitalize='none'
            autoCorrect='off'
            spellCheck={false}
            disabled={isPending}
            {...emailRegister}
            onChange={(e) => {
              clearApiError();
              emailRegister.onChange(e);
            }}
            aria-invalid={!!errors.email?.message}
          />
        </InputGroup>
        <FieldError>{errors.email?.message}</FieldError>
      </Field>
      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <LockSimpleIcon size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='password'
            placeholder='Senha'
            type='password'
            autoComplete='current-password'
            disabled={isPending}
            {...passwordRegister}
            onChange={(e) => {
              clearApiError();
              passwordRegister.onChange(e);
            }}
            aria-invalid={!!errors.password?.message}
          />
        </InputGroup>
        <FieldError>{errors.password?.message}</FieldError>
      </Field>

      {apiError && (
        <p className='text-center text-sm text-error lg:text-left' role='alert' aria-live='polite'>
          {apiError}
        </p>
      )}

      <div className='flex flex-col items-center justify-center gap-4 lg:flex-row'>
        <Button
          aria-label='Entrar'
          type='submit'
          className='w-full xl:w-40'
          isLoading={isPending}
          disabled={!isValid || isPending}
        >
          <SignInIcon size={28} />
          Entrar
        </Button>
        <Button
          type='button'
          className='w-full xl:w-72'
          disabled={isPending}
          onClick={() => {
            if (!isPending) {
              router.push('/auth/forgot-password');
            }
          }}
          variant='outline'
        >
          Esqueci a senha
        </Button>
      </div>
      <Button
        type='button'
        className='mb-10 w-full lg:mb-auto xl:w-72'
        disabled={isPending}
        onClick={() => {
          if (!isPending) {
            router.push('/auth/register');
          }
        }}
        variant='outline'
      >
        Criar conta
      </Button>
    </form>
  );
}
