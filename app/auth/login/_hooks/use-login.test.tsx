import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionNotConfirmedError, useLogin } from './use-login';
import * as authMutations from '../../../_entities/auth/mutations';
import { AuthResponse, CurrentAccount } from '../../../_entities/auth/model';
import { AxiosError } from 'axios';
import { ReactNode } from 'react';

const mockReloadSession = jest.fn<Promise<CurrentAccount | null>, [QueryClient]>();

jest.mock('../../../_entities/auth/mutations');
jest.mock('../../../_entities/auth/queries', () => ({
  authQueries: {
    me: () => ({ queryKey: ['auth', 'me'], queryFn: () => null }),
  },
  reloadSession: (queryClient: QueryClient) => mockReloadSession(queryClient),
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

  it('reloads the session after the login and passes the account to onSuccess', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockResolvedValue(account);
    const onSuccess = jest.fn(() => {
      expect(mockReloadSession).toHaveBeenCalledTimes(1);
    });

    const { result } = renderHook(() => useLogin({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate(credentials);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockAuthMutations.login).toHaveBeenCalledWith(credentials);
    expect(mockReloadSession).toHaveBeenCalledWith(queryClient);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(account);
  });

  it.each([
    ['fails', () => mockReloadSession.mockRejectedValue(new AxiosError('Server error'))],
    ['returns null', () => mockReloadSession.mockResolvedValue(null)],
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
    expect(mockReloadSession).not.toHaveBeenCalled();
  });

  it('stays pending until /me answers', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] } as AuthResponse);
    let resolveMe: (value: CurrentAccount) => void;
    mockReloadSession.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve;
        })
    );

    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() });

    result.current.mutate(credentials);

    await waitFor(() => expect(mockReloadSession).toHaveBeenCalled());
    expect(result.current.isPending).toBe(true);

    resolveMe!(account);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
