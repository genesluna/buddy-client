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

export function calculateAgeFromBirthDate(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();
  const monthDifference = today.getMonth() - birth.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age;
}

export function birthDateToHumanReadableAge(birthDate: string): string {
  const age = calculateAgeFromBirthDate(birthDate);
  return `${age} ano${age > 1 ? 's' : ''} de idade`;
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
