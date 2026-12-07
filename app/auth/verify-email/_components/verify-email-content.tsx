'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowClockwise, SignIn } from '@phosphor-icons/react';
import { Button } from '@/app/_components/ui/button';
import { useConfirmEmail } from '../_hooks/use-confirm-email';
import { AxiosError } from 'axios';

type VerificationStatus = 'loading' | 'success' | 'error';

const TOKEN_PATTERN = /^[a-zA-Z0-9_.-]+$/;
const MAX_TOKEN_LENGTH = 512;

function isValidTokenFormat(token: string): boolean {
  return token.length > 0 && token.length <= MAX_TOKEN_LENGTH && TOKEN_PATTERN.test(token);
}

export default function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const hasAttemptedRef = useRef(false);

  const [status, setStatus] = useState<VerificationStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [canRetry, setCanRetry] = useState(false);

  const { mutate: confirmEmail } = useConfirmEmail({
    onSuccess: () => {
      setStatus('success');
    },
    onError: (error) => {
      setStatus('error');
      const response = error instanceof AxiosError ? error.response : undefined;
      if (response?.status === 400 || response?.status === 404) {
        setErrorMessage('Link inválido ou expirado.');
      } else if (response?.status === 429) {
        setErrorMessage('Muitas tentativas. Aguarde antes de tentar novamente.');
      } else {
        setErrorMessage('Não foi possível verificar o email.');
        // The API spends the token before anything else can fail, so a retry after any
        // server response would always get 404.
        setCanRetry(!response);
      }
    },
  });

  useEffect(() => {
    if (hasAttemptedRef.current) {
      return;
    }

    if (!token) {
      setStatus('error');
      setErrorMessage('Token de verificação não encontrado.');
      return;
    }

    if (!isValidTokenFormat(token)) {
      setStatus('error');
      setErrorMessage('Formato de token inválido.');
      return;
    }

    hasAttemptedRef.current = true;
    confirmEmail({ token });
  }, [token, confirmEmail]);

  function handleRetry() {
    if (!token) return;
    setCanRetry(false);
    setStatus('loading');
    confirmEmail({ token });
  }

  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      {status === 'loading' && (
        <>
          <div
            className='mb-6 h-16 w-16 animate-spin rounded-full border-4 border-solid border-brand-600 border-e-transparent'
            role='status'
          >
            <span className='sr-only'>Verificando...</span>
          </div>
          <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
            Verificando seu email...
          </h1>
          <p className='mt-2 text-content-300'>
            Aguarde enquanto confirmamos seu email.
          </p>
        </>
      )}

      {status === 'success' && (
        <>
          <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
            Email verificado!
          </h1>
          <p className='mt-2 text-content-300'>
            Sua conta foi verificada com sucesso. Você já pode fazer login.
          </p>
          <Button
            type='button'
            aria-label='Ir para login'
            className='mt-8 w-full lg:w-72'
            onClick={() => router.replace('/auth/login')}
          >
            <SignIn size={28} />
            Ir para login
          </Button>
        </>
      )}

      {status === 'error' && (
        <>
          <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
            Erro na verificação
          </h1>
          <p className='mt-2 text-content-300'>{errorMessage}</p>
          {canRetry && (
            <Button type='button' className='mt-8 w-full lg:w-72' onClick={handleRetry}>
              <ArrowClockwise size={28} />
              Tentar novamente
            </Button>
          )}
          <Button
            type='button'
            aria-label='Ir para login'
            className={canRetry ? 'mt-4 w-full lg:w-72' : 'mt-8 w-full lg:w-72'}
            variant={canRetry ? 'outline' : 'default'}
            onClick={() => router.replace('/auth/login')}
          >
            <SignIn size={28} />
            Ir para login
          </Button>
        </>
      )}
    </div>
  );
}
