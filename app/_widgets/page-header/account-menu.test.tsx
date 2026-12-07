import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AUTH_QUERY_KEYS, type CurrentAccount } from '@/app/_entities/auth';
import * as authMutations from '@/app/_entities/auth/mutations';
import { AccountMenu } from './account-menu';
import { MainNav } from './main-nav';
import { toast } from 'sonner';
import { AxiosError, AxiosHeaders } from 'axios';
import { SIGN_OUT_FAILED } from './use-sign-out';

jest.mock('../../_entities/auth/mutations');
jest.mock('../../_lib/error-reporting', () => ({ reportError: jest.fn() }));

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mockPush }),
}));

const mockLogout = authMutations.logout as jest.MockedFunction<typeof authMutations.logout>;

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'maria@example.com',
  isVerified: true,
  profiles: [{ name: 'Maria', description: null, profileType: 'USER' }],
};

let queryClient: QueryClient;

function withClient(ui: React.ReactNode) {
  return <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>;
}

async function openMenu(name: string | RegExp = /Minha conta/) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name }));
  return user;
}

describe('AccountMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('buddy_session', JSON.stringify(account));
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    queryClient.setQueryData(AUTH_QUERY_KEYS.me(), account);
    window.history.pushState({}, '', '/pet/details?id=3');
  });

  it('shows the profile choice only when the account can choose a profile', async () => {
    const { unmount } = render(withClient(<AccountMenu canChooseProfile={false} />));
    await openMenu();
    expect(screen.queryByRole('menuitem', { name: 'Escolher tipo de perfil' })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Sair' })).toBeInTheDocument();
    unmount();

    render(withClient(<AccountMenu canChooseProfile />));
    await openMenu();
    expect(screen.getByRole('menuitem', { name: 'Escolher tipo de perfil' })).toBeInTheDocument();
  });

  it('goes to the profile choice and back to the current page with its query', async () => {
    render(withClient(<AccountMenu canChooseProfile />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Escolher tipo de perfil' }));

    expect(mockPush).toHaveBeenCalledWith(
      `/auth/choose-profile?${new URLSearchParams({ redirect: '/pet/details?id=3' })}`
    );
  });

  it('logs out, clears the copy and goes home', async () => {
    mockLogout.mockResolvedValue(undefined);
    render(withClient(<AccountMenu canChooseProfile={false} />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('buddy_session')).toBeNull();
    expect(queryClient.getQueryData(AUTH_QUERY_KEYS.me())).toBeNull();
  });

  it('ends the local session and goes home when the logout request fails', async () => {
    mockLogout.mockRejectedValue(new Error('network'));
    render(withClient(<AccountMenu canChooseProfile={false} />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
    expect(localStorage.getItem('buddy_session')).toBeNull();
  });

  it('keeps the trigger focused but inert while a logout is pending, also after mounting again', async () => {
    let finishLogout: () => void = () => {};
    mockLogout.mockImplementation(() => new Promise((resolve) => (finishLogout = resolve)));
    const { unmount } = render(withClient(<AccountMenu canChooseProfile={false} />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));
    const trigger = screen.getByRole('button', { name: /Minha conta/ });
    await waitFor(() => expect(trigger).toHaveAttribute('aria-disabled', 'true'));
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    unmount();
    render(withClient(<AccountMenu canChooseProfile={false} />));
    expect(screen.getByRole('button', { name: /Minha conta/ })).toHaveAttribute('aria-disabled', 'true');

    await act(async () => finishLogout());
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
  });

  it('removes the open menu and the page lock when the session ends', async () => {
    render(withClient(<MainNav navLinks={[]} />));
    await openMenu();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(document.body.style.pointerEvents).toBe('none');
    expect(document.body).toHaveAttribute('data-scroll-locked');

    act(() => {
      localStorage.removeItem('buddy_session');
      queryClient.setQueryData(AUTH_QUERY_KEYS.me(), null);
    });

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
    expect(document.body.style.pointerEvents).toBe('');
    expect(document.body).not.toHaveAttribute('data-scroll-locked');
  });


  it('starts a single logout when Sair is chosen twice before the menu goes away', async () => {
    mockLogout.mockImplementation(() => new Promise(() => {}));
    render(withClient(<AccountMenu canChooseProfile={false} />));
    await openMenu();
    const signOut = screen.getByRole('menuitem', { name: 'Sair' });

    act(() => {
      fireEvent.click(signOut);
      fireEvent.click(signOut);
    });

    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
  });

  it('warns that the server may keep the session when the logout fails without an answer', async () => {
    const toastSpy = jest.spyOn(toast, 'error');
    mockLogout.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'));
    render(withClient(<AccountMenu canChooseProfile={false} />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
    expect(toastSpy).toHaveBeenCalledWith(SIGN_OUT_FAILED, { id: 'sign-out-failed' });
  });

  it.each([
    [401, false],
    [403, true],
  ])('after a logout answered %i, warns about the server session: %s', async (status, warns) => {
    const toastSpy = jest.spyOn(toast, 'error');
    const response = {
      status,
      statusText: '',
      data: {},
      headers: {},
      config: { headers: new AxiosHeaders() },
    };
    mockLogout.mockRejectedValue(
      new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response)
    );
    render(withClient(<AccountMenu canChooseProfile={false} />));
    const user = await openMenu();

    await user.click(screen.getByRole('menuitem', { name: 'Sair' }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
    expect(toastSpy).toHaveBeenCalledTimes(warns ? 1 : 0);
  });
});
