import { CurrentAccount, ProfileResponse } from './model';
import {
  canChooseProfile,
  choosesProfileAfterLogin,
  isShelterOnly,
  missingProfileTypes,
} from './profiles';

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

describe('missingProfileTypes', () => {
  it.each([
    ['no profile', [], ['USER', 'SHELTER']],
    ['only USER', ['USER'], ['SHELTER']],
    ['only SHELTER', ['SHELTER'], ['USER']],
    ['USER and SHELTER', ['SHELTER', 'USER'], []],
    ['only an unknown type', ['MODERATOR'], ['USER', 'SHELTER']],
  ])('returns the types the account lacks for %s', (_label, types, expected) => {
    expect(missingProfileTypes(accountWith(types))).toEqual(expected);
  });
});

describe('choosesProfileAfterLogin', () => {
  it('is true for a verified account without a profile', () => {
    expect(choosesProfileAfterLogin(accountWith([]))).toBe(true);
  });

  it('is false for an unverified account without a profile', () => {
    expect(choosesProfileAfterLogin({ ...accountWith([]), isVerified: false })).toBe(false);
  });

  it('is false for an account with one profile', () => {
    expect(choosesProfileAfterLogin(accountWith(['SHELTER']))).toBe(false);
  });
});

describe('canChooseProfile', () => {
  it('is false for an unverified account missing a type', () => {
    expect(canChooseProfile({ ...accountWith([]), isVerified: false })).toBe(false);
  });

  it('is false for a verified account with no missing type', () => {
    expect(canChooseProfile(accountWith(['USER', 'SHELTER']))).toBe(false);
  });

  it('is true for a verified account missing one type', () => {
    expect(canChooseProfile(accountWith(['USER']))).toBe(true);
  });

  it('is true for a verified account missing both types', () => {
    expect(canChooseProfile(accountWith([]))).toBe(true);
  });
});
