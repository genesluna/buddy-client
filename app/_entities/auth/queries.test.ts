import MockAdapter from 'axios-mock-adapter';
import { Query, QueryClient } from '@tanstack/react-query';
import { CurrentAccount } from './model';

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'fulano@example.com',
  isVerified: true,
  profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
};

const originalEnv = process.env;

let authQueries: typeof import('./queries').authQueries;
let reloadSession: typeof import('./queries').reloadSession;
let mockApi: MockAdapter;
let mockRefreshApi: MockAdapter;

function fetchMe(signal: AbortSignal = new AbortController().signal) {
  const queryFn = authQueries.me().queryFn as (context: {
    signal: AbortSignal;
  }) => Promise<CurrentAccount | null>;
  return queryFn({ signal });
}

beforeEach(async () => {
  jest.resetModules();
  process.env = { ...originalEnv, NEXT_PUBLIC_API_URL: 'http://localhost:3000' };
  localStorage.clear();

  const axiosModule = await import('@/app/_lib/api/axios-instance');
  mockApi = new MockAdapter(axiosModule.default);
  mockRefreshApi = new MockAdapter(axiosModule.refreshApi);
  ({ authQueries, reloadSession } = await import('./queries'));
});

afterEach(() => {
  mockApi.restore();
  mockRefreshApi.restore();
  process.env = originalEnv;
});

describe('authQueries.me', () => {
  it('uses the auth me key and fetches once per page load', () => {
    const options = authQueries.me();

    expect(options.queryKey).toEqual(['auth', 'me']);
    expect(options.retry).toBe(false);
    expect(options.staleTime).toBe(Infinity);
    expect(options.gcTime).toBe(Infinity);
  });

  it('writes the copy and returns the account on 200', async () => {
    mockApi.onGet('/auth/me').reply(200, account);

    await expect(fetchMe()).resolves.toEqual(account);
    expect(JSON.parse(localStorage.getItem('buddy_session')!)).toEqual(account);
  });

  it('returns null and clears the copy when /me, refresh and the repeated /me answer 401', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockApi.onGet('/auth/me').reply(401);
    mockRefreshApi.onPost('/auth/refresh').reply(401);

    await expect(fetchMe()).resolves.toBeNull();
    expect(localStorage.getItem('buddy_session')).toBeNull();
    expect(mockRefreshApi.history.post).toHaveLength(1);
    expect(mockApi.history.get).toHaveLength(2);
  });

  it('rejects without touching the copy when the request is cancelled', async () => {
    const stored = { ...account, email: 'antigo@example.com' };
    localStorage.setItem('buddy_session', JSON.stringify(stored));
    const controller = new AbortController();
    controller.abort();
    mockApi.onGet('/auth/me').reply(200, account);

    await expect(fetchMe(controller.signal)).rejects.toBeDefined();
    expect(JSON.parse(localStorage.getItem('buddy_session')!)).toEqual(stored);
    expect(mockApi.history.get).toHaveLength(0);
  });

  it('does not repeat /me nor touch the copy when cancelled while the refresh runs', async () => {
    const stored = { ...account, email: 'antigo@example.com' };
    localStorage.setItem('buddy_session', JSON.stringify(stored));
    let releaseRefresh: () => void;
    const refreshHeld = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });
    mockApi.onGet('/auth/me').reply(401);
    mockRefreshApi.onPost('/auth/refresh').reply(async () => {
      await refreshHeld;
      return [200, {}];
    });
    const controller = new AbortController();

    const request = fetchMe(controller.signal);
    await new Promise((resolve) => setTimeout(resolve, 0));
    controller.abort();
    releaseRefresh!();

    await expect(request).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    expect(mockApi.history.get).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('buddy_session')!)).toEqual(stored);
  });

  it('returns null and clears the copy on 403', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockApi.onGet('/auth/me').reply(403);

    await expect(fetchMe()).resolves.toBeNull();
    expect(localStorage.getItem('buddy_session')).toBeNull();
  });

  it('rejects and keeps the copy on 500', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockApi.onGet('/auth/me').reply(500);

    await expect(fetchMe()).rejects.toMatchObject({ response: { status: 500 } });
    expect(localStorage.getItem('buddy_session')).not.toBeNull();
  });

  it('rejects and keeps the copy when the refresh answers 429', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockApi.onGet('/auth/me').reply(401);
    mockRefreshApi.onPost('/auth/refresh').reply(429);

    await expect(fetchMe()).rejects.toMatchObject({ response: { status: 429 } });
    expect(localStorage.getItem('buddy_session')).not.toBeNull();
  });

  it('rejects and keeps the copy when the refresh has no network', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockApi.onGet('/auth/me').reply(401);
    mockRefreshApi.onPost('/auth/refresh').networkError();

    await expect(fetchMe()).rejects.toMatchObject({ message: 'Network Error' });
    expect(localStorage.getItem('buddy_session')).not.toBeNull();
  });

  it('returns the account with a single refresh when /me answers 401 and the refresh works', async () => {
    mockApi.onGet('/auth/me').replyOnce(401);
    mockApi.onGet('/auth/me').reply(200, account);
    mockRefreshApi.onPost('/auth/refresh').reply(200, {});

    await expect(fetchMe()).resolves.toEqual(account);
    expect(mockRefreshApi.history.post).toHaveLength(1);
  });

  it.each([
    ['an unverified account', { ...account, isVerified: false }, 'always'],
    ['a verified account', account, false],
    ['no session', null, false],
    ['no data yet', undefined, false],
  ])('refetches on window focus only for an unverified account: %s', (_label, data, expected) => {
    const refetchOnWindowFocus = authQueries.me().refetchOnWindowFocus as unknown as (
      query: Query<CurrentAccount | null>
    ) => boolean | 'always';

    expect(refetchOnWindowFocus({ state: { data } } as Query<CurrentAccount | null>)).toBe(
      expected
    );
  });
});

describe('reloadSession', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('cancels the /me in flight before fetching it again', async () => {
    const calls: string[] = [];
    jest.spyOn(queryClient, 'cancelQueries').mockImplementation(async () => {
      calls.push('cancel');
    });
    const fetchQuery = jest.spyOn(queryClient, 'fetchQuery').mockImplementation(async () => {
      calls.push('fetch');
      return account;
    });

    await reloadSession(queryClient);

    expect(calls).toEqual(['cancel', 'fetch']);
    expect(fetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ['auth', 'me'], staleTime: 0, networkMode: 'always' })
    );
  });

  it('fetches again even when the cache already has the account', async () => {
    queryClient.setQueryData(['auth', 'me'], { ...account, profiles: [] });
    mockApi.onGet('/auth/me').reply(200, account);

    await expect(reloadSession(queryClient)).resolves.toEqual(account);
    expect(queryClient.getQueryData(['auth', 'me'])).toEqual(account);
  });

  it('returns null without a session', async () => {
    mockApi.onGet('/auth/me').reply(403);

    await expect(reloadSession(queryClient)).resolves.toBeNull();
  });

  it('rejects on 500', async () => {
    mockApi.onGet('/auth/me').reply(500);

    await expect(reloadSession(queryClient)).rejects.toMatchObject({
      response: { status: 500 },
    });
  });
});
