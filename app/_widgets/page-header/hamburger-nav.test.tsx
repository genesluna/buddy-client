import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AUTH_QUERY_KEYS, type CurrentAccount } from '@/app/_entities/auth';
import * as authMutations from '@/app/_entities/auth/mutations';
import HamburgerNav from './hamburger-nav';

jest.mock('../../_entities/auth/mutations');
jest.mock('../../_lib/error-reporting', () => ({ reportError: jest.fn() }));

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mockPush }),
}));

const mockLogout = authMutations.logout as jest.MockedFunction<typeof authMutations.logout>;

const links = [
  { name: 'home', href: '/' },
  { name: 'sobre', href: '/about' },
];

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'maria@example.com',
  isVerified: true,
  profiles: [{ name: 'Maria', description: null, profileType: 'SHELTER' }],
};

let queryClient: QueryClient;

function renderNav() {
  return render(
    <QueryClientProvider client={queryClient}>
      <HamburgerNav menuLinks={links} />
    </QueryClientProvider>
  );
}

function signIn(signedIn: CurrentAccount = account) {
  localStorage.setItem('buddy_session', JSON.stringify(signedIn));
  queryClient.setQueryData(AUTH_QUERY_KEYS.me(), signedIn);
}

async function openMenu() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Menu' }));
  return user;
}

describe('HamburgerNav', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    window.history.pushState({}, '', '/');
  });

  it('opens with the menu button and closes with the close button', async () => {
    renderNav();

    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    const user = await openMenu();
    expect(screen.getByRole('list')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('closes when the link of the current page is clicked', async () => {
    renderNav();

    const user = await openMenu();
    await user.click(screen.getByRole('link', { name: 'home' }));

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders the links and Login inside a list without a session', async () => {
    renderNav();

    await openMenu();

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(within(items[1]).getByRole('link', { name: 'sobre' })).toHaveAttribute(
      'href',
      '/about'
    );
    expect(within(items[2]).getByRole('link', { name: 'Login' })).toHaveAttribute(
      'href',
      '/auth/login'
    );
  });

  it('shows the profile choice and Sair, without Login, for an account missing a type', async () => {
    window.history.pushState({}, '', '/about');
    signIn();
    renderNav();

    const user = await openMenu();

    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Escolher tipo de perfil' }));

    expect(mockPush).toHaveBeenCalledWith(
      `/auth/choose-profile?${new URLSearchParams({ redirect: '/about' })}`
    );
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('hides the profile choice when the account has every type', async () => {
    signIn({
      ...account,
      profiles: [...account.profiles, { name: 'Ana', description: null, profileType: 'USER' }],
    });
    renderNav();

    await openMenu();

    expect(screen.queryByRole('button', { name: 'Escolher tipo de perfil' })).not.toBeInTheDocument();
  });

  it('logs out, closes the menu and goes home', async () => {
    mockLogout.mockResolvedValue(undefined);
    signIn();
    renderNav();

    const user = await openMenu();
    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
    expect(localStorage.getItem('buddy_session')).toBeNull();
  });

  it('shows a spinner on the menu button and disables Sair while the logout is pending', async () => {
    let finishLogout: () => void = () => {};
    mockLogout.mockImplementation(() => new Promise((resolve) => (finishLogout = resolve)));
    signIn();
    renderNav();

    const user = await openMenu();
    await user.click(screen.getByRole('button', { name: 'Sair' }));

    const menuButton = screen.getByRole('button', { name: 'Menu' });
    await waitFor(() =>
      expect(within(menuButton).getByRole('status', { name: 'Carregando' })).toBeInTheDocument()
    );
    await openMenu();

    const signOut = screen.getByRole('button', { name: /Sair/ });
    expect(signOut).toBeDisabled();
    expect(within(signOut).getByRole('status', { name: 'Carregando' })).toBeInTheDocument();

    await act(async () => finishLogout());
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/'));
  });
});
