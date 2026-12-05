import { QueryClient } from '@tanstack/react-query';
import MockAdapter from 'axios-mock-adapter';
import { Pet } from './model';

jest.mock('../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../_lib/api/axios-instance';
import { petQueries } from './queries';

const pet = {
  id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41',
  name: 'Lupita',
  birthDate: '2020-06-15',
  specie: 'Cão',
  gender: 'Fêmea',
  weight: 30,
  description: 'Cadela de porte médio',
  location: 'Maceió, AL',
  avatar: 'https://example.com/lupita.jpg',
  images: [{ imageUrl: 'https://example.com/lupita-1.jpg' }],
  shelterResponseCompact: { nameShelter: 'NEAFA', avatar: 'https://example.com/neafa.jpg' },
} as unknown as Pet;

const page = (number: number, totalPages: number) => ({
  size: 4,
  totalElements: totalPages * 4,
  totalPages,
  number,
});

describe('pet queries', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    mock = new MockAdapter(api);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    mock.restore();
    queryClient.clear();
  });

  describe('list', () => {
    it('sends the filters, the page, the page size and the sort as params', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] }, page: page(0, 1) });

      await queryClient.fetchInfiniteQuery(petQueries.list({ species: 'Cão', gender: 'Fêmea' }, 4));

      expect(mock.history.get[0].params).toEqual({
        species: 'Cão',
        gender: 'Fêmea',
        page: 0,
        size: 4,
        sort: 'createDate,asc',
      });
    });

    it('leaves empty filters out of the params', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] }, page: page(0, 1) });

      await queryClient.fetchInfiniteQuery(petQueries.list({ species: '', gender: undefined }, 4));

      expect(mock.history.get[0].params).toEqual({ page: 0, size: 4, sort: 'createDate,asc' });
    });

    it('builds the same key for no filters and for empty filters', () => {
      expect(petQueries.list({ species: '' }, 4).queryKey).toEqual(
        petQueries.list({}, 4).queryKey
      );
    });

    it('builds a different key when the page size changes', () => {
      expect(petQueries.list({}, 4).queryKey).not.toEqual(petQueries.list({}, 8).queryKey);
    });

    it('returns the page of pets and the next page number', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] }, page: page(0, 2) });

      const result = await queryClient.fetchInfiniteQuery(petQueries.list({}, 4));

      expect(result.pages[0]).toEqual({ data: [pet], currentPage: 0, nextPage: 1 });
    });

    it('returns no next page on the last page', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] }, page: page(1, 2) });

      const result = await queryClient.fetchInfiniteQuery({
        ...petQueries.list({}, 4),
        initialPageParam: 1,
      });

      expect(result.pages[0].nextPage).toBeNull();
    });

    it('returns an empty list when the API sends no _embedded', async () => {
      mock.onGet('/pets').reply(200, { page: page(0, 0) });

      const result = await queryClient.fetchInfiniteQuery(petQueries.list({}, 4));

      expect(result.pages[0].data).toEqual([]);
    });

    it('ends the pagination without throwing when the API sends no page', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] } });

      const result = await queryClient.fetchInfiniteQuery(petQueries.list({}, 4));

      expect(result.pages[0]).toEqual({ data: [pet], currentPage: 0, nextPage: null });
    });
  });

  describe('detail', () => {
    it('asks for the pet by id and returns it', async () => {
      mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] }, page: page(0, 1) });

      await expect(queryClient.fetchQuery(petQueries.detail(pet.id))).resolves.toEqual(pet);
      expect(mock.history.get[0].params).toEqual({ id: pet.id });
    });

    it('returns null when the API sends no _embedded', async () => {
      mock.onGet('/pets').reply(200, { page: page(0, 0) });

      await expect(queryClient.fetchQuery(petQueries.detail(pet.id))).resolves.toBeNull();
    });

    it('rejects when the API answers 400', async () => {
      mock.onGet('/pets').reply(400);

      await expect(queryClient.fetchQuery(petQueries.detail('abc'))).rejects.toMatchObject({
        response: { status: 400 },
      });
    });
  });
});
