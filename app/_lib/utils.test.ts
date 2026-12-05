import { buildSearchParamsPath, pickPetFilters } from './utils';

describe('pickPetFilters', () => {
  it('keeps the first value of a repeated query key', () => {
    expect(pickPetFilters({ species: ['Cão', 'Gato'], gender: 'Fêmea' })).toEqual({
      species: 'Cão',
      gender: 'Fêmea',
      ageRange: undefined,
      weightRange: undefined,
    });
  });

  it('drops keys that are not pet filters, so they never reach the API', () => {
    const filters = pickPetFilters({ species: 'Gato', page: '2', utm_source: 'x' });

    expect(buildSearchParamsPath('', filters)).toBe(`?${new URLSearchParams({ species: 'Gato' })}`);
  });
});
