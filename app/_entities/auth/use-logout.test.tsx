import { renderHook, waitFor } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  onlineManager,
  useIsMutating,
} from '@tanstack/react-query';
import { useLogout } from './use-logout';
import * as authMutations from './mutations';
import { AUTH_MUTATION_KEYS, AUTH_QUERY_KEYS } from './query-keys';
import { CurrentAccount } from './model';
import { AxiosError } from 'axios';
import { ReactNode } from 'react';

jest.mock('./mutations');
jest.mock('../../_lib/error-reporting', () => ({
  reportError: jest.fn(),
}));

const mockAuthMutations = authMutations as jest.Mocked<typeof authMutations>;

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'fulano@example.com',
  isVerified: true,
  profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
};

let queryClient: QueryClient;

function createWrapper() {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useLogout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('buddy_session', JSON.stringify(account));
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    queryClient.setQueryData(AUTH_QUERY_KEYS.me(), account);
  });

  it('calls logout, clears the copy and sets /me to null on success', async () => {
    mockAuthMutations.logout.mockResolvedValue(undefined);

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockAuthMutations.logout).toHaveBeenCalled();
    expect(localStorage.getItem('buddy_session')).toBeNull();
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toBeNull();
  });

  it('keeps the session ended when a /me that was running answers after the logout', async () => {
    let resolveMe: (value: CurrentAccount) => void;
    void queryClient
      .fetchQuery({
        queryKey: AUTH_QUERY_KEYS.me(),
        queryFn: () =>
          new Promise<CurrentAccount>((resolve) => {
            resolveMe = resolve;
          }),
        staleTime: 0,
      })
      .catch(() => {});
    mockAuthMutations.logout.mockResolvedValue(undefined);

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    resolveMe!(account);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toBeNull();
  });

  it('redirects on success when redirectTo is provided', async () => {
    mockAuthMutations.logout.mockResolvedValue(undefined);

    const { result } = renderHook(() => useLogout({ redirectTo: '/auth/login' }), {
      wrapper: createWrapper(),
    });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockPush).toHaveBeenCalledWith('/auth/login');
  });

  it('clears the copy and sets /me to null even when the API fails', async () => {
    const axiosError = new AxiosError('Server error');
    axiosError.response = { status: 500 } as AxiosError['response'];
    mockAuthMutations.logout.mockRejectedValue(axiosError);

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(localStorage.getItem('buddy_session')).toBeNull();
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toBeNull();
  });

  it('calls onError callback on failure', async () => {
    const axiosError = new AxiosError('Server error');
    mockAuthMutations.logout.mockRejectedValue(axiosError);

    const onError = jest.fn();

    const { result } = renderHook(() => useLogout({ onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onError).toHaveBeenCalledWith(axiosError);
  });

  it('redirects on error when redirectTo is provided', async () => {
    mockAuthMutations.logout.mockRejectedValue(new AxiosError('Error'));

    const { result } = renderHook(() => useLogout({ redirectTo: '/auth/login' }), {
      wrapper: createWrapper(),
    });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(mockPush).toHaveBeenCalledWith('/auth/login');
  });

  it('exposes a pending logout to useIsMutating with the logout key', async () => {
    let resolveLogout: () => void;
    mockAuthMutations.logout.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveLogout = resolve;
      })
    );

    const { result } = renderHook(
      () => ({
        logout: useLogout(),
        pending: useIsMutating({ mutationKey: AUTH_MUTATION_KEYS.logout }),
      }),
      { wrapper: createWrapper() }
    );
    expect(result.current.pending).toBe(0);

    result.current.logout.mutate();

    await waitFor(() => expect(result.current.pending).toBe(1));
    resolveLogout!();
    await waitFor(() => expect(result.current.pending).toBe(0));
  });

  it('ends the local session when the browser is offline instead of pausing', async () => {
    onlineManager.setOnline(false);
    mockAuthMutations.logout.mockRejectedValue(new Error('Network Error'));

    try {
      const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });

      result.current.mutate();

      await waitFor(() => {
        expect(localStorage.getItem('buddy_session')).toBeNull();
      });
      expect(mockAuthMutations.logout).toHaveBeenCalledTimes(1);
      expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toBeNull();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('cancels a running /me before the logout request starts', async () => {
    const cancelSpy = jest.spyOn(queryClient, 'cancelQueries');
    let cancelledFirst = false;
    mockAuthMutations.logout.mockImplementation(async () => {
      cancelledFirst = cancelSpy.mock.calls.some(
        ([filters]) => JSON.stringify(filters?.queryKey) === JSON.stringify(AUTH_QUERY_KEYS.me())
      );
    });

    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() });
    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cancelledFirst).toBe(true);
  });
});
