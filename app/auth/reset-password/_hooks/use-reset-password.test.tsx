import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useResetPassword } from './use-reset-password';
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

describe('useResetPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls resetPassword and onSuccess', async () => {
    mockAccountMutations.resetPassword.mockResolvedValue(undefined);

    const onSuccess = jest.fn();
    const { result } = renderHook(() => useResetPassword({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ token: 'reset-token', newPassword: 'Abc1#x' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockAccountMutations.resetPassword).toHaveBeenCalledWith({
      token: 'reset-token',
      newPassword: 'Abc1#x',
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it('calls onError callback on failure', async () => {
    const axiosError = new AxiosError('Not Found');
    axiosError.response = { status: 404 } as AxiosError['response'];
    mockAccountMutations.resetPassword.mockRejectedValue(axiosError);

    const onError = jest.fn();
    const { result } = renderHook(() => useResetPassword({ onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ token: 'reset-token', newPassword: 'Abc1#x' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onError).toHaveBeenCalledWith(axiosError);
  });

  it('returns isPending true while mutation is in progress', async () => {
    let resolveRequest: (value: void) => void;
    mockAccountMutations.resetPassword.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    const { result } = renderHook(() => useResetPassword(), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ token: 'reset-token', newPassword: 'Abc1#x' });

    await waitFor(() => {
      expect(result.current.isPending).toBe(true);
    });

    resolveRequest!(undefined);

    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
  });

  it('does not call onSuccess on failure', async () => {
    mockAccountMutations.resetPassword.mockRejectedValue(new Error('Error'));

    const onSuccess = jest.fn();
    const { result } = renderHook(() => useResetPassword({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ token: 'reset-token', newPassword: 'Abc1#x' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onSuccess).not.toHaveBeenCalled();
  });
});
