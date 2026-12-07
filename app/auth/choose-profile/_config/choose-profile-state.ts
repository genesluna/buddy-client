import { missingProfileTypes, type ProfileType, type Session } from '@/app/_entities/auth';

export type ChooseProfileState =
  | { kind: 'skeleton' }
  | { kind: 'session-error' }
  | { kind: 'sign-in' }
  | { kind: 'leave' }
  | { kind: 'form'; accountId: string; types: ProfileType[] };

export function resolveChooseProfileState(
  session: Pick<Session, 'status' | 'account'>
): ChooseProfileState {
  if (session.status === 'unknown') return { kind: 'skeleton' };
  if (session.status === 'error') return { kind: 'session-error' };
  if (session.status === 'anonymous' || !session.account) return { kind: 'sign-in' };
  if (!session.account.isVerified) return { kind: 'leave' };

  const types = missingProfileTypes(session.account);
  if (types.length === 0) return { kind: 'leave' };
  return { kind: 'form', accountId: session.account.accountId, types };
}

export function isSettledState(state: ChooseProfileState): boolean {
  return state.kind === 'form' || state.kind === 'leave' || state.kind === 'sign-in';
}
