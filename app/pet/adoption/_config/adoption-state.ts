import { isShelterOnly, type Session } from '@/app/_entities/auth';
import { Pet } from '@/app/_entities/pet/model';

export type AdoptionState =
  | 'skeleton'
  | 'pet-error'
  | 'not-found'
  | 'session-error'
  | 'sign-in'
  | 'shelter'
  | 'verify-email'
  | 'coming-soon';

interface AdoptionStateInput {
  pet: Pet | null | undefined;
  petStatus: 'pending' | 'error' | 'success';
  session: Pick<Session, 'status' | 'account'>;
}

export function resolveAdoptionState({
  pet,
  petStatus,
  session,
}: AdoptionStateInput): AdoptionState {
  if ((pet === undefined && petStatus === 'pending') || session.status === 'unknown') {
    return 'skeleton';
  }
  if (pet === undefined) {
    return 'pet-error';
  }
  if (pet === null) {
    return 'not-found';
  }
  if (session.status === 'error') {
    return 'session-error';
  }
  if (session.status === 'anonymous' || !session.account) {
    return 'sign-in';
  }
  if (isShelterOnly(session.account)) {
    return 'shelter';
  }
  if (!session.account.isVerified) {
    return 'verify-email';
  }
  return 'coming-soon';
}

export function petPhrases(pet: Pet | null | undefined): {
  ofPet: string;
  toPet: string;
} {
  const name = pet?.name?.trim();
  if (!name) {
    return { ofPet: 'deste pet', toPet: 'o pet' };
  }
  const feminine = pet?.gender === 'Fêmea';
  return {
    ofPet: `${feminine ? 'da' : 'do'} ${name}`,
    toPet: `${feminine ? 'a' : 'o'} ${name}`,
  };
}
