import type { CurrentAccount, ProfileResponse } from '@/app/_entities/auth';
import { resolveHeaderAccount } from './header-account';

const USER: ProfileResponse = { name: 'Maria', description: null, profileType: 'USER' };
const SHELTER: ProfileResponse = { name: 'Abrigo Luz', description: null, profileType: 'SHELTER' };

function account(profiles: ProfileResponse[], isVerified = true): CurrentAccount {
  return { accountId: 'acc-1', email: 'maria@example.com', isVerified, profiles };
}

describe('resolveHeaderAccount', () => {
  it('is pending while the session is unknown and there is no copy', () => {
    expect(
      resolveHeaderAccount({ status: 'unknown', account: null, provisionalAccount: null })
    ).toEqual({ kind: 'pending' });
  });

  it('is anonymous when the session is anonymous, even with a stale copy', () => {
    expect(
      resolveHeaderAccount({
        status: 'anonymous',
        account: null,
        provisionalAccount: account([USER]),
      })
    ).toEqual({ kind: 'anonymous' });
  });

  it('uses the copy while /me is loading', () => {
    expect(
      resolveHeaderAccount({
        status: 'unknown',
        account: null,
        provisionalAccount: account([SHELTER]),
      })
    ).toEqual({ kind: 'account', canChooseProfile: true });
  });

  it('uses the copy when /me fails', () => {
    expect(
      resolveHeaderAccount({
        status: 'error',
        account: null,
        provisionalAccount: account([USER, SHELTER]),
      })
    ).toEqual({ kind: 'account', canChooseProfile: false });
  });

  it('prefers the /me account over the copy', () => {
    expect(
      resolveHeaderAccount({
        status: 'authenticated',
        account: account([USER, SHELTER]),
        provisionalAccount: account([SHELTER]),
      })
    ).toEqual({ kind: 'account', canChooseProfile: false });
  });

  it('hides the profile choice from an unverified account', () => {
    expect(
      resolveHeaderAccount({
        status: 'authenticated',
        account: account([], false),
        provisionalAccount: null,
      })
    ).toEqual({ kind: 'account', canChooseProfile: false });
  });
});
