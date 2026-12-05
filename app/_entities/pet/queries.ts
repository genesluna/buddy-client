import api from '@/app/_lib/api/axios-instance';
import { SearchParams } from '@/app/_types/props';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { Pet, PetInfiniteResponse, PetPage } from './model';
import { PET_QUERY_KEYS } from './query-keys';

interface PetListResponse {
  _embedded?: { pets: Pet[] };
  page?: PetPage;
}

function withoutEmptyFilters(filters: SearchParams): SearchParams {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value)
  ) as SearchParams;
}

async function fetchPetsPage(
  filters: SearchParams,
  pageParam: number,
  pageLimit: number
): Promise<PetInfiniteResponse> {
  const { data } = await api.get<PetListResponse>('/pets', {
    params: {
      ...filters,
      page: pageParam,
      size: pageLimit,
      sort: 'createDate,asc',
    },
  });

  const page = data.page;
  const nextPage =
    page && page.number + 1 < page.totalPages ? page.number + 1 : null;

  return {
    data: data._embedded?.pets ?? [],
    currentPage: page?.number ?? pageParam,
    nextPage,
  };
}

async function fetchPetById(id: string): Promise<Pet | null> {
  const { data } = await api.get<PetListResponse>('/pets', { params: { id } });

  return data._embedded?.pets[0] ?? null;
}

export const petQueries = {
  list: (filters: SearchParams, pageLimit: number) => {
    const activeFilters = withoutEmptyFilters(filters);

    return infiniteQueryOptions({
      queryKey: PET_QUERY_KEYS.list(activeFilters, pageLimit),
      queryFn: ({ pageParam }) =>
        fetchPetsPage(activeFilters, pageParam, pageLimit),
      initialPageParam: 0,
      getNextPageParam: (lastPage) => lastPage.nextPage,
    });
  },
  detail: (id: string) =>
    queryOptions({
      queryKey: PET_QUERY_KEYS.detail(id),
      queryFn: () => fetchPetById(id),
    }),
};
