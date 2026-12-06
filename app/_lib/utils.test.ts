import {
  buildSearchParamsPath,
  isValidImageUrl,
  pickPetFilters,
} from './utils';

describe('pickPetFilters', () => {
  it('keeps the first value of a repeated query key', () => {
    expect(
      pickPetFilters({ species: ['Cão', 'Gato'], gender: 'Fêmea' })
    ).toEqual({
      species: 'Cão',
      gender: 'Fêmea',
      ageRange: undefined,
      weightRange: undefined,
    });
  });

  it('drops keys that are not pet filters, so they never reach the API', () => {
    const filters = pickPetFilters({
      species: 'Gato',
      page: '2',
      utm_source: 'x',
    });

    expect(buildSearchParamsPath('', filters)).toBe(
      `?${new URLSearchParams({ species: 'Gato' })}`
    );
  });
});

describe('isValidImageUrl', () => {
  it.each([
    'https://res.cloudinary.com/demo/image/upload/lupita.jpg',
    '  https://res.cloudinary.com/demo/image/upload/lupita.jpg  ',
  ])('accepts the Cloudinary https url %p', (url) => {
    expect(isValidImageUrl(url)).toBe(true);
  });

  it.each([
    null,
    undefined,
    '',
    '   ',
    'string',
    'not a url',
    'http://res.cloudinary.com/demo/image/upload/lupita.jpg',
    'https://example.com/lupita.jpg',
    'https://res.cloudinary.com.example.com/lupita.jpg',
    '//res.cloudinary.com/demo/image/upload/lupita.jpg',
    '/lupita.jpg',
    'https://res.cloudinary.com/demo/image/upload/lupita\uD800.jpg',
  ])('rejects %p', (url) => {
    expect(isValidImageUrl(url)).toBe(false);
  });
});
