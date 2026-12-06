import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import ForgotPasswordContent from './forgot-password-content';
import * as accountMutations from '../../../_entities/account/mutations';

jest.mock('../../../_entities/account/mutations');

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

async function fillEmail(email = 'test@example.com') {
  const user = userEvent.setup();
  render(<ForgotPasswordContent />, { wrapper: createWrapper() });
  const input = screen.getByPlaceholderText('Seu email');
  await user.type(input, email);
  await user.tab();
  return { user, input };
}

describe('ForgotPasswordContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form without a link of its own back to login', () => {
    render(<ForgotPasswordContent />, { wrapper: createWrapper() });

    expect(screen.getByRole('heading', { name: 'Esqueceu a senha?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeDisabled();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('keeps the submit button disabled for an invalid email', async () => {
    await fillEmail('invalid-email');

    expect(await screen.findByText('Insira um email válido')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar link' })).toBeDisabled();
  });

  it('sends the email and shows a neutral confirmation', async () => {
    mockAccountMutations.requestPasswordReset.mockResolvedValue(undefined);
    const { user } = await fillEmail();

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(
      await screen.findByRole('heading', { name: 'Confira seu email' })
    ).toBeInTheDocument();
    expect(mockAccountMutations.requestPasswordReset).toHaveBeenCalledWith({
      email: 'test@example.com',
    });
    expect(
      screen.getByText(
        'Se este email tiver cadastro, enviamos um link para criar uma nova senha. Olhe também a caixa de spam.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Seu email')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para o login' })).toHaveAttribute(
      'href',
      '/auth/login'
    );
  });

  it('disables the field and the submit button while the request is pending', async () => {
    mockAccountMutations.requestPasswordReset.mockImplementation(
      () => new Promise(() => {})
    );
    const { user, input } = await fillEmail();

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() => expect(input).toBeDisabled());
    expect(screen.getByRole('button', { name: /Enviar link/ })).toBeDisabled();
    expect(mockAccountMutations.requestPasswordReset).toHaveBeenCalledTimes(1);
  });

  it.each([
    [429, 'Muitas tentativas. Aguarde antes de tentar novamente.'],
    [500, 'Não foi possível enviar o link. Tente novamente.'],
  ])('shows the form error for status %i', async (status, message) => {
    mockAccountMutations.requestPasswordReset.mockRejectedValue(httpError(status));
    const { user } = await fillEmail();

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByPlaceholderText('Seu email')).toBeInTheDocument();
  });

  it('shows the generic error for a non-HTTP failure', async () => {
    mockAccountMutations.requestPasswordReset.mockRejectedValue(new Error('offline'));
    const { user } = await fillEmail();

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível enviar o link. Tente novamente.'
    );
  });

  it('clears the API error when the user types', async () => {
    mockAccountMutations.requestPasswordReset.mockRejectedValue(httpError(429));
    const { user, input } = await fillEmail();

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));
    await screen.findByRole('alert');
    await user.type(input, 'x');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
