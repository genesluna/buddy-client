'use client';

import RetryError from '@/app/_components/ui/retry-error';
import ScreenSkeleton from '@/app/_components/ui/screen-skeleton';
import { useSession } from '@/app/_entities/auth';
import { petQueries } from '@/app/_entities/pet/queries';
import { useQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import { resolveAdoptionState } from '../_config/adoption-state';
import AdoptionNotice from './adoption-notice';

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
      return <ScreenSkeleton />;
    case 'pet-error':
      return (
        <RetryError
          title='Não conseguimos carregar este pet'
          onRetry={() => void petQuery.refetch()}
        />
      );
    case 'not-found':
      return notFound();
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
