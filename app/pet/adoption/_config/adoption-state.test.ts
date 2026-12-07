import type { CurrentAccount, Session } from '@/app/_entities/auth';
import { Pet } from '@/app/_entities/pet/model';
import { petPhrases, resolveAdoptionState } from './adoption-state';

function makePet(overrides: Partial<Pet> = {}): Pet {
  return {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    name: 'Thor',
    birthDate: null,
    specie: 'Cão',
    gender: 'Macho',
    weight: 10,
    description: '',
    location: '',
    avatar: null,
    images: [],
    shelterResponseCompact: {} as Pet['shelterResponseCompact'],
    ...overrides,
  };
}

function makeAccount(overrides: Partial<CurrentAccount> = {}): CurrentAccount {
  return {
    accountId: 'account-1',
    email: 'fulano@example.com',
    isVerified: true,
    profiles: [],
    ...overrides,
  };
}

type SessionInput = Pick<Session, 'status' | 'account'>;

const unknownSession: SessionInput = { status: 'unknown', account: null };
const anonymousSession: SessionInput = { status: 'anonymous', account: null };
const errorSession: SessionInput = { status: 'error', account: null };
const authenticated = (account: CurrentAccount): SessionInput => ({
  status: 'authenticated',
  account,
});

const pet = makePet();

describe('resolveAdoptionState', () => {
  it('shows the skeleton while the pet loads without data', () => {
    expect(
      resolveAdoptionState({ pet: undefined, petStatus: 'pending', session: anonymousSession })
    ).toBe('skeleton');
  });

  it('shows the skeleton while the session is unknown, even with the pet loaded', () => {
    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: unknownSession })
    ).toBe('skeleton');
  });

  it('shows the skeleton when the pet failed but the session is still unknown', () => {
    expect(
      resolveAdoptionState({ pet: undefined, petStatus: 'error', session: unknownSession })
    ).toBe('skeleton');
  });

  it('shows the pet error when the pet failed without data', () => {
    expect(
      resolveAdoptionState({ pet: undefined, petStatus: 'error', session: anonymousSession })
    ).toBe('pet-error');
  });

  it('keeps the current state when a refetch fails with the pet in the cache', () => {
    expect(
      resolveAdoptionState({
        pet,
        petStatus: 'error',
        session: authenticated(makeAccount()),
      })
    ).toBe('coming-soon');
  });

  it('returns not-found when the API did not find the pet', () => {
    expect(
      resolveAdoptionState({ pet: null, petStatus: 'success', session: anonymousSession })
    ).toBe('not-found');
  });

  it('puts not-found before the session error', () => {
    expect(
      resolveAdoptionState({ pet: null, petStatus: 'success', session: errorSession })
    ).toBe('not-found');
  });

  it('shows the session error before sign-in', () => {
    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: errorSession })
    ).toBe('session-error');
  });

  it('asks to sign in when the session is anonymous', () => {
    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: anonymousSession })
    ).toBe('sign-in');
  });

  it('shows the shelter notice for a shelter-only account, even when unverified', () => {
    const account = makeAccount({
      isVerified: false,
      profiles: [{ name: 'Abrigo', description: null, profileType: 'SHELTER' }],
    });

    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: authenticated(account) })
    ).toBe('shelter');
  });

  it('does not treat an account with USER and SHELTER profiles as shelter-only', () => {
    const account = makeAccount({
      profiles: [
        { name: 'Abrigo', description: null, profileType: 'SHELTER' },
        { name: 'Fulano', description: null, profileType: 'USER' },
      ],
    });

    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: authenticated(account) })
    ).toBe('coming-soon');
  });

  it('asks to confirm the email for an unverified account without profiles', () => {
    expect(
      resolveAdoptionState({
        pet,
        petStatus: 'success',
        session: authenticated(makeAccount({ isVerified: false })),
      })
    ).toBe('verify-email');
  });

  it('shows coming-soon for a verified account without profiles', () => {
    expect(
      resolveAdoptionState({
        pet,
        petStatus: 'success',
        session: authenticated(makeAccount()),
      })
    ).toBe('coming-soon');
  });

  it('shows coming-soon for a verified account with a USER profile', () => {
    const account = makeAccount({
      profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
    });

    expect(
      resolveAdoptionState({ pet, petStatus: 'success', session: authenticated(account) })
    ).toBe('coming-soon');
  });
});

describe('petPhrases', () => {
  it('uses the masculine form for a male pet', () => {
    expect(petPhrases(makePet({ name: 'Thor', gender: 'Macho' }))).toEqual({
      ofPet: 'do Thor',
      toPet: 'o Thor',
    });
  });

  it('uses the feminine form for a female pet', () => {
    expect(petPhrases(makePet({ name: 'Mel', gender: 'Fêmea' }))).toEqual({
      ofPet: 'da Mel',
      toPet: 'a Mel',
    });
  });

  it('uses the masculine form for an unknown gender', () => {
    expect(petPhrases(makePet({ name: 'Bidu', gender: 'Outro' }))).toEqual({
      ofPet: 'do Bidu',
      toPet: 'o Bidu',
    });
  });

  it('trims the name', () => {
    expect(petPhrases(makePet({ name: '  Mel  ', gender: 'Fêmea' }))).toEqual({
      ofPet: 'da Mel',
      toPet: 'a Mel',
    });
  });

  it.each(['', '   '])('falls back to a generic phrase when the name is %p', (name) => {
    expect(petPhrases(makePet({ name, gender: 'Fêmea' }))).toEqual({
      ofPet: 'deste pet',
      toPet: 'o pet',
    });
  });

  it.each([null, undefined])('falls back to a generic phrase when the pet is %p', (value) => {
    expect(petPhrases(value)).toEqual({ ofPet: 'deste pet', toPet: 'o pet' });
  });
});
