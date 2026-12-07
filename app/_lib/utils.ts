import { SearchParams } from '@/app/_types/props';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import imageHosts from './image-hosts.json';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// The next/image loader also calls encodeURIComponent, which throws on a lone surrogate that new URL accepts.
export function isValidImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    encodeURIComponent(url);
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && imageHosts.includes(parsed.hostname);
  } catch {
    return false;
  }
}

// new Date('YYYY-MM-DD') reads the date as UTC midnight, which is the previous day in Brazil.
function parseLocalDate(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 ? date : null;
}

function completedMonthsSince(birth: Date): number {
  const today = new Date();
  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 +
    today.getMonth() -
    birth.getMonth();
  if (today.getDate() < birth.getDate()) {
    months--;
  }
  return Math.max(months, 0);
}

export function calculateAgeFromBirthDate(
  birthDate: string | null | undefined
): number | null {
  const birth = parseLocalDate(birthDate);
  return birth ? Math.floor(completedMonthsSince(birth) / 12) : null;
}

export function birthDateToHumanReadableAge(
  birthDate: string | null | undefined
): string {
  const birth = parseLocalDate(birthDate);
  if (!birth) return '';

  const months = completedMonthsSince(birth);
  if (months === 0) return 'Menos de 1 mês de idade';
  if (months === 1) return '1 mês de idade';
  if (months < 12) return `${months} meses de idade`;

  const years = Math.floor(months / 12);
  return `${years} ano${years > 1 ? 's' : ''} de idade`;
}

export function buildSearchParamsPath(
  path: string,
  searchParams: SearchParams
) {
  const urlSearchParams = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value) {
      urlSearchParams.append(key, value);
    }
  });

  if (urlSearchParams.toString() === '') {
    return path + '?';
  }

  return path + '?' + urlSearchParams.toString();
}

export function pickPetFilters(
  searchParams: Record<string, string | string[] | undefined>
): SearchParams {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  return {
    species: first(searchParams.species),
    gender: first(searchParams.gender),
    ageRange: first(searchParams.ageRange),
    weightRange: first(searchParams.weightRange),
  };
}
