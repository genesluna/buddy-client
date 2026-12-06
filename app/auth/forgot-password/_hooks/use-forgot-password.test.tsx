import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useForgotPassword } from './use-forgot-password';
import * as accountMutations from '../../../_entities/account/mutations';
import { AxiosError } from 'axios';
import { ReactNode } from 'react';

jest.mock('../../../_entities/account/mutations');

const mockAccountMutations = accountMutations as jest.Mocked<typeof accountMutations>;

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useForgotPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls requestPasswordReset and onSuccess', async () => {
    mockAccountMutations.requestPasswordReset.mockResolvedValue(undefined);

    const onSuccess = jest.fn();
    const { result } = renderHook(() => useForgotPassword({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockAccountMutations.requestPasswordReset).toHaveBeenCalledWith({
      email: 'test@test.com',
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('calls onError callback on failure', async () => {
    const axiosError = new AxiosError('Too Many Requests');
    axiosError.response = { status: 429 } as AxiosError['response'];
    mockAccountMutations.requestPasswordReset.mockRejectedValue(axiosError);

    const onError = jest.fn();
    const { result } = renderHook(() => useForgotPassword({ onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onError).toHaveBeenCalledWith(axiosError);
  });

  it('returns isPending true while mutation is in progress', async () => {
    let resolveRequest: (value: void) => void;
    mockAccountMutations.requestPasswordReset.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    const { result } = renderHook(() => useForgotPassword(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com' });

    await waitFor(() => {
      expect(result.current.isPending).toBe(true);
    });

    resolveRequest!(undefined);

    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
  });

  it('does not call onSuccess on failure', async () => {
    mockAccountMutations.requestPasswordReset.mockRejectedValue(new Error('Error'));

    const onSuccess = jest.fn();
    const { result } = renderHook(() => useForgotPassword({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onSuccess).not.toHaveBeenCalled();
  });
});
