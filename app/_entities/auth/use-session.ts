'use client';

import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { CurrentAccount } from './model';
import { authQueries } from './queries';
import {
  getSessionCopyServerSnapshot,
  getSessionCopySnapshot,
  subscribeSessionCopy,
} from './session-copy';

export type SessionStatus = 'unknown' | 'anonymous' | 'authenticated' | 'error';

export interface Session {
  status: SessionStatus;
  account: CurrentAccount | null;
  provisionalAccount: CurrentAccount | null;
  refetch: () => void;
}

export function useSession(): Session {
  const copy = useSyncExternalStore(
    subscribeSessionCopy,
    getSessionCopySnapshot,
    getSessionCopyServerSnapshot
  );

  const query = useQuery({ ...authQueries.me(), enabled: copy.kind === 'copy' });
  const refetch = () => {
    void query.refetch();
  };
  const provisionalAccount = copy.kind === 'copy' ? copy.account : null;
  const session = (status: SessionStatus, account: CurrentAccount | null = null): Session => ({
    status,
    account,
    provisionalAccount,
    refetch,
  });

  if (copy.kind === 'unknown') return session('unknown');
  if (query.data) return session('authenticated', query.data);
  if (query.data === null) return session('anonymous');
  if (copy.kind === 'none') return session('anonymous');
  if (query.isError) return session('error');

  return session('unknown');
}
