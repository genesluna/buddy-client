import api from '@/app/_lib/api/axios-instance';
import { queryOptions } from '@tanstack/react-query';
import { TermsVersion } from './model';
import { TERMS_QUERY_KEYS } from './query-keys';

async function fetchActiveTerms(): Promise<TermsVersion> {
  const { data } = await api.get<TermsVersion>('/terms/active');

  return data;
}

export const termsQueries = {
  active: () =>
    queryOptions({
      queryKey: TERMS_QUERY_KEYS.active(),
      queryFn: fetchActiveTerms,
    }),
};
