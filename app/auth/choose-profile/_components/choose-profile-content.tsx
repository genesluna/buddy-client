'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import RetryError from '@/app/_components/ui/retry-error';
import ScreenSkeleton from '@/app/_components/ui/screen-skeleton';
import { useSession } from '@/app/_entities/auth';
import { withRedirect } from '@/app/_lib/safe-redirect';
import {
  ChooseProfileState,
  isSettledState,
  resolveChooseProfileState,
} from '../_config/choose-profile-state';
import ChooseProfileForm from './choose-profile-form';

export default function ChooseProfileContent({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const session = useSession();
  const current = resolveChooseProfileState(session);
  const [settled, setSettled] = useState<ChooseProfileState | null>(null);

  if (settled === null && isSettledState(current)) {
    setSettled(current);
  }
  const state = settled ?? current;

  useEffect(() => {
    if (state.kind === 'sign-in') {
      router.replace(withRedirect('/auth/login', redirectTo));
    } else if (state.kind === 'leave') {
      router.replace(redirectTo);
    }
  }, [state, redirectTo, router]);

  switch (state.kind) {
    case 'session-error':
      return (
        <RetryError title='Não conseguimos confirmar a sua conta' onRetry={session.refetch} />
      );
    case 'form':
      return (
        <ChooseProfileForm
          accountId={state.accountId}
          types={state.types}
          redirectTo={redirectTo}
        />
      );
    default:
      return <ScreenSkeleton />;
  }
}
