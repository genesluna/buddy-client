import { isAxiosError } from 'axios';

export function hasApiFieldError(error: unknown, field: string): boolean {
  if (!isAxiosError(error)) return false;
  const errors = (error.response?.data as { errors?: unknown } | undefined)?.errors;
  return (
    Array.isArray(errors) &&
    errors.some((item) => (item as { field?: unknown } | null)?.field === field)
  );
}
