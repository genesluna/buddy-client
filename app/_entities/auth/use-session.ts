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

  if (copy.kind === 'unknown') return { status: 'unknown', account: null, refetch };
  if (query.data) return { status: 'authenticated', account: query.data, refetch };
  if (query.data === null) return { status: 'anonymous', account: null, refetch };
  if (copy.kind === 'none') return { status: 'anonymous', account: null, refetch };
  if (query.isError) return { status: 'error', account: null, refetch };

  return { status: 'unknown', account: null, refetch };
}
