'use client';

import {
  Envelope,
  LockSimple,
  Phone,
  UserPlus,
} from '@phosphor-icons/react/dist/ssr';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/app/_components/ui/button';
import { Checkbox } from '@/app/_components/ui/checkbox';
import { Field, FieldError } from '@/app/_components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/app/_components/ui/input-group';
import { useRegister } from '../_hooks/use-register';
import { useForm, Controller } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AxiosError } from 'axios';
import {
  formatPhoneNumber,
  registerSchema,
  RegisterFormData,
} from '../_config/register-schema';
import Link from 'next/link';
import TermsDialog from './terms-dialog';

function isEmailError(data: unknown): boolean {
  const errors = (data as { errors?: unknown } | undefined)?.errors;
  return (
    Array.isArray(errors) &&
    errors.some((item) => (item as { field?: unknown } | null)?.field === 'email')
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);

  const { mutate: registerMutate, isPending } = useRegister({
    onSuccess: (data) => {
      const encodedEmail = encodeURIComponent(data.email);
      router.push(`/auth/verification-pending?email=${encodedEmail}`);
    },
    onError: (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 400 && isEmailError(error.response.data)) {
          setApiError('Email já em uso.');
        } else if (error.response?.status === 400) {
          setApiError('Dados inválidos. Verifique os campos.');
        } else if (error.response?.status === 429) {
          setApiError('Muitas tentativas. Aguarde antes de tentar novamente.');
        } else {
          setApiError('Erro ao criar conta. Tente novamente.');
        }
      } else {
        setApiError('Erro ao criar conta. Tente novamente.');
      }
    },
  });

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm<RegisterFormData>({
    mode: 'onBlur',
    criteriaMode: 'all',
    resolver: zodResolver(registerSchema),
    defaultValues: {
      termsOfUserConsent: false,
    },
  });

  function handleRegister(data: RegisterFormData) {
    setApiError(null);
    registerMutate({
      email: data.email,
      phoneNumber: data.phoneNumber,
      password: data.password,
      termsOfUserConsent: data.termsOfUserConsent,
    });
  }

  function clearApiError() {
    if (apiError) {
      setApiError(null);
    }
  }

  const emailRegister = register('email');
  const phoneRegister = register('phoneNumber');
  const passwordRegister = register('password');
  const confirmPasswordRegister = register('confirmPassword');

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleRegister)}
      className='mt-8 flex w-full max-w-[467px] flex-col gap-4 lg:gap-8 lg:[&>*:has([data-slot=field-error])]:-mb-4'
    >
      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <Envelope size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='email'
            placeholder='Email'
            type='email'
            autoComplete='email'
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
            <Phone size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='phone-number'
            placeholder='Telefone com DDD'
            type='tel'
            autoComplete='tel'
            disabled={isPending}
            {...phoneRegister}
            onChange={(e) => {
              clearApiError();
              e.target.value = formatPhoneNumber(e.target.value);
              phoneRegister.onChange(e);
            }}
            aria-invalid={!!errors.phoneNumber?.message}
          />
        </InputGroup>
        <FieldError>{errors.phoneNumber?.message}</FieldError>
      </Field>
      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <LockSimple size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='password'
            placeholder='Senha (6-16 caracteres)'
            type='password'
            autoComplete='new-password'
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
      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <LockSimple size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='confirm-password'
            placeholder='Confirme a senha'
            type='password'
            autoComplete='new-password'
            disabled={isPending}
            {...confirmPasswordRegister}
            onChange={(e) => {
              clearApiError();
              confirmPasswordRegister.onChange(e);
            }}
            aria-invalid={!!errors.confirmPassword?.message}
          />
        </InputGroup>
        <FieldError>{errors.confirmPassword?.message}</FieldError>
      </Field>

      <div className='flex flex-col gap-1'>
        <div className='flex items-start gap-3'>
          <Controller
            name='termsOfUserConsent'
            control={control}
            render={({ field }) => (
              <Checkbox
                id='terms'
                checked={field.value}
                onCheckedChange={(checked) => {
                  clearApiError();
                  field.onChange(checked === true);
                }}
                onBlur={field.onBlur}
                ref={field.ref}
                disabled={isPending}
                aria-invalid={!!errors.termsOfUserConsent}
                aria-labelledby='terms-text'
                className='mt-0.5'
              />
            )}
          />
          <p
            id='terms-text'
            className='text-sm text-content-300'
            // Keeps the focus on the checkbox: its blur would show the terms error, the
            // centered form would move up and the click would land outside the text.
            onMouseDown={(e) => e.preventDefault()}
          >
            <label htmlFor='terms' className='cursor-pointer'>
              Li e aceito os
            </label>{' '}
            <TermsDialog />{' '}
            e a{' '}
            <Link
              href='/privacy-policy'
              className='text-brand-600 underline hover:text-brand-400'
              target='_blank'
              rel='noopener noreferrer'
              prefetch={false}
            >
              Política de Privacidade
            </Link>
          </p>
        </div>
        <FieldError className='ms-7'>{errors.termsOfUserConsent?.message}</FieldError>
      </div>

      {apiError && (
        <p className='text-center text-sm text-error lg:text-left' role='alert' aria-live='polite'>
          {apiError}
        </p>
      )}

      <div className='flex flex-col items-center gap-4 lg:items-start'>
        <Button
          type='submit'
          aria-label='Criar conta'
          className='w-full lg:w-72'
          isLoading={isPending}
          disabled={!isValid || isPending}
        >
          <UserPlus size={28} />
          Criar conta
        </Button>
        <Button
          type='button'
          aria-label='Já tenho uma conta'
          className='mb-10 w-full lg:mb-auto lg:w-72'
          disabled={isPending}
          onClick={() => {
            if (!isPending) {
              router.push('/auth/login');
            }
          }}
          variant='outline'
        >
          Já tenho uma conta
        </Button>
      </div>
    </form>
  );
}
