import { render, screen } from '@testing-library/react';
import { MainNav } from './main-nav';

let mockPathname = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

const links = [
  { name: 'home', href: '/' },
  { name: 'login', href: '/auth/login' },
];

describe('MainNav', () => {
  it('underlines the link of the current page', () => {
    mockPathname = '/';
    render(<MainNav navLinks={links} />);

    expect(screen.getByRole('link', { name: 'home' })).toHaveClass('border-b-2');
    expect(screen.getByRole('link', { name: 'login' })).not.toHaveClass(
      'border-b-2'
    );
  });

  it('underlines login when it is the current page', () => {
    mockPathname = '/auth/login';
    render(<MainNav navLinks={links} />);

    expect(screen.getByRole('link', { name: 'login' })).toHaveClass(
      'border-b-2',
      'border-current'
    );
    expect(screen.getByRole('link', { name: 'home' })).not.toHaveClass(
      'border-b-2'
    );
  });
});
