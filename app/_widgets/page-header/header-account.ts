import { canChooseProfile, type Session } from '@/app/_entities/auth';

export type HeaderAccount =
  | { kind: 'pending' }
  | { kind: 'anonymous' }
  | { kind: 'account'; canChooseProfile: boolean };

export function resolveHeaderAccount(
  session: Pick<Session, 'status' | 'account' | 'provisionalAccount'>
): HeaderAccount {
  if (session.status === 'anonymous') return { kind: 'anonymous' };

  const account = session.account ?? session.provisionalAccount;
  if (account) return { kind: 'account', canChooseProfile: canChooseProfile(account) };

  if (session.status === 'unknown') return { kind: 'pending' };
  return { kind: 'anonymous' };
}

export function currentPath(): string {
  return window.location.pathname + window.location.search;
}
