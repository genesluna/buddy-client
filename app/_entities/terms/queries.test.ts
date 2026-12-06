import { QueryClient } from '@tanstack/react-query';
import MockAdapter from 'axios-mock-adapter';
import { TermsVersion } from './model';

jest.mock('../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../_lib/api/axios-instance';
import { termsQueries } from './queries';

const terms: TermsVersion = {
  termsVersionId: 'b3d561cd-5aa3-4f23-a249-27da927d8e61',
  versionTag: 'v1',
  content: 'Termos de Uso\n\n1. Primeira regra.',
  isActive: true,
  publicationDate: '2026-12-01',
};

describe('terms queries', () => {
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

  it('uses the terms active key', () => {
    expect(termsQueries.active().queryKey).toEqual(['terms', 'active']);
  });

  it('returns the active terms from GET /terms/active', async () => {
    mock.onGet('/terms/active').reply(200, terms);

    await expect(queryClient.fetchQuery(termsQueries.active())).resolves.toEqual(terms);
  });

  it.each([404, 500])('rejects when the API answers %i', async (status) => {
    mock.onGet('/terms/active').reply(status);

    await expect(queryClient.fetchQuery(termsQueries.active())).rejects.toMatchObject({
      response: { status },
    });
  });
});
