import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HamburgerNav from './hamburger-nav';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

const links = [
  { name: 'home', href: '/' },
  { name: 'sobre', href: '/about' },
];

describe('HamburgerNav', () => {
  it('opens with the menu button and closes with the close button', async () => {
    const user = userEvent.setup();
    render(<HamburgerNav menuLinks={links} />);

    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('list')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fechar menu' }));
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('closes when the link of the current page is clicked', async () => {
    const user = userEvent.setup();
    render(<HamburgerNav menuLinks={links} />);

    await user.click(screen.getByRole('button', { name: 'Menu' }));
    await user.click(screen.getByRole('link', { name: 'home' }));

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders the links inside a list, named by their visible text', async () => {
    const user = userEvent.setup();
    render(<HamburgerNav menuLinks={links} />);

    await user.click(screen.getByRole('button', { name: 'Menu' }));

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[1]).getByRole('link', { name: 'sobre' })).toHaveAttribute(
      'href',
      '/about'
    );
  });
});
