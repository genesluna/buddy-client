import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/app/_entities/auth';
import LoginForm from './login-form';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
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
    expect(screen.getByRole('button', { name: 'Registrar novo abrigo' })).toBeInTheDocument();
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

  it('navigates to register when clicking "Registrar novo abrigo"', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    const registerButton = screen.getByRole('button', { name: 'Registrar novo abrigo' });
    await user.click(registerButton);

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
});
