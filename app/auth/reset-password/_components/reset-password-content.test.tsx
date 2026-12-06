import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { toast } from 'sonner';
import ResetPasswordContent from './reset-password-content';
import * as accountMutations from '../../../_entities/account/mutations';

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

function httpError(status: number) {
  const error = new AxiosError('Request failed');
  error.response = { status } as AxiosError['response'];
  return error;
}

async function fillPasswords(newPassword = 'Abc1#x', confirmPassword = newPassword) {
  const user = userEvent.setup();
  render(<ResetPasswordContent />, { wrapper: createWrapper() });
  await user.type(screen.getByPlaceholderText('Nova senha'), newPassword);
  await user.type(screen.getByPlaceholderText('Confirme a nova senha'), confirmPassword);
  await user.tab();
  return user;
}

describe('ResetPasswordContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGet.mockReturnValue('reset-token');
  });

  it.each([null, '', '   '])('shows the invalid link message for token %p', (token) => {
    mockGet.mockReturnValue(token);

    render(<ResetPasswordContent />, { wrapper: createWrapper() });

    expect(screen.getByRole('heading', { name: 'Link inválido' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir novo link' })).toHaveAttribute(
      'href',
      '/auth/forgot-password'
    );
    expect(screen.queryByPlaceholderText('Nova senha')).not.toBeInTheDocument();
  });

  it('renders the form when the URL has a token', () => {
    render(<ResetPasswordContent />, { wrapper: createWrapper() });

    expect(screen.getByRole('heading', { name: 'Crie uma nova senha' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows the password rule error and keeps the button disabled', async () => {
    await fillPasswords('abc123');

    expect(
      await screen.findByText('Use letra maiúscula, letra minúscula, número e símbolo')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
  });

  it('shows an error when the confirmation differs', async () => {
    await fillPasswords('Abc1#x', 'Abc1#y');

    expect(await screen.findByText('As senhas devem ser iguais')).toBeInTheDocument();
  });

  it('rechecks the confirmation when the new password changes after it', async () => {
    const user = await fillPasswords();
    const newPassword = screen.getByPlaceholderText('Nova senha');

    await user.type(newPassword, 'z');
    await user.tab();

    expect(await screen.findByText('As senhas devem ser iguais')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();

    await user.type(newPassword, '{backspace}');
    await user.tab();

    await waitFor(() => {
      expect(screen.queryByText('As senhas devem ser iguais')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeEnabled();
  });

  it('does not show the confirmation error before the confirmation is touched', async () => {
    const user = userEvent.setup();
    render(<ResetPasswordContent />, { wrapper: createWrapper() });

    await user.type(screen.getByPlaceholderText('Nova senha'), 'Abc1#x');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Confirme a nova senha')).toHaveFocus();
    });
    expect(screen.queryByText('As senhas devem ser iguais')).not.toBeInTheDocument();
  });

  it('sends the URL token and the new password, then goes to login with a toast', async () => {
    mockGet.mockReturnValue('  reset-token  ');
    mockAccountMutations.resetPassword.mockResolvedValue(undefined);
    const toastSpy = jest.spyOn(toast, 'success');
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/auth/login'));
    expect(mockAccountMutations.resetPassword).toHaveBeenCalledWith({
      token: 'reset-token',
      newPassword: 'Abc1#x',
    });
    expect(toastSpy).toHaveBeenCalledWith('Senha alterada. Entre com a nova senha.', {
      id: 'reset-password',
    });
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toBeDisabled();
    expect(screen.getByPlaceholderText('Nova senha')).toBeDisabled();
  });

  it('disables the fields and the submit button while the request is pending', async () => {
    mockAccountMutations.resetPassword.mockImplementation(() => new Promise(() => {}));
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    await waitFor(() => expect(screen.getByPlaceholderText('Nova senha')).toBeDisabled());
    expect(screen.getByPlaceholderText('Confirme a nova senha')).toBeDisabled();
    expect(screen.getByRole('button', { name: /Salvar nova senha/ })).toBeDisabled();
    expect(mockAccountMutations.resetPassword).toHaveBeenCalledTimes(1);
  });

  it('shows the expired link error with a link to request a new one (404)', async () => {
    mockAccountMutations.resetPassword.mockRejectedValue(httpError(404));
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Este link venceu ou já foi usado.');
    expect(screen.getByRole('link', { name: 'Pedir novo link' })).toHaveAttribute(
      'href',
      '/auth/forgot-password'
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it.each([
    [400, 'A API recusou a senha. Confira as regras acima.'],
    [429, 'Muitas tentativas. Aguarde antes de tentar novamente.'],
    [500, 'Não foi possível salvar a nova senha. Tente novamente.'],
  ])('shows the form error for status %i', async (status, message) => {
    mockAccountMutations.resetPassword.mockRejectedValue(httpError(status));
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(message);
    expect(screen.queryByRole('link', { name: 'Pedir novo link' })).not.toBeInTheDocument();
  });

  it('shows the generic error for a non-HTTP failure', async () => {
    mockAccountMutations.resetPassword.mockRejectedValue(new Error('offline'));
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar a nova senha. Tente novamente.'
    );
  });

  it('clears the API error when the user types', async () => {
    mockAccountMutations.resetPassword.mockRejectedValue(httpError(429));
    const user = await fillPasswords();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    await screen.findByRole('alert');
    await user.type(screen.getByPlaceholderText('Nova senha'), 'x');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
