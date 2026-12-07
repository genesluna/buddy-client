import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { ReactNode } from 'react';
import { toast } from 'sonner';
import type { CurrentAccount, ProfileResponse, ProfileType } from '@/app/_entities/auth';

const mockRouter = { replace: jest.fn() };

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({
    href,
    replace,
    children,
    ...rest
  }: {
    href: string;
    replace?: boolean;
    children: ReactNode;
  }) => (
    <a href={href} data-replace={replace ? 'true' : 'false'} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock('../../../_lib/error-reporting', () => ({
  reportError: jest.fn(),
}));

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';
import { reportError } from '../../../_lib/error-reporting';
import ChooseProfileForm from './choose-profile-form';

const TARGET = '/pet/adoption?id=7';
const USER: ProfileResponse = { name: 'Fulano', description: null, profileType: 'USER' };
const SHELTER: ProfileResponse = { name: 'Patinhas', description: null, profileType: 'SHELTER' };

function makeAccount(profiles: ProfileResponse[] = []): CurrentAccount {
  return { accountId: 'acc-1', email: 'fulano@example.com', isVerified: true, profiles };
}

describe('ChooseProfileForm', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    mockRouter.replace.mockClear();
    jest.mocked(reportError).mockClear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    mock.onGet('/auth/me').reply(200, makeAccount());
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  function renderForm(types: ProfileType[] = ['USER', 'SHELTER']) {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <ChooseProfileForm accountId='acc-1' types={types} redirectTo={TARGET} />
      </QueryClientProvider>
    );
    return user;
  }

  function submitButton() {
    return screen.getByRole('button', { name: 'Criar perfil' });
  }

  function postedTypes() {
    return mock.history.post.map((request) => JSON.parse(request.data).profileType);
  }

  async function chooseAndName(
    user: ReturnType<typeof userEvent.setup>,
    names: Partial<Record<ProfileType, string>>
  ) {
    if (names.USER !== undefined) {
      await user.click(screen.getByRole('checkbox', { name: 'Quero adotar' }));
      await user.type(screen.getByLabelText('Como quer ser chamado'), names.USER);
    }
    if (names.SHELTER !== undefined) {
      await user.click(screen.getByRole('checkbox', { name: 'Sou um abrigo' }));
      await user.type(screen.getByLabelText('Nome do abrigo'), names.SHELTER);
    }
    await waitFor(() => expect(submitButton()).toBeEnabled());
  }

  describe('offered types', () => {
    it('offers both types unchecked, with their descriptions', () => {
      renderForm();

      expect(screen.getByRole('heading', { name: 'Como você vai usar o Buddy?' })).toBeInTheDocument();
      expect(
        screen.getByText('Marque uma opção ou as duas, e dê um nome a cada perfil.')
      ).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Tipo de perfil' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Quero adotar' })).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'Sou um abrigo' })).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'Quero adotar' })).toHaveAccessibleDescription(
        'Para quem procura um pet para adotar.'
      );
      expect(screen.getByRole('checkbox', { name: 'Sou um abrigo' })).toHaveAccessibleDescription(
        'Para abrigos, ONGs e protetores que colocam pets para adoção. Sozinho, este perfil não pede adoção.'
      );
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(submitButton()).toBeDisabled();
    });

    it('checks a single offered type and uses the single type subtitle', () => {
      renderForm(['USER']);

      expect(screen.getByText('Dê um nome ao seu perfil.')).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Quero adotar' })).toBeChecked();
      expect(screen.queryByRole('checkbox', { name: 'Sou um abrigo' })).not.toBeInTheDocument();
      expect(screen.getByLabelText('Como quer ser chamado')).toHaveAccessibleDescription('');
    });

    it('shows the name field with the label of the checked type', async () => {
      const user = renderForm();

      await user.click(screen.getByRole('checkbox', { name: 'Sou um abrigo' }));

      expect(screen.getByLabelText('Nome do abrigo')).toBeInTheDocument();
      expect(screen.queryByLabelText('Como quer ser chamado')).not.toBeInTheDocument();
    });

    it('asks for an option when the last box is unchecked', async () => {
      const user = renderForm();
      const shelter = screen.getByRole('checkbox', { name: 'Sou um abrigo' });

      await user.click(shelter);
      expect(screen.queryByText('Escolha uma das opções.')).not.toBeInTheDocument();
      await user.click(shelter);

      expect(await screen.findByText('Escolha uma das opções.')).toBeInTheDocument();
      expect(submitButton()).toBeDisabled();
    });
  });

  describe('validation', () => {
    it('shows the length error after the field loses focus', async () => {
      const user = renderForm(['USER']);
      const name = screen.getByLabelText('Como quer ser chamado');

      await user.type(name, 'ab');
      await user.tab();

      expect(
        await screen.findByText('O nome precisa ter pelo menos 3 caracteres.')
      ).toBeInTheDocument();
      expect(name).toHaveAttribute('aria-invalid', 'true');
    });

    it('asks for different names and clears it when the adopter name changes', async () => {
      const user = renderForm();
      await user.click(screen.getByRole('checkbox', { name: 'Quero adotar' }));
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Patinhas');
      await user.click(screen.getByRole('checkbox', { name: 'Sou um abrigo' }));
      await user.type(screen.getByLabelText('Nome do abrigo'), 'Patinhas');
      await user.tab();

      expect(await screen.findByText('Use um nome diferente para cada perfil.')).toBeInTheDocument();
      expect(screen.getByLabelText('Nome do abrigo')).toHaveAttribute('aria-invalid', 'true');

      await user.type(screen.getByLabelText('Como quer ser chamado'), 's');

      await waitFor(() =>
        expect(
          screen.queryByText('Use um nome diferente para cada perfil.')
        ).not.toBeInTheDocument()
      );
      expect(submitButton()).toBeEnabled();
    });
  });

  describe('save', () => {
    it('sends trimmed names in USER then SHELTER order, toasts once and replaces to the target', async () => {
      mock.onPost('/profiles/register').reply(201);
      const toastSuccess = jest.spyOn(toast, 'success');
      const user = renderForm();
      await chooseAndName(user, { SHELTER: '  Patinhas  ', USER: 'Fulano' });

      await user.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(mock.history.post.map((request) => JSON.parse(request.data))).toEqual([
        { accountId: 'acc-1', name: 'Fulano', profileType: 'USER' },
        { accountId: 'acc-1', name: 'Patinhas', profileType: 'SHELTER' },
      ]);
      expect(toastSuccess).toHaveBeenCalledTimes(1);
      expect(toastSuccess).toHaveBeenCalledWith('Perfis criados.', { id: 'choose-profile-success' });
      expect(mockRouter.replace).toHaveBeenCalledTimes(1);
      expect(submitButton()).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Agora não' })).toBeDisabled();
      expect(screen.getByRole('checkbox', { name: 'Quero adotar' })).toBeDisabled();
    });

    it('counts a type the account already had as created', async () => {
      mock.onGet('/auth/me').reply(200, makeAccount([SHELTER]));
      mock.onPost('/profiles/register').reply(201);
      const toastSuccess = jest.spyOn(toast, 'success');
      const user = renderForm();
      await chooseAndName(user, { USER: 'Fulano', SHELTER: 'Patinhas' });

      await user.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(postedTypes()).toEqual(['USER']);
      expect(toastSuccess).toHaveBeenCalledWith('Perfis criados.', { id: 'choose-profile-success' });
    });

    it('says "Perfil criado." when the only type already existed', async () => {
      mock.onGet('/auth/me').reply(200, makeAccount([USER]));
      const toastSuccess = jest.spyOn(toast, 'success');
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(mock.history.post).toHaveLength(0);
      expect(toastSuccess).toHaveBeenCalledWith('Perfil criado.', { id: 'choose-profile-success' });
    });

    it('makes a single request on two fast clicks', async () => {
      mock.onPost('/profiles/register').reply(201);
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      fireEvent.click(submitButton());
      fireEvent.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(postedTypes()).toEqual(['USER']);
      expect(mockRouter.replace).toHaveBeenCalledTimes(1);
    });
  });

  describe('errors', () => {
    it('shows a taken name under the field and clears it on typing', async () => {
      mock.onPost('/profiles/register').reply(400, { errors: [{ field: 'name' }] });
      const user = renderForm(['USER']);
      const name = screen.getByLabelText('Como quer ser chamado');
      await user.type(name, 'Patinhas');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      expect(await screen.findByText('Este nome já está em uso. Escolha outro.')).toBeInTheDocument();
      expect(name).toHaveAttribute('aria-invalid', 'true');
      expect(name).toHaveAccessibleDescription(
        'Este nome já está em uso. Escolha outro.'
      );
      expect(mockRouter.replace).not.toHaveBeenCalled();

      await user.type(name, '2');

      await waitFor(() =>
        expect(
          screen.queryByText('Este nome já está em uso. Escolha outro.')
        ).not.toBeInTheDocument()
      );
      expect(name).toHaveAttribute('aria-invalid', 'false');
      expect(reportError).not.toHaveBeenCalled();
    });

    it('keeps only the missing type after a partial failure and saves it on the next try', async () => {
      mock
        .onPost('/profiles/register')
        .replyOnce(201)
        .onPost('/profiles/register')
        .replyOnce(400, { errors: [{ field: 'name' }] })
        .onPost('/profiles/register')
        .reply(201);
      const toastSuccess = jest.spyOn(toast, 'success');
      const user = renderForm();
      await chooseAndName(user, { USER: 'Fulano', SHELTER: 'Patinhas' });

      await user.click(submitButton());

      expect(await screen.findByText('O perfil de adotante já foi criado.')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('O perfil de adotante já foi criado.');
      expect(screen.queryByRole('checkbox', { name: 'Quero adotar' })).not.toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Sou um abrigo' })).toBeChecked();
      expect(screen.getByText('Dê um nome ao seu perfil.')).toBeInTheDocument();
      const shelterName = screen.getByLabelText('Nome do abrigo');
      expect(shelterName).toHaveValue('Patinhas');
      expect(shelterName).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText('Este nome já está em uso. Escolha outro.')).toBeInTheDocument();

      await user.clear(shelterName);
      await user.type(shelterName, 'Abrigo Patinhas');
      await waitFor(() => expect(submitButton()).toBeEnabled());
      await user.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(postedTypes()).toEqual(['USER', 'SHELTER', 'SHELTER']);
      expect(JSON.parse(mock.history.post[2].data).name).toBe('Abrigo Patinhas');
      expect(toastSuccess).toHaveBeenCalledTimes(1);
      expect(toastSuccess).toHaveBeenCalledWith('Perfil criado.', { id: 'choose-profile-success' });
    });

    it.each([
      ['401 on the post', () => mock.onPost('/profiles/register').reply(401)],
      ['403 on the post', () => mock.onPost('/profiles/register').reply(403)],
      ['no session before the post', () => mock.onGet('/auth/me').reply(401)],
    ])('asks to sign in again on %s', async (_case, arrange) => {
      arrange();
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      const alert = await screen.findByText(/Sua sessão terminou\. Entre de novo\./);
      expect(alert).toHaveAttribute('role', 'alert');
      const link = screen.getByRole('link', { name: 'Entrar' });
      expect(link).toHaveAttribute('href', '/auth/login?redirect=%2Fpet%2Fadoption%3Fid%3D7');
      expect(link).toHaveAttribute('data-replace', 'true');
      expect(mockRouter.replace).not.toHaveBeenCalled();
      expect(reportError).not.toHaveBeenCalled();
      expect(submitButton()).toBeEnabled();
    });

    it('shows 429 in the paragraph without reporting it', async () => {
      mock.onPost('/profiles/register').reply(429);
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Muitas tentativas. Aguarde antes de tentar novamente.'
      );
      expect(reportError).not.toHaveBeenCalled();
    });

    it('shows 500 in the paragraph, reports it and lets the person try again', async () => {
      mock
        .onPost('/profiles/register')
        .replyOnce(500)
        .onPost('/profiles/register')
        .reply(201);
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não conseguimos criar o perfil. Tente novamente.'
      );
      expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
        source: 'ChooseProfileForm',
        status: 500,
      });

      await user.click(submitButton());

      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
      expect(postedTypes()).toEqual(['USER', 'USER']);
    });

    it('treats a 400 without the name field as a generic error', async () => {
      mock.onPost('/profiles/register').reply(400, { errors: [{ field: 'profileType' }] });
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não conseguimos criar o perfil. Tente novamente.'
      );
      expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
        source: 'ChooseProfileForm',
        status: 400,
      });
    });

    it('reports an unexpected rejection with the generic text', async () => {
      const failure = new Error('boom');
      mock.onGet('/auth/me').reply(() => {
        throw failure;
      });
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não conseguimos criar o perfil. Tente novamente.'
      );
      expect(reportError).toHaveBeenCalledWith(failure, {
        source: 'ChooseProfileForm',
        status: undefined,
      });
      expect(mock.history.post).toHaveLength(0);
    });
  });

  describe('"Agora não"', () => {
    it('replaces to the target without any request', async () => {
      const user = renderForm();

      await user.click(screen.getByRole('button', { name: 'Agora não' }));

      expect(mockRouter.replace).toHaveBeenCalledWith(TARGET);
      expect(mock.history.get).toHaveLength(0);
      expect(mock.history.post).toHaveLength(0);
    });

    it('is disabled while saving', async () => {
      mock.onPost('/profiles/register').reply(() => new Promise(() => {}));
      const user = renderForm(['USER']);
      await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
      await waitFor(() => expect(submitButton()).toBeEnabled());

      await user.click(submitButton());

      await waitFor(() => expect(mock.history.post).toHaveLength(1));
      expect(screen.getByRole('button', { name: 'Agora não' })).toBeDisabled();
      expect(screen.getByLabelText('Como quer ser chamado')).toBeDisabled();
      expect(screen.getByRole('checkbox', { name: 'Quero adotar' })).toBeDisabled();
    });
  });
});
