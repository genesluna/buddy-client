'use client';

import { ArrowLeftIcon, SignInIcon } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/app/_components/ui/button';
import { requestEmailVerification } from '@/app/_entities/account';
import type { CurrentAccount } from '@/app/_entities/auth';
import { Pet } from '@/app/_entities/pet/model';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdoptionState, petPhrases } from '../_config/adoption-state';

type NoticeState = Extract<AdoptionState, 'sign-in' | 'verify-email' | 'shelter' | 'coming-soon'>;

interface AdoptionNoticeProps {
  state: NoticeState;
  pet: Pet | null;
  account: CurrentAccount | null;
  petId: string;
}

function adoptionPath(petId: string) {
  return `/pet/adoption?${new URLSearchParams({ id: petId })}`;
}

function ResendLinkButton({ email }: { email: string }) {
  const [apiError, setApiError] = useState<string | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: () => requestEmailVerification({ email }),
    onSuccess: () => {
      toast.success(`Enviamos um novo link para ${email}.`, {
        id: 'adoption-resend-verification',
      });
    },
    onError: (error) => {
      setApiError(
        error instanceof AxiosError && error.response?.status === 429
          ? 'Muitas tentativas. Aguarde antes de tentar novamente.'
          : 'Erro ao reenviar email. Tente novamente.'
      );
    },
  });

  return (
    <>
      {apiError && (
        <p className='mt-8 text-center text-sm text-error lg:text-left' role='alert' aria-live='polite'>
          {apiError}
        </p>
      )}
      <Button
        type='button'
        aria-label='Enviar novo link'
        className={apiError ? 'mt-4 w-full lg:w-72' : 'mt-8 w-full lg:w-72'}
        isLoading={isPending}
        disabled={isPending}
        onClick={() => {
          setApiError(null);
          mutate();
        }}
      >
        Enviar novo link
      </Button>
    </>
  );
}

export default function AdoptionNotice({ state, pet, account, petId }: AdoptionNoticeProps) {
  const { ofPet, toPet } = petPhrases(pet);
  const backButton = (className: string) => (
    <Button asChild variant='outline' className={className}>
      <Link href={`/pet/details?${new URLSearchParams({ id: petId })}`}>
        <ArrowLeftIcon size={28} />
        Voltar para {toPet}
      </Link>
    </Button>
  );

  const content = {
    'sign-in': {
      title: `Entre para pedir a adoção ${ofPet}`,
      text: 'Para pedir uma adoção, você precisa entrar na sua conta. Assim o abrigo sabe quem está pedindo e consegue falar com você.',
      action: (
        <Button asChild className='mt-8 w-full lg:w-72'>
          <Link href={withRedirect('/auth/login', adoptionPath(petId))} replace>
            <SignInIcon size={28} />
            Entrar
          </Link>
        </Button>
      ),
    },
    'verify-email': {
      title: 'Confirme seu email',
      text: `Enviamos um link para ${account?.email ?? 'o seu email'}. Abra o link e volte aqui para pedir a adoção ${ofPet}.`,
      action: account ? <ResendLinkButton email={account.email} /> : null,
    },
    shelter: {
      title: 'Perfis de abrigo não pedem adoção',
      text: 'Para adotar, crie também um perfil de adotante nesta conta.',
      action: (
        <div className='mt-8 flex w-full flex-col items-center gap-4 lg:items-start'>
          <Button asChild className='w-full lg:w-72'>
            <Link
              href={withRedirect('/auth/choose-profile', adoptionPath(petId))}
              replace
            >
              Criar perfil de adotante
            </Link>
          </Button>
          {backButton('w-full lg:w-72')}
        </div>
      ),
    },
    'coming-soon': {
      title: `Adoção ${ofPet}`,
      text: 'O pedido de adoção pelo site ainda não está disponível. Quando estiver, ele vai ficar nesta página.',
      action: backButton('mt-8 w-full lg:w-72'),
    },
  }[state];

  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>{content.title}</h1>
      <p className='mt-2 text-content-300'>{content.text}</p>
      {content.action}
    </div>
  );
}
