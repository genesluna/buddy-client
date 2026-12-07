import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server.node';
import { ReactNode } from 'react';
import { AxiosError, AxiosHeaders } from 'axios';
import api from '../../_lib/api/axios-instance';
import { CurrentAccount } from './model';
import { AUTH_QUERY_KEYS } from './query-keys';
import { useSession } from './use-session';

jest.mock('../../_lib/api/axios-instance', () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

const mockGet = api.get as jest.Mock;

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'fulano@example.com',
  isVerified: true,
  profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
};

function axiosError(status: number) {
  const error = new AxiosError('error');
  error.response = {
    status,
    data: {},
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
  return error;
}

function createWrapper(queryClient = new QueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe('useSession', () => {
  it('is unknown on the server render', () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    let status: string | undefined;
    function Probe() {
      status = useSession().status;
      return null;
    }
    const Wrapper = createWrapper();

    renderToString(
      <Wrapper>
        <Probe />
      </Wrapper>
    );

    expect(status).toBe('unknown');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('is anonymous and makes no request without a copy', async () => {
    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

    expect(result.current).toMatchObject({ status: 'anonymous', account: null });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('is unknown with a copy while /me is loading', () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockGet.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

    expect(result.current).toMatchObject({ status: 'unknown', account: null });
    expect(mockGet).toHaveBeenCalledWith('/auth/me', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('is authenticated when /me returns data', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockGet.mockResolvedValue({ data: account });

    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.account).toEqual(account);
  });

  it('is anonymous when /me returns null', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockGet.mockRejectedValue(axiosError(401));

    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.status).toBe('anonymous'));
    expect(result.current.account).toBeNull();
    expect(localStorage.getItem('buddy_session')).toBeNull();
  });

  it('is error with a copy when /me fails with 500', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockGet.mockRejectedValue(axiosError(500));

    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.account).toBeNull();
    expect(localStorage.getItem('buddy_session')).not.toBeNull();
  });

  it('is authenticated from the cache without a copy', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me(), account);

    const { result } = renderHook(() => useSession(), {
      wrapper: createWrapper(queryClient),
    });

    expect(result.current).toMatchObject({ status: 'authenticated', account });
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('refetches /me through refetch', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mockGet.mockRejectedValueOnce(axiosError(500)).mockResolvedValueOnce({ data: account });

    const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.status).toBe('error'));

    result.current.refetch();

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  describe('provisionalAccount', () => {
    it('is the copy while /me is loading', () => {
      localStorage.setItem('buddy_session', JSON.stringify(account));
      mockGet.mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

      expect(result.current).toMatchObject({
        status: 'unknown',
        account: null,
        provisionalAccount: account,
      });
    });

    it('stays the copy when /me fails with 500', async () => {
      localStorage.setItem('buddy_session', JSON.stringify(account));
      mockGet.mockRejectedValue(axiosError(500));

      const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

      await waitFor(() => expect(result.current.status).toBe('error'));
      expect(result.current.account).toBeNull();
      expect(result.current.provisionalAccount).toEqual(account);
    });

    it('is null without a copy', () => {
      const { result } = renderHook(() => useSession(), { wrapper: createWrapper() });

      expect(result.current.provisionalAccount).toBeNull();
    });

    it('is null on the server render even with a copy', () => {
      localStorage.setItem('buddy_session', JSON.stringify(account));
      let provisionalAccount: CurrentAccount | null | undefined;
      function Probe() {
        provisionalAccount = useSession().provisionalAccount;
        return null;
      }
      const Wrapper = createWrapper();

      renderToString(
        <Wrapper>
          <Probe />
        </Wrapper>
      );

      expect(provisionalAccount).toBeNull();
    });
  });
});
