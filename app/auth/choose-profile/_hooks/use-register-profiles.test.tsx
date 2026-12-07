import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import MockAdapter from 'axios-mock-adapter';
import { ReactNode } from 'react';
import type { CurrentAccount, ProfileResponse } from '@/app/_entities/auth';
import { AUTH_QUERY_KEYS } from '@/app/_entities/auth';

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';
import { RegisterProfilesVariables, useRegisterProfiles } from './use-register-profiles';

const USER: ProfileResponse = { name: 'Fulano', description: null, profileType: 'USER' };
const SHELTER: ProfileResponse = { name: 'Patinhas', description: null, profileType: 'SHELTER' };

function makeAccount(profiles: ProfileResponse[] = []): CurrentAccount {
  return { accountId: 'acc-1', email: 'fulano@example.com', isVerified: true, profiles };
}

const BOTH: RegisterProfilesVariables = {
  accountId: 'acc-1',
  profiles: [
    { profileType: 'USER', name: 'Fulano' },
    { profileType: 'SHELTER', name: 'Patinhas' },
  ],
};

const ONLY_USER: RegisterProfilesVariables = {
  accountId: 'acc-1',
  profiles: [{ profileType: 'USER', name: 'Fulano' }],
};

describe('useRegisterProfiles', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;
  let events: string[];

  beforeEach(() => {
    localStorage.clear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    events = [];
    const cancelQueries = queryClient.cancelQueries.bind(queryClient);
    jest.spyOn(queryClient, 'cancelQueries').mockImplementation((...args) => {
      events.push('cancel /me');
      return cancelQueries(...args);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  type Reply = [number, unknown?];

  function replyMe(me: Reply[], postFailures: Partial<Record<string, Reply>> = {}) {
    let call = 0;
    mock.onGet('/auth/me').reply(() => {
      events.push('GET /auth/me');
      const response = me[Math.min(call, me.length - 1)];
      call += 1;
      return response;
    });
    mock.onPost('/profiles/register').reply((config) => {
      const { profileType } = JSON.parse(config.data);
      events.push(`POST /profiles/register ${profileType}`);
      return postFailures[profileType] ?? [201];
    });
  }

  function renderRegister() {
    return renderHook(() => useRegisterProfiles(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });
  }

  function postedBodies() {
    return mock.history.post.map((request) => JSON.parse(request.data));
  }

  it('reads /me, posts and reads /me again, cancelling /me before each read', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount([USER])]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
      kind: 'done',
      created: ['USER'],
      existing: [],
    });

    expect(events).toEqual([
      'cancel /me',
      'GET /auth/me',
      'POST /profiles/register USER',
      'cancel /me',
      'GET /auth/me',
    ]);
    expect(postedBodies()).toEqual([{ accountId: 'acc-1', name: 'Fulano', profileType: 'USER' }]);
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toEqual(makeAccount([USER]));
    expect(JSON.parse(localStorage.getItem('buddy_session') ?? 'null')).toEqual(
      makeAccount([USER])
    );
  });

  it('posts USER before SHELTER', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount([USER, SHELTER])]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(BOTH)).resolves.toEqual({
      kind: 'done',
      created: ['USER', 'SHELTER'],
      existing: [],
    });

    expect(postedBodies().map((body) => body.profileType)).toEqual(['USER', 'SHELTER']);
  });

  it('skips a type the account already has', async () => {
    replyMe([[200, makeAccount([SHELTER])], [200, makeAccount([USER, SHELTER])]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(BOTH)).resolves.toEqual({
      kind: 'done',
      created: ['USER'],
      existing: ['SHELTER'],
    });

    expect(postedBodies().map((body) => body.profileType)).toEqual(['USER']);
  });

  it('does not read /me again when every type already exists', async () => {
    replyMe([[200, makeAccount([USER])]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
      kind: 'done',
      created: [],
      existing: ['USER'],
    });

    expect(mock.history.post).toHaveLength(0);
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(1);
  });

  it('ends without posting when /me answers that there is no session', async () => {
    replyMe([[401]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
      kind: 'session-ended',
    });

    expect(mock.history.post).toHaveLength(0);
  });

  it('ends without posting when /me now belongs to another account', async () => {
    replyMe([[200, { ...makeAccount([USER]), accountId: 'acc-2' }]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
      kind: 'session-ended',
    });

    expect(mock.history.post).toHaveLength(0);
  });

  it('stops without posting when /me fails before the save', async () => {
    replyMe([[500]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toMatchObject({
      kind: 'failed',
      created: [],
      existing: [],
      failed: 'USER',
      error: { response: { status: 500 } },
    });

    expect(mock.history.post).toHaveLength(0);
  });

  it('fails at once instead of pausing when the browser is offline before the save', async () => {
    mock.onGet('/auth/me').networkError();
    onlineManager.setOnline(false);
    const { result } = renderRegister();

    try {
      await expect(result.current.mutateAsync(ONLY_USER)).resolves.toMatchObject({
        kind: 'failed',
        failed: 'USER',
        error: { message: 'Network Error' },
      });
    } finally {
      onlineManager.setOnline(true);
    }

    expect(mock.history.post).toHaveLength(0);
  });

  it('is done and marks /me stale when the browser goes offline after the post', async () => {
    mock.onGet('/auth/me').replyOnce(200, makeAccount());
    mock.onGet('/auth/me').networkError();
    mock.onPost('/profiles/register').reply(() => {
      onlineManager.setOnline(false);
      return [201];
    });
    const { result } = renderRegister();

    try {
      await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
        kind: 'done',
        created: ['USER'],
        existing: [],
      });
    } finally {
      onlineManager.setOnline(true);
    }

    expect(queryClient.getQueryState(['auth', 'me'])?.isInvalidated).toBe(true);
  });

  it('marks /me stale when the read after the post still lacks the new profile', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount()]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toMatchObject({ kind: 'done' });

    expect(queryClient.getQueryState(['auth', 'me'])?.isInvalidated).toBe(true);
  });

  it('runs two saves of the same tab one after the other', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount([USER])]]);
    const { result } = renderRegister();

    await Promise.all([
      result.current.mutateAsync(ONLY_USER),
      result.current.mutateAsync(ONLY_USER),
    ]);

    expect(events).toEqual([
      'cancel /me',
      'GET /auth/me',
      'POST /profiles/register USER',
      'cancel /me',
      'GET /auth/me',
      'cancel /me',
      'GET /auth/me',
    ]);
  });

  it('reports the failed type and reads /me again when the second post fails', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount([USER])]], {
      SHELTER: [400, { errors: [{ field: 'name' }] }],
    });
    const { result } = renderRegister();

    const outcome = await result.current.mutateAsync(BOTH);

    expect(outcome).toMatchObject({
      kind: 'failed',
      created: ['USER'],
      existing: [],
      failed: 'SHELTER',
      error: { response: { status: 400 } },
    });
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(2);
  });

  it('stops at the first failed post and does not read /me again', async () => {
    replyMe([[200, makeAccount()]], { USER: [500] });
    const { result } = renderRegister();

    const outcome = await result.current.mutateAsync(BOTH);

    expect(outcome).toMatchObject({ kind: 'failed', created: [], failed: 'USER' });
    expect(postedBodies().map((body) => body.profileType)).toEqual(['USER']);
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(1);
  });

  it('reports a network error on a post as a failure', async () => {
    replyMe([[200, makeAccount()]]);
    mock.onPost('/profiles/register').networkError();
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toMatchObject({
      kind: 'failed',
      failed: 'USER',
      error: { message: 'Network Error' },
    });
  });

  it('is still done when /me fails after the post, and marks /me stale without reading it', async () => {
    replyMe([[200, makeAccount()], [500]]);
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(ONLY_USER)).resolves.toEqual({
      kind: 'done',
      created: ['USER'],
      existing: [],
    });

    expect(queryClient.getQueryState(AUTH_QUERY_KEYS.me())?.isInvalidated).toBe(true);
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(2);
  });

  it('reads /me again after the post even when the page is gone', async () => {
    replyMe([[200, makeAccount()], [200, makeAccount([USER])]]);
    let releasePost: () => void;
    const postHeld = new Promise<void>((resolve) => {
      releasePost = resolve;
    });
    mock.onPost('/profiles/register').reply(async () => {
      await postHeld;
      return [201];
    });
    const { result, unmount } = renderRegister();

    const saving = result.current.mutateAsync(ONLY_USER);
    await waitFor(() => expect(mock.history.post).toHaveLength(1));
    unmount();
    releasePost!();

    await expect(saving).resolves.toMatchObject({ kind: 'done', created: ['USER'] });
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(2);
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toEqual(makeAccount([USER]));
  });

  it('keeps the created profile when a later post fails with an error that is not from the API', async () => {
    const failure = new Error('boom');
    replyMe([[200, makeAccount()], [200, makeAccount([USER])]]);
    mock.onPost('/profiles/register').reply((config) => {
      const { profileType } = JSON.parse(config.data);
      events.push(`POST /profiles/register ${profileType}`);
      if (profileType === 'SHELTER') throw failure;
      return [201];
    });
    const { result } = renderRegister();

    await expect(result.current.mutateAsync(BOTH)).resolves.toEqual({
      kind: 'failed',
      created: ['USER'],
      existing: [],
      failed: 'SHELTER',
      error: failure,
    });
    expect(events.filter((event) => event === 'GET /auth/me')).toHaveLength(2);
  });
});
