import { CurrentAccount } from './model';

export function isShelterOnly(account: CurrentAccount): boolean {
  const has = (type: string) =>
    account.profiles.some((profile) => profile.profileType === type);

  return has('SHELTER') && !has('USER');
}
