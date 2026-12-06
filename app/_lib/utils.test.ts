import {
  birthDateToHumanReadableAge,
  buildSearchParamsPath,
  calculateAgeFromBirthDate,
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

describe('birth date helpers', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 5, 12));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs in the Brazilian time zone', () => {
    expect(new Date(2026, 11, 5).getTimezoneOffset()).toBe(180);
  });

  it('reads the birth date as a local date, so the age goes up on the birthday', () => {
    expect(calculateAgeFromBirthDate('2020-12-06')).toBe(5);
    expect(calculateAgeFromBirthDate('2020-12-05')).toBe(6);
  });

  it.each([
    ['2026-12-06', 'Menos de 1 mês de idade'],
    ['2026-11-06', 'Menos de 1 mês de idade'],
    ['2026-11-05', '1 mês de idade'],
    ['2026-09-05', '3 meses de idade'],
    ['2026-01-05', '11 meses de idade'],
    ['2025-12-05', '1 ano de idade'],
    ['2024-12-05', '2 anos de idade'],
    ['2020-12-05T00:00:00', '6 anos de idade'],
  ])('describes the birth date %s as %p', (birthDate, expected) => {
    expect(birthDateToHumanReadableAge(birthDate)).toBe(expected);
  });

  it.each([null, undefined, '', 'abc', '2020-02-31'])(
    'returns no age text for %p',
    (birthDate) => {
      expect(birthDateToHumanReadableAge(birthDate)).toBe('');
      expect(calculateAgeFromBirthDate(birthDate)).toBeNull();
    }
  );

  it('counts a full month only when the day of the month is reached', () => {
    jest.setSystemTime(new Date(2026, 1, 28, 12));
    expect(birthDateToHumanReadableAge('2026-01-31')).toBe('Menos de 1 mês de idade');

    jest.setSystemTime(new Date(2025, 1, 28, 12));
    expect(birthDateToHumanReadableAge('2024-02-29')).toBe('11 meses de idade');
  });
});

