import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionNotConfirmedError, useLogin } from './use-login';
import * as authMutations from '../../../_entities/auth/mutations';
import { AuthResponse, CurrentAccount } from '../../../_entities/auth/model';
import { AxiosError } from 'axios';
import { ReactNode } from 'react';

const mockFetchMe = jest.fn<Promise<CurrentAccount | null>, []>();

jest.mock('../../../_entities/auth/mutations');
jest.mock('../../../_entities/auth/queries', () => ({
  authQueries: {
    me: () => ({ queryKey: ['auth', 'me'], queryFn: () => mockFetchMe() }),
  },
}));

const mockAuthMutations = authMutations as jest.Mocked<typeof authMutations>;

const account: CurrentAccount = {
  accountId: 'a1',
  email: 'test@test.com',
  isVerified: true,
  profiles: [{ name: 'Test', description: null, profileType: 'USER' }],
};

let queryClient: QueryClient;

function createWrapper() {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

const credentials = { email: 'test@test.com', password: 'password123' };

describe('useLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches /me after the login and only then calls onSuccess', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    const onSuccess = jest.fn(() => {
      expect(mockFetchMe).toHaveBeenCalledTimes(1);
    });
    mockFetchMe.mockResolvedValue(account);

    const { result } = renderHook(() => useLogin({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate(credentials);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockAuthMutations.login).toHaveBeenCalledWith(credentials);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(['auth', 'me'])).toEqual(account);
  });

  it.each([
    ['fails', () => mockFetchMe.mockRejectedValue(new AxiosError('Server error'))],
    ['returns null', () => mockFetchMe.mockResolvedValue(null)],
  ])('calls onError and not onSuccess when /me %s after the login', async (_label, setup) => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    setup();
    const onSuccess = jest.fn();
    const onError = jest.fn();

    const { result } = renderHook(() => useLogin({ onSuccess, onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate(credentials);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(onError).toHaveBeenCalledWith(expect.any(SessionNotConfirmedError));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('cancels a /me already running for the previous account and fetches a fresh one', async () => {
    const previous: CurrentAccount = { ...account, accountId: 'a0', email: 'previous@test.com' };
    let resolvePrevious: (value: CurrentAccount) => void;
    mockFetchMe
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePrevious = resolve;
          })
      )
      .mockResolvedValueOnce(account);
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    const onSuccess = jest.fn();

    const { result } = renderHook(() => useLogin({ onSuccess }), {
      wrapper: createWrapper(),
    });
    void queryClient.fetchQuery({ queryKey: ['auth', 'me'], queryFn: () => mockFetchMe() }).catch(() => {});

    result.current.mutate(credentials);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    resolvePrevious!(previous);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockFetchMe).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryData(['auth', 'me'])).toEqual(account);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('does not fetch /me when the login fails', async () => {
    const axiosError = new AxiosError('Unauthorized');
    axiosError.response = { status: 401 } as AxiosError['response'];
    mockAuthMutations.login.mockRejectedValue(axiosError);
    const onError = jest.fn();

    const { result } = renderHook(() => useLogin({ onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate(credentials);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(onError).toHaveBeenCalledWith(axiosError);
    expect(mockFetchMe).not.toHaveBeenCalled();
  });

  it('stays pending until /me answers', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] } as AuthResponse);
    let resolveMe: (value: CurrentAccount) => void;
    mockFetchMe.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve;
        })
    );

    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() });

    result.current.mutate(credentials);

    await waitFor(() => expect(mockFetchMe).toHaveBeenCalled());
    expect(result.current.isPending).toBe(true);

    resolveMe!(account);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
