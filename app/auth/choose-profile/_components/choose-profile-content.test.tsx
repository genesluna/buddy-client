import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { ReactNode } from 'react';
import { toast } from 'sonner';
import type { CurrentAccount, ProfileResponse } from '@/app/_entities/auth';
import { AUTH_QUERY_KEYS } from '@/app/_entities/auth';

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

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';
import ChooseProfileContent from './choose-profile-content';

const TARGET = '/pet/details?id=7';
const USER: ProfileResponse = { name: 'Fulano', description: null, profileType: 'USER' };
const SHELTER: ProfileResponse = { name: 'Patinhas', description: null, profileType: 'SHELTER' };

function makeAccount(overrides: Partial<CurrentAccount> = {}): CurrentAccount {
  return {
    accountId: 'acc-1',
    email: 'fulano@example.com',
    isVerified: true,
    profiles: [],
    ...overrides,
  };
}

describe('ChooseProfileContent', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    mockRouter.replace.mockClear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  function storeCopy(account: CurrentAccount) {
    localStorage.setItem('buddy_session', JSON.stringify(account));
  }

  function loggedIn(account: CurrentAccount) {
    storeCopy(account);
    mock.onGet('/auth/me').reply(200, account);
  }

  function renderContent() {
    return render(
      <QueryClientProvider client={queryClient}>
        <ChooseProfileContent redirectTo={TARGET} />
      </QueryClientProvider>
    );
  }

  function meRequests() {
    return mock.history.get.filter((request) => request.url === '/auth/me');
  }

  it('shows the skeleton while /auth/me loads', async () => {
    storeCopy(makeAccount());
    mock.onGet('/auth/me').reply(() => new Promise(() => {}));
    renderContent();

    await waitFor(() => expect(meRequests()).toHaveLength(1));
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('replaces to the login with the encoded target when there is no session', async () => {
    renderContent();

    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith('/auth/login?redirect=%2Fpet%2Fdetails%3Fid%3D7')
    );
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    expect(meRequests()).toHaveLength(0);
  });

  it.each([
    ['an unverified account without profiles', makeAccount({ isVerified: false })],
    ['an account with both types', makeAccount({ profiles: [USER, SHELTER] })],
  ])('replaces to the target for %s', async (_case, account) => {
    loggedIn(account);
    renderContent();

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
  });

  it('offers only the missing type', async () => {
    loggedIn(makeAccount({ profiles: [SHELTER] }));
    renderContent();

    expect(await screen.findByRole('checkbox', { name: 'Quero adotar' })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Sou um abrigo' })).not.toBeInTheDocument();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('retries /auth/me from the error and reaches the form through the skeleton', async () => {
    const account = makeAccount();
    storeCopy(account);
    let releaseMe: () => void;
    const meHeld = new Promise<void>((resolve) => {
      releaseMe = resolve;
    });
    mock
      .onGet('/auth/me')
      .replyOnce(500)
      .onGet('/auth/me')
      .reply(async () => {
        await meHeld;
        return [200, account];
      });
    const user = userEvent.setup();
    renderContent();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não conseguimos confirmar a sua conta'
    );
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    releaseMe!();
    expect(
      await screen.findByRole('heading', { name: 'Como você vai usar o Buddy?' })
    ).toBeInTheDocument();
    expect(meRequests()).toHaveLength(2);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('navigates only once after a successful save, even though /auth/me changes', async () => {
    const before = makeAccount();
    const after = makeAccount({ profiles: [USER] });
    storeCopy(before);
    mock
      .onGet('/auth/me')
      .replyOnce(200, before)
      .onGet('/auth/me')
      .replyOnce(200, before)
      .onGet('/auth/me')
      .reply(200, after);
    mock.onPost('/profiles/register').reply(201);
    const toastSuccess = jest.spyOn(toast, 'success');
    const user = userEvent.setup();
    renderContent();

    await user.click(await screen.findByRole('checkbox', { name: 'Quero adotar' }));
    await user.type(screen.getByLabelText('Como quer ser chamado'), 'Fulano');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Criar perfil' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith(TARGET));
    await waitFor(() => expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toEqual(after));
    expect(meRequests()).toHaveLength(3);
    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Como você vai usar o Buddy?' })).toBeInTheDocument();
  });

  it('keeps the form when the session ends while saving', async () => {
    storeCopy(makeAccount());
    mock.onGet('/auth/me').replyOnce(200, makeAccount()).onGet('/auth/me').reply(401);
    const user = userEvent.setup();
    renderContent();

    await user.click(await screen.findByRole('checkbox', { name: 'Sou um abrigo' }));
    await user.type(screen.getByLabelText('Nome do abrigo'), 'Patinhas');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Criar perfil' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }));

    expect(await screen.findByRole('link', { name: 'Entrar' })).toHaveAttribute(
      'href',
      '/auth/login?redirect=%2Fpet%2Fdetails%3Fid%3D7'
    );
    expect(screen.getByLabelText('Nome do abrigo')).toHaveValue('Patinhas');
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(mock.history.post).toHaveLength(0);
  });
});
