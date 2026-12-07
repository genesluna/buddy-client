import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import * as authMutations from '../../../_entities/auth/mutations';
import { CurrentAccount } from '../../../_entities/auth/model';
import LoginForm from './login-form';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockReloadSession = jest.fn<Promise<CurrentAccount | null>, []>();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));
jest.mock('../../../_entities/auth/mutations');
jest.mock('../../../_entities/auth/queries', () => ({
  authQueries: {
    me: () => ({ queryKey: ['auth', 'me'], queryFn: () => null }),
  },
  reloadSession: () => mockReloadSession(),
}));

const mockAuthMutations = authMutations as jest.Mocked<typeof authMutations>;

const account: CurrentAccount = {
  accountId: 'a1',
  email: 'fulano@example.com',
  isVerified: true,
  profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
};

function axiosErrorWithStatus(status: number) {
  const error = new AxiosError('Request failed');
  error.response = { status } as AxiosError['response'];
  return error;
}

async function fillAndSubmit(email = 'test@example.com') {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText('Email'), email);
  await user.type(screen.getByPlaceholderText('Senha'), '123456');
  await user.tab();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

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

describe('LoginForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all form fields', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Senha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Esqueci a senha' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeInTheDocument();
  });

  it('submit button is disabled initially', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    const submitButton = screen.getByRole('button', { name: 'Entrar' });
    expect(submitButton).toBeDisabled();
  });

  it('shows validation error for invalid email', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    const emailInput = screen.getByPlaceholderText('Email');
    await user.type(emailInput, 'invalid-email');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Insira um email válido')).toBeInTheDocument();
    });
  });

  it.each([
    ['12345', 'A senha deve ter pelo menos 6 caracteres'],
    ['12345678901234567', 'A senha deve ter no máximo 16 caracteres'],
  ])('shows validation error for password %p', async (password, message) => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    await user.type(screen.getByPlaceholderText('Senha'), password);
    await user.tab();

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('enables "Entrar" with a 6-character password, as the API accepts', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    await user.type(screen.getByPlaceholderText('Email'), 'test@example.com');
    await user.type(screen.getByPlaceholderText('Senha'), '123456');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    });
  });

  it('navigates to forgot-password when clicking "Esqueci a senha"', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    await user.click(screen.getByRole('button', { name: 'Esqueci a senha' }));

    expect(mockPush).toHaveBeenCalledWith('/auth/forgot-password');
  });

  it('navigates to register when clicking "Criar conta"', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(mockPush).toHaveBeenCalledWith('/auth/register');
  });

  it('all inputs have correct types', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByPlaceholderText('Senha')).toHaveAttribute('type', 'password');
  });

  it('all inputs have correct autocomplete attributes', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByPlaceholderText('Senha')).toHaveAttribute('autocomplete', 'current-password');
  });

  it('turns off capitalization, autocorrect and spellcheck on the email field', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    const email = screen.getByPlaceholderText('Email');
    expect(email).toHaveAttribute('autocapitalize', 'none');
    expect(email).toHaveAttribute('autocorrect', 'off');
    expect(email).toHaveAttribute('spellcheck', 'false');
  });

  it('sends the email trimmed and in lowercase, then replaces the page with the destination', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockResolvedValue(account);
    render(<LoginForm redirectTo='/pet/adoption?id=abc' />, { wrapper: createWrapper() });

    await fillAndSubmit('Fulano@Example.com ');

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/pet/adoption?id=abc'));
    expect(mockAuthMutations.login).toHaveBeenCalledWith({
      email: 'fulano@example.com',
      password: '123456',
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('goes to / when no destination is given', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockResolvedValue(account);
    render(<LoginForm />, { wrapper: createWrapper() });

    await fillAndSubmit();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  it('sends a verified account without a profile to the profile choice with the encoded destination', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockResolvedValue({ ...account, profiles: [] });
    render(<LoginForm redirectTo='/pet/adoption?id=7' />, { wrapper: createWrapper() });

    await fillAndSubmit();

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        '/auth/choose-profile?redirect=%2Fpet%2Fadoption%3Fid%3D7'
      )
    );
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it.each([
    ['an unverified account without a profile', { ...account, isVerified: false, profiles: [] }],
    ['an account with a profile', account],
  ])('sends %s straight to the destination', async (_, me) => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockResolvedValue(me);
    render(<LoginForm redirectTo='/pet/adoption?id=7' />, { wrapper: createWrapper() });

    await fillAndSubmit();

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/pet/adoption?id=7'));
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it.each([
    [401, 'Email ou senha inválidos'],
    [403, 'Esta conta não está ativa.'],
    [429, 'Muitas tentativas. Aguarde antes de tentar novamente.'],
    [500, 'Erro ao fazer login. Tente novamente.'],
  ])('shows the message for a login answered with %i', async (status, message) => {
    mockAuthMutations.login.mockRejectedValue(axiosErrorWithStatus(status));
    render(<LoginForm />, { wrapper: createWrapper() });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(mockReloadSession).not.toHaveBeenCalled();
  });

  it('shows the general error and does not navigate when /me fails after the login', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    mockReloadSession.mockRejectedValue(axiosErrorWithStatus(500));
    render(<LoginForm redirectTo='/pet/adoption?id=abc' />, { wrapper: createWrapper() });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Erro ao fazer login. Tente novamente.'
    );
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
