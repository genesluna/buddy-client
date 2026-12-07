import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import VerifyEmailContent from './verify-email-content';
import * as accountMutations from '../../../_entities/account/mutations';
import { AxiosError } from 'axios';

jest.mock('../../../_entities/account/mutations');

const mockReplace = jest.fn();
const mockGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
  useSearchParams: () => ({
    get: mockGet,
  }),
}));

const mockAccountMutations = accountMutations as jest.Mocked<typeof accountMutations>;

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('VerifyEmailContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGet.mockReturnValue(null);
  });

  it('shows error when token is missing', async () => {
    mockGet.mockReturnValue(null);

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Erro na verificação')).toBeInTheDocument();
      expect(screen.getByText('Token de verificação não encontrado.')).toBeInTheDocument();
    });
  });

  it('shows error when token format is invalid', async () => {
    mockGet.mockReturnValue('<script>alert("xss")</script>');

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Erro na verificação')).toBeInTheDocument();
      expect(screen.getByText('Formato de token inválido.')).toBeInTheDocument();
    });
  });

  it('shows loading state while verifying', async () => {
    mockGet.mockReturnValue('valid-token-123');
    mockAccountMutations.confirmEmailVerification.mockImplementation(
      () => new Promise(() => {})
    );

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    expect(screen.getByText('Verificando seu email...')).toBeInTheDocument();
  });

  it('shows success state after verification', async () => {
    mockGet.mockReturnValue('valid-token-123');
    mockAccountMutations.confirmEmailVerification.mockResolvedValue(undefined);

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Email verificado!')).toBeInTheDocument();
      expect(screen.getByText('Sua conta foi verificada com sucesso. Você já pode fazer login.')).toBeInTheDocument();
    });
  });

  function rejectWith(status: number) {
    const axiosError = new AxiosError('Request failed');
    axiosError.response = { status } as AxiosError['response'];
    return axiosError;
  }

  it.each([400, 404])('shows "Link inválido ou expirado." on a %i, without retry', async (status) => {
    mockGet.mockReturnValue('expired-token');
    mockAccountMutations.confirmEmailVerification.mockRejectedValue(rejectWith(status));

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    expect(await screen.findByText('Link inválido ou expirado.')).toBeInTheDocument();
    expect(screen.getByText('Erro na verificação')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
  });

  it('shows the rate limit message on a 429, without retry', async () => {
    mockGet.mockReturnValue('valid-token-123');
    mockAccountMutations.confirmEmailVerification.mockRejectedValue(rejectWith(429));

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    expect(
      await screen.findByText('Muitas tentativas. Aguarde antes de tentar novamente.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
  });

  it.each([500, 403])(
    'shows the generic error on a %i without retry, because the token is already spent',
    async (status) => {
      mockGet.mockReturnValue('valid-token-123');
      mockAccountMutations.confirmEmailVerification.mockRejectedValue(rejectWith(status));

      render(<VerifyEmailContent />, { wrapper: createWrapper() });

      expect(await screen.findByText('Não foi possível verificar o email.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
    }
  );

  it.each([
    ['a network error', new AxiosError('Network Error')],
    ['a timeout', new AxiosError('timeout of 30000ms exceeded', 'ECONNABORTED')],
  ])('offers "Tentar novamente" on %s and verifies when the retry succeeds', async (_, error) => {
    mockGet.mockReturnValue('valid-token-123');
    mockAccountMutations.confirmEmailVerification
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce(undefined);
    const user = userEvent.setup();

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    expect(await screen.findByText('Não foi possível verificar o email.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Email verificado!')).toBeInTheDocument();
    expect(mockAccountMutations.confirmEmailVerification).toHaveBeenCalledTimes(2);
    expect(mockAccountMutations.confirmEmailVerification.mock.calls[1][0]).toEqual({
      token: 'valid-token-123',
    });
  });

  it('replaces the page with login when clicking the button after success', async () => {
    mockGet.mockReturnValue('valid-token-123');
    mockAccountMutations.confirmEmailVerification.mockResolvedValue(undefined);

    const user = userEvent.setup();
    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Email verificado!')).toBeInTheDocument();
    });

    const loginButton = screen.getByRole('button', { name: 'Ir para login' });
    await user.click(loginButton);

    expect(mockReplace).toHaveBeenCalledWith('/auth/login');
  });

  it('replaces the page with login when clicking the button after error', async () => {
    mockGet.mockReturnValue(null);

    const user = userEvent.setup();
    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Erro na verificação')).toBeInTheDocument();
    });

    const loginButton = screen.getByRole('button', { name: 'Ir para login' });
    await user.click(loginButton);

    expect(mockReplace).toHaveBeenCalledWith('/auth/login');
  });

  it('calls confirmEmailVerification with correct token', async () => {
    mockGet.mockReturnValue('my-valid-token');
    mockAccountMutations.confirmEmailVerification.mockResolvedValue(undefined);

    render(<VerifyEmailContent />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(mockAccountMutations.confirmEmailVerification).toHaveBeenCalledWith({
        token: 'my-valid-token',
      });
    });
  });
});
