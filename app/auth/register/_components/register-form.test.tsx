import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosResponse } from 'axios';
import MockAdapter from 'axios-mock-adapter';
import RegisterForm from './register-form';

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';

const mockPush = jest.fn();
const mockRegisterMutate = jest.fn();
let registerOptions: { onError?: (error: Error) => void } | undefined;

jest.mock('../_hooks/use-register', () => ({
  useRegister: (options: { onError?: (error: Error) => void }) => {
    registerOptions = options;
    return { mutate: mockRegisterMutate, isPending: false };
  },
}));

function apiError(status: number, data?: unknown) {
  const error = new AxiosError('Request failed');
  error.response = { status, data } as AxiosResponse;
  return error;
}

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
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('RegisterForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all form fields', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Telefone com DDD')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Senha (6-16 caracteres)')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Confirme a senha')).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', {
        name: 'Li e aceito os Termos de Uso e a Política de Privacidade',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Já tenho uma conta' })).toBeInTheDocument();
  });

  it('submit button is disabled initially', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    const submitButton = screen.getByRole('button', { name: 'Criar conta' });
    expect(submitButton).toBeDisabled();
  });

  it('shows validation error for invalid email', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const emailInput = screen.getByPlaceholderText('Email');
    await user.type(emailInput, 'invalid-email');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Insira um email válido')).toBeInTheDocument();
    });
  });

  it('shows validation error for short phone number', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const phoneInput = screen.getByPlaceholderText('Telefone com DDD');
    await user.type(phoneInput, '12');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Digite o telefone com DDD')).toBeInTheDocument();
    });
  });

  it('masks the phone while typing and lets backspace clear it', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const phoneInput = screen.getByPlaceholderText('Telefone com DDD');
    await user.type(phoneInput, '81912345678');
    expect(phoneInput).toHaveValue('(81) 91234-5678');

    await user.type(phoneInput, '{backspace}'.repeat(11));
    expect(phoneInput).toHaveValue('');
  });

  it('sends only the phone digits to the API', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    await user.type(screen.getByPlaceholderText('Email'), 'test@example.com');
    await user.type(screen.getByPlaceholderText('Telefone com DDD'), '81912345678');
    await user.type(screen.getByPlaceholderText('Senha (6-16 caracteres)'), 'password123');
    await user.type(screen.getByPlaceholderText('Confirme a senha'), 'password123');
    await user.click(screen.getByRole('checkbox'));
    await user.tab();
    const submitButton = screen.getByRole('button', { name: 'Criar conta' });
    await waitFor(() => expect(submitButton).toBeEnabled());
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockRegisterMutate).toHaveBeenCalledWith({
        email: 'test@example.com',
        phoneNumber: '81912345678',
        password: 'password123',
        termsOfUserConsent: true,
      });
    });
  });

  it('shows validation error for short password', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const passwordInput = screen.getByPlaceholderText('Senha (6-16 caracteres)');
    await user.type(passwordInput, '12345');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('A senha deve ter pelo menos 6 caracteres')).toBeInTheDocument();
    });
  });

  it('shows validation error when passwords do not match', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const passwordInput = screen.getByPlaceholderText('Senha (6-16 caracteres)');
    const confirmPasswordInput = screen.getByPlaceholderText('Confirme a senha');

    await user.type(passwordInput, 'password123');
    await user.type(confirmPasswordInput, 'different123');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('As senhas devem ser iguais')).toBeInTheDocument();
    });
  });

  it('opens the terms dialog without checking the checkbox', async () => {
    const mock = new MockAdapter(api);
    mock.onGet('/terms/active').reply(200, {
      termsVersionId: 'b3d561cd-5aa3-4f23-a249-27da927d8e61',
      versionTag: 'v1',
      content: 'Texto dos termos',
      isActive: true,
      publicationDate: '2026-12-01',
    });
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

    expect(await screen.findByRole('dialog', { name: 'Termos de Uso' })).toBeInTheDocument();
    expect(await screen.findByText('Texto dos termos')).toBeInTheDocument();
    expect(document.getElementById('terms')).toHaveAttribute('aria-checked', 'false');
    mock.restore();
  });

  it('says the email is taken under the email field when the 400 points at it', async () => {
    render(<RegisterForm />, { wrapper: createWrapper() });
    const email = screen.getByPlaceholderText('Email');

    act(() =>
      registerOptions?.onError?.(
        apiError(400, { errors: [{ field: 'email', message: 'Account email already registered' }] })
      )
    );

    const message = await screen.findByText('Email já em uso.');
    expect(email.closest('[data-slot=field]')).toContainElement(message);
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('clears the email taken error when the person types in the email field', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });
    const email = screen.getByPlaceholderText('Email');

    act(() =>
      registerOptions?.onError?.(
        apiError(400, { errors: [{ field: 'email', message: 'Account email already registered' }] })
      )
    );
    await screen.findByText('Email já em uso.');

    await user.type(email, 'a');

    expect(screen.queryByText('Email já em uso.')).not.toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'false');
  });

  it.each([
    ['another field', { errors: [{ field: 'password', message: 'invalid' }] }],
    ['no body', undefined],
    ['an unexpected body', { errors: 'oops' }],
  ])('shows the invalid data message on a 400 with %s', async (_, body) => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    act(() => registerOptions?.onError?.(apiError(400, body)));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dados inválidos. Verifique os campos.'
    );
  });

  it('links to the privacy policy', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    const privacyLink = screen.getByRole('link', { name: 'Política de Privacidade' });

    expect(privacyLink).toHaveAttribute('href', '/privacy-policy');
    expect(privacyLink).toHaveAttribute('target', '_blank');
    expect(privacyLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('navigates to login page when clicking "Já tenho uma conta"', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const loginButton = screen.getByRole('button', { name: 'Já tenho uma conta' });
    await user.click(loginButton);

    expect(mockPush).toHaveBeenCalledWith('/auth/login');
  });

  it('checks the checkbox when clicking "Li e aceito os"', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    await user.click(screen.getByText('Li e aceito os'));

    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it.each([
    ['"Li e aceito os"', () => screen.getByText('Li e aceito os')],
    ['"Termos de Uso"', () => screen.getByRole('button', { name: 'Termos de Uso' })],
    ['"Política de Privacidade"', () => screen.getByRole('link', { name: 'Política de Privacidade' })],
  ])('keeps the focus on the checkbox while pressing %s', async (_, getTarget) => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });
    const checkbox = screen.getByRole('checkbox');
    checkbox.focus();

    await user.pointer({ keys: '[MouseLeft>]', target: getTarget() });

    expect(checkbox).toHaveFocus();
    expect(screen.queryByText('Você deve aceitar os termos de uso')).not.toBeInTheDocument();
  });

  it('checks the focused checkbox from "Li e aceito os"', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });
    const checkbox = screen.getByRole('checkbox');
    checkbox.focus();
    const label = screen.getByText('Li e aceito os');

    await user.pointer({ keys: '[MouseLeft>]', target: label });
    await user.pointer({ keys: '[/MouseLeft]', target: label });

    expect(checkbox).toBeChecked();
  });

  it('checkbox can be toggled', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />, { wrapper: createWrapper() });

    const termsCheckbox = screen.getByRole('checkbox');
    expect(termsCheckbox).not.toBeChecked();

    await user.click(termsCheckbox);
    expect(termsCheckbox).toBeChecked();

    await user.click(termsCheckbox);
    expect(termsCheckbox).not.toBeChecked();
  });

  it('form has noValidate attribute', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    const form = document.querySelector('form');
    expect(form).toHaveAttribute('novalidate');
  });

  it('all inputs have correct types', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByPlaceholderText('Telefone com DDD')).toHaveAttribute('type', 'tel');
    expect(screen.getByPlaceholderText('Senha (6-16 caracteres)')).toHaveAttribute('type', 'password');
    expect(screen.getByPlaceholderText('Confirme a senha')).toHaveAttribute('type', 'password');
  });

  it('all inputs have correct autocomplete attributes', () => {
    render(<RegisterForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByPlaceholderText('Telefone com DDD')).toHaveAttribute('autocomplete', 'tel');
    expect(screen.getByPlaceholderText('Senha (6-16 caracteres)')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByPlaceholderText('Confirme a senha')).toHaveAttribute('autocomplete', 'new-password');
  });
});
