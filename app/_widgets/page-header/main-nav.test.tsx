import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AUTH_QUERY_KEYS, type CurrentAccount, type Session } from '@/app/_entities/auth';
import { MainNav } from './main-nav';

let mockPathname = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn() }),
}));

let mockSessionOverride: Session | undefined;

jest.mock('../../_entities/auth', () => {
  const actual = jest.requireActual('../../_entities/auth');
  return { ...actual, useSession: () => mockSessionOverride ?? actual.useSession() };
});

const links = [
  { name: 'home', href: '/' },
  { name: 'sobre', href: '/about' },
];

const account: CurrentAccount = {
  accountId: 'acc-1',
  email: 'maria@example.com',
  isVerified: true,
  profiles: [{ name: 'Maria', description: null, profileType: 'USER' }],
};

function nav(queryClient = new QueryClient()) {
  return (
    <QueryClientProvider client={queryClient}>
      <MainNav navLinks={links} />
    </QueryClientProvider>
  );
}

describe('MainNav', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockSessionOverride = undefined;
    localStorage.clear();
  });

  it('reserves the Login slot, hidden and out of the accessibility tree, while the session is unknown', () => {
    mockSessionOverride = {
      status: 'unknown',
      account: null,
      provisionalAccount: null,
      refetch: jest.fn(),
    };
    render(nav());

    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
    const slot = screen.getByText('Login').closest('li');
    expect(slot).toHaveAttribute('aria-hidden', 'true');
    expect(slot).toHaveClass('invisible');
  });

  it('underlines the link of the current page', () => {
    render(nav());

    expect(screen.getByRole('link', { name: 'home' })).toHaveClass('border-b-2');
    expect(screen.getByRole('link', { name: 'sobre' })).not.toHaveClass('border-b-2');
  });

  it('shows Login without a session and underlines it on the login page', () => {
    mockPathname = '/auth/login';
    render(nav());

    expect(screen.getByText('Login')).toHaveClass('border-b-2', 'border-current');
    expect(screen.getByRole('link', { name: 'Login' })).toHaveClass('w-48', 'h-[3.25rem]');
  });

  it('shows the account menu instead of Login with a session', () => {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    const queryClient = new QueryClient();
    queryClient.setQueryData(AUTH_QUERY_KEYS.me(), account);

    render(nav(queryClient));

    expect(screen.getByRole('button', { name: 'Minha conta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
  });
});
