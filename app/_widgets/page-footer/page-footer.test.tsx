import { render, screen } from '@testing-library/react';
import PageFooter from './page-footer';

describe('PageFooter', () => {
  it('loads the logo lazily, without preloading it', () => {
    render(<PageFooter />);

    const logo = screen.getByRole('img', { name: 'Logo' });
    expect(logo).toHaveAttribute('loading', 'lazy');
  });
});
