import { CurrentAccount, ProfileResponse } from './model';
import { isShelterOnly } from './profiles';

function accountWith(types: string[]): CurrentAccount {
  return {
    accountId: 'acc-1',
    email: 'a@example.com',
    isVerified: true,
    profiles: types.map(
      (profileType) => ({ name: profileType, description: null, profileType }) as ProfileResponse
    ),
  };
}

describe('isShelterOnly', () => {
  it.each([
    ['an empty list', [], false],
    ['only USER', ['USER'], false],
    ['only SHELTER', ['SHELTER'], true],
    ['USER and SHELTER', ['USER', 'SHELTER'], false],
    ['an unknown type', ['MODERATOR'], false],
    ['SHELTER and an unknown type', ['SHELTER', 'MODERATOR'], true],
  ])('returns the right answer for %s', (_label, types, expected) => {
    expect(isShelterOnly(accountWith(types))).toBe(expected);
  });
});
