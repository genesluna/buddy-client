import { CurrentAccount, ProfileType } from './model';

const PROFILE_TYPES: ProfileType[] = ['USER', 'SHELTER'];

function hasProfile(account: CurrentAccount, type: ProfileType): boolean {
  return account.profiles.some((profile) => profile.profileType === type);
}

export function isShelterOnly(account: CurrentAccount): boolean {
  return hasProfile(account, 'SHELTER') && !hasProfile(account, 'USER');
}

export function missingProfileTypes(account: CurrentAccount): ProfileType[] {
  return PROFILE_TYPES.filter((type) => !hasProfile(account, type));
}

export function choosesProfileAfterLogin(account: CurrentAccount): boolean {
  return account.isVerified && account.profiles.length === 0;
}

export function canChooseProfile(account: CurrentAccount): boolean {
  return account.isVerified && missingProfileTypes(account).length > 0;
}
