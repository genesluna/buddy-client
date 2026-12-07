'use client';

import { Button } from '@/app/_components/ui/button';
import { useSession } from '@/app/_entities/auth';
import { petQueries } from '@/app/_entities/pet/queries';
import { useQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { resolveAdoptionState } from '../_config/adoption-state';
import AdoptionNotice from './adoption-notice';
import AdoptionSkeleton from './adoption-skeleton';

interface RetryErrorProps {
  title: string;
  onRetry: () => void;
}

function RetryError({ title, onRetry }: RetryErrorProps) {
  return (
    <div
      className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'
      role='alert'
    >
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>{title}</h1>
      <p className='mt-2 text-content-300'>
        Pode ser a conexão ou uma falha nossa. Tente de novo em instantes.
      </p>
      <Button type='button' className='mt-8 w-full lg:w-72' onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}

export default function AdoptionGate({ petId }: { petId: string }) {
  const petQuery = useQuery(petQueries.detail(petId));
  const session = useSession();

  const state = resolveAdoptionState({
    pet: petQuery.data,
    petStatus: petQuery.status,
    session,
  });

  switch (state) {
    case 'skeleton':
      return <AdoptionSkeleton />;
    case 'pet-error':
      return (
        <RetryError
          title='Não conseguimos carregar este pet'
          onRetry={() => void petQuery.refetch()}
        />
      );
    case 'not-found':
      notFound();
    case 'session-error':
      return (
        <RetryError
          title='Não conseguimos confirmar a sua conta'
          onRetry={session.refetch}
        />
      );
    default:
      return (
        <AdoptionNotice
          state={state}
          pet={petQuery.data ?? null}
          account={session.account}
          petId={petId}
        />
      );
  }
}
