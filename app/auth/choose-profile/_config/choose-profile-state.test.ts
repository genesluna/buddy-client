import type { CurrentAccount, ProfileResponse } from '@/app/_entities/auth';
import { isSettledState, resolveChooseProfileState } from './choose-profile-state';

function makeAccount(overrides: Partial<CurrentAccount> = {}): CurrentAccount {
  return {
    accountId: 'acc-1',
    email: 'fulano@example.com',
    isVerified: true,
    profiles: [],
    ...overrides,
  };
}

const USER: ProfileResponse = { name: 'Fulano', description: null, profileType: 'USER' };
const SHELTER: ProfileResponse = { name: 'Patinhas', description: null, profileType: 'SHELTER' };

describe('resolveChooseProfileState', () => {
  it.each([
    ['unknown', { kind: 'skeleton' }],
    ['error', { kind: 'session-error' }],
    ['anonymous', { kind: 'sign-in' }],
  ] as const)('maps the %s session to %p', (status, expected) => {
    expect(resolveChooseProfileState({ status, account: null })).toEqual(expected);
  });

  it('asks to sign in when an authenticated session has no account', () => {
    expect(resolveChooseProfileState({ status: 'authenticated', account: null })).toEqual({
      kind: 'sign-in',
    });
  });

  it('leaves an unverified account without profiles', () => {
    expect(
      resolveChooseProfileState({
        status: 'authenticated',
        account: makeAccount({ isVerified: false }),
      })
    ).toEqual({ kind: 'leave' });
  });

  it('leaves an unverified shelter-only account', () => {
    expect(
      resolveChooseProfileState({
        status: 'authenticated',
        account: makeAccount({ isVerified: false, profiles: [SHELTER] }),
      })
    ).toEqual({ kind: 'leave' });
  });

  it('leaves an account that already has both types', () => {
    expect(
      resolveChooseProfileState({
        status: 'authenticated',
        account: makeAccount({ profiles: [USER, SHELTER] }),
      })
    ).toEqual({ kind: 'leave' });
  });

  it('offers both types, USER first, to an account without profiles', () => {
    expect(
      resolveChooseProfileState({ status: 'authenticated', account: makeAccount() })
    ).toEqual({ kind: 'form', accountId: 'acc-1', types: ['USER', 'SHELTER'] });
  });

  it('offers only USER to a shelter-only account', () => {
    expect(
      resolveChooseProfileState({
        status: 'authenticated',
        account: makeAccount({ profiles: [SHELTER] }),
      })
    ).toEqual({ kind: 'form', accountId: 'acc-1', types: ['USER'] });
  });

  it('offers only SHELTER to an account with USER', () => {
    expect(
      resolveChooseProfileState({
        status: 'authenticated',
        account: makeAccount({ profiles: [USER] }),
      })
    ).toEqual({ kind: 'form', accountId: 'acc-1', types: ['SHELTER'] });
  });
});

describe('isSettledState', () => {
  it.each([
    [{ kind: 'skeleton' }, false],
    [{ kind: 'session-error' }, false],
    [{ kind: 'sign-in' }, true],
    [{ kind: 'leave' }, true],
    [{ kind: 'form', accountId: 'acc-1', types: ['USER'] }, true],
  ] as const)('returns %p -> %p', (state, expected) => {
    expect(isSettledState(state as Parameters<typeof isSettledState>[0])).toBe(expected);
  });
});
