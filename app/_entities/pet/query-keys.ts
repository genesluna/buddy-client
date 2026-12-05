import { SearchParams } from '@/app/_types/props';

export const PET_QUERY_KEYS = {
  all: ['pets'] as const,
  lists: () => [...PET_QUERY_KEYS.all, 'list'] as const,
  list: (filters: SearchParams, pageLimit: number) =>
    [...PET_QUERY_KEYS.all, 'list', filters, pageLimit] as const,
  details: () => [...PET_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...PET_QUERY_KEYS.all, 'detail', id] as const,
} as const;

export const PET_PUBLIC_QUERY_KEYS = PET_QUERY_KEYS.all;
