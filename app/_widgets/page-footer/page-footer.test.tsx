import { render, screen } from '@testing-library/react';
import PageFooter from './page-footer';

describe('PageFooter', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('loads the logo lazily, without preloading it', () => {
    render(<PageFooter />);

    const logo = screen.getByRole('img', { name: 'Logo' });
    expect(logo).toHaveAttribute('loading', 'lazy');
  });

  it('shows the current year in the copyright line', () => {
    jest.useFakeTimers().setSystemTime(new Date(2031, 0, 1));

    render(<PageFooter />);

    expect(
      screen.getByText('© 2031. Todos os direitos reservados.')
    ).toBeInTheDocument();
  });
});
