import MockAdapter from 'axios-mock-adapter';
import { ProfileRequest } from './model';

jest.mock('../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../_lib/api/axios-instance';
import { registerProfile } from './mutations';

describe('registerProfile', () => {
  let mockApi: MockAdapter;

  const request: ProfileRequest = {
    accountId: 'acc-1',
    name: 'Patinhas',
    profileType: 'SHELTER',
  };

  beforeEach(() => {
    mockApi = new MockAdapter(api);
  });

  afterEach(() => {
    mockApi.restore();
  });

  it('posts exactly accountId, name and profileType', async () => {
    mockApi.onPost('/profiles/register').reply(201);

    await expect(registerProfile(request)).resolves.toBeUndefined();

    expect(mockApi.history.post).toHaveLength(1);
    expect(JSON.parse(mockApi.history.post[0].data)).toEqual({
      accountId: 'acc-1',
      name: 'Patinhas',
      profileType: 'SHELTER',
    });
  });

  it.each([400, 403])('rejects with the response on %i', async (status) => {
    mockApi.onPost('/profiles/register').reply(status, { errors: [] });

    await expect(registerProfile(request)).rejects.toMatchObject({
      response: { status },
    });
  });

  it('rejects on a network error', async () => {
    mockApi.onPost('/profiles/register').networkError();

    await expect(registerProfile(request)).rejects.toMatchObject({
      message: 'Network Error',
    });
  });
});
